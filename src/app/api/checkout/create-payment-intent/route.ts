import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(request: NextRequest) {
  try {
    const { cart, shipping, promoApplied } = await request.json()

    const headersList = await headers()
    const host = headersList.get('x-host') ?? 'localhost'

    const domainRecord = await prisma.makerDomain.findUnique({
      where: { domain: host },
      include: { maker: { include: { settings: true } } },
    })

    const subtotal = cart.reduce((sum: number, item: any) => sum + item.price * item.qty, 0)
    const discountAmount = promoApplied ? subtotal * 0.10 : 0
    const discountedSubtotal = subtotal - discountAmount
    const freeShipping = discountedSubtotal >= 50
    const shippingCost = shipping === 'express' ? 9.95 : freeShipping ? 0 : 4.95
    const total = Math.round((discountedSubtotal + shippingCost) * 100)

    const paymentIntent = await stripe.paymentIntents.create({
      amount: total,
      currency: 'usd',
      automatic_payment_methods: { enabled: true },
      metadata: {
        makerId: domainRecord?.maker.id ?? '',
        itemCount: cart.length.toString(),
      },
    })

    return NextResponse.json({ clientSecret: paymentIntent.client_secret })
  } catch (error) {
    console.error('Payment intent error:', error)
    return NextResponse.json({ error: 'Failed to create payment intent' }, { status: 500 })
  }
}
