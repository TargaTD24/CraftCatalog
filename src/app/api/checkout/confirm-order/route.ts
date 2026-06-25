import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'
import { sendOrderConfirmation } from '@/lib/email'
import { runCascade } from '@/lib/cascade'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(request: NextRequest) {
  try {
    const { paymentIntentId, cart, form, shipping, promoApplied } = await request.json()

    const headersList = await headers()
    const host = headersList.get('x-host') ?? 'localhost'

    const domainRecord = await prisma.makerDomain.findUnique({
      where: { domain: host },
      include: { maker: true },
    })
    if (!domainRecord) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

    const makerId = domainRecord.maker.id

    // Verify payment
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)
    if (paymentIntent.status !== 'succeeded') {
      return NextResponse.json({ error: 'Payment not confirmed' }, { status: 400 })
    }

    const subtotal = cart.reduce((sum: number, item: any) => sum + item.price * item.qty, 0)
    const discountAmount = promoApplied ? subtotal * 0.10 : 0
    const discountedSubtotal = subtotal - discountAmount
    const freeShipping = discountedSubtotal >= 50
    const shippingAmount = shipping === 'express' ? 9.95 : freeShipping ? 0 : 4.95
    const totalAmount = discountedSubtotal + shippingAmount

    const saleCount = await prisma.sale.count({ where: { makerId } })
    const saleNumber = `CC-${String(saleCount + 10001).padStart(5, '0')}`

    // Build sale items — cart items reference wareId
    const itemsToCreate: Array<{
      wareId: string
      makerId: string
      name: string
      qty: number
      unitPrice: number
    }> = []

    for (const item of cart) {
      const ware = await prisma.ware.findFirst({
        where: { makerId, slug: item.slug ?? '', status: 'ACTIVE' },
      })
      if (ware) {
        itemsToCreate.push({
          wareId: ware.id,
          makerId,
          name: item.name,
          qty: item.qty ?? 1,
          unitPrice: item.price,
        })
      }
    }

    const sale = await prisma.sale.create({
      data: {
        makerId,
        saleNumber,
        saleType: 'ONLINE',
        customerName: `${form.firstName} ${form.lastName}`,
        email: form.email,
        addressLine1: form.address,
        city: form.city,
        state: form.state,
        zip: form.zip,
        country: 'US',
        shippingMethod: shipping === 'express' ? 'EXPRESS' : 'STANDARD',
        subtotal,
        shippingAmount,
        discountAmount,
        taxAmount: 0,
        totalAmount,
        paymentIntentId,
        paymentStatus: 'CAPTURED',
        saleStatus: 'CONFIRMED',
        ...(itemsToCreate.length > 0 && {
          items: { create: itemsToCreate },
        }),
      },
    })

    // Fire cascade for all wares in this sale
    try {
      await runCascade(sale.id)
    } catch (cascadeError) {
      console.error('Cascade error:', cascadeError)
    }

    // Send confirmation email
    try {
      await sendOrderConfirmation({
        to: form.email,
        orderNumber: sale.saleNumber,
        customerName: sale.customerName,
        items: cart.map((item: any) => ({
          name: item.name,
          color: undefined,
          size: undefined,
          qty: item.qty ?? 1,
          price: item.price,
        })),
        subtotal: Number(sale.subtotal),
        shippingAmount: Number(sale.shippingAmount),
        discountAmount: Number(sale.discountAmount),
        totalAmount: Number(sale.totalAmount),
        shippingMethod: sale.shippingMethod,
        address: {
          line1: sale.addressLine1 ?? '',
          city: sale.city ?? '',
          state: sale.state ?? '',
          zip: sale.zip ?? '',
        },
        tenantName: domainRecord.maker.companyName,
        tenantDomain: host === 'localhost' ? 'craftcatalog.local' : host,
      })
    } catch (emailError) {
      console.error('Confirmation email failed:', emailError)
    }

    return NextResponse.json({ orderNumber: sale.saleNumber })
  } catch (error) {
    console.error('Confirm sale error:', error)
    return NextResponse.json({ error: 'Sale creation failed' }, { status: 500 })
  }
}
