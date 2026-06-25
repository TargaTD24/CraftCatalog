import { NextRequest, NextResponse } from 'next/server'
import { recordImplicitSignal } from '@/lib/brand-hermes'
import { headers } from 'next/headers'

export async function POST(request: NextRequest) {
  try {
    const { outputId, accepted } = await request.json()

    const headersList = await headers()
    const host = headersList.get('x-host') ?? 'localhost'

    const { prisma } = await import('@/lib/prisma')
    const domainRecord = await prisma.makerDomain.findUnique({
      where: { domain: host },
      include: { maker: true },
    })

    if (!domainRecord) {
      return NextResponse.json({ error: 'Maker not found' }, { status: 404 })
    }

    await recordImplicitSignal(domainRecord.maker.id, outputId, accepted ? 'accept' : 'reject')
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Feedback error:', error)
    return NextResponse.json({ error: 'Feedback failed' }, { status: 500 })
  }
}
