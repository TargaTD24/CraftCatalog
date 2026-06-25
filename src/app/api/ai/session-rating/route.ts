import { NextRequest, NextResponse } from 'next/server'
import { recordSessionRating } from '@/lib/brand-hermes'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { sessionId, starRating, outputIds } = await request.json()

    if (!starRating || starRating < 1 || starRating > 5) {
      return NextResponse.json({ error: 'Invalid star rating' }, { status: 400 })
    }

    const headersList = await headers()
    const host = headersList.get('x-host') ?? 'localhost'

    const domainRecord = await prisma.makerDomain.findUnique({
      where: { domain: host },
      include: { maker: true },
    })

    if (!domainRecord) {
      return NextResponse.json({ error: 'Maker not found' }, { status: 404 })
    }

    await recordSessionRating(
      domainRecord.maker.id,
      sessionId,
      starRating,
      outputIds ?? []
    )

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Session rating error:', error)
    return NextResponse.json({ error: 'Rating failed' }, { status: 500 })
  }
}
