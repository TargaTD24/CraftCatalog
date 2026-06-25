import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'
import Stripe from 'stripe'
import { runCascade } from '@/lib/cascade'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

async function getMakerId() {
  const headersList = await headers()
  const host = headersList.get('x-host') ?? 'localhost'
  const domain = await prisma.makerDomain.findUnique({
    where: { domain: host },
    include: { maker: true },
  })
  return domain?.maker.id ?? null
}

export async function POST(request: NextRequest) {
  try {
    const makerId = await getMakerId()
    if (!makerId) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

    const { wareId, method, customerName, customerEmail, amount } = await request.json()

    const ware = await prisma.ware.findFirst({
      where: { id: wareId, makerId, status: 'ACTIVE', cascadeStatus: 'LIVE' },
    })
    if (!ware) return NextResponse.json({ error: 'Ware not found or not live' }, { status: 404 })

    const saleCount = await prisma.sale.count({ where: { makerId } })
    const saleNumber = `CC-${String(saleCount + 10001).padStart(5, '0')}`

    let paymentLinkUrl: string | undefined

    if (method === 'link') {
      // Create a Stripe Payment Link for POS
      const amountCents = Math.round((amount || Number(ware.price) || 0) * 100)
      if (amountCents > 0) {
        const price = await stripe.prices.create({
          unit_amount: amountCents,
          currency: 'usd',
          product_data: {
            name: ware.title || ware.name,
          },
        })
        const paymentLink = await stripe.paymentLinks.create({
          line_items: [{ price: price.id, quantity: 1 }],
          metadata: { makerId, wareId, saleNumber },
        })
        paymentLinkUrl = paymentLink.url
      }
    }

    const totalAmount = amount || Number(ware.price) || 0

    const sale = await prisma.sale.create({
      data: {
        makerId,
        saleNumber,
        saleType: 'POS',
        customerName: customerName || 'POS Customer',
        email: customerEmail || `pos@${saleNumber.toLowerCase()}.local`,
        subtotal: totalAmount,
        shippingAmount: 0,
        discountAmount: 0,
        taxAmount: 0,
        totalAmount,
        paymentLinkId: paymentLinkUrl ?? null,
        paymentStatus: method === 'cash' ? 'CAPTURED' : 'PENDING',
        saleStatus: method === 'cash' ? 'CONFIRMED' : 'PENDING',
        items: {
          create: [{
            wareId: ware.id,
            makerId,
            name: ware.title || ware.name,
            qty: 1,
            unitPrice: totalAmount,
          }],
        },
      },
    })

    // For cash sales, fire cascade immediately
    if (method === 'cash') {
      await runCascade(sale.id)
    }

    return NextResponse.json({
      saleNumber: sale.saleNumber,
      paymentLink: paymentLinkUrl,
    })
  } catch (error) {
    console.error('POS sale error:', error)
    return NextResponse.json({ error: 'Sale creation failed' }, { status: 500 })
  }
}
