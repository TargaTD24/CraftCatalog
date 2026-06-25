import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'

export async function POST(request: NextRequest) {
  try {
    const { wareId, email, note } = await request.json()

    if (!wareId || !email) {
      return NextResponse.json({ error: 'wareId and email required' }, { status: 400 })
    }

    const headersList = await headers()
    const host = headersList.get('x-host') ?? 'localhost'
    const domain = await prisma.makerDomain.findUnique({ where: { domain: host } })
    if (!domain) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await prisma.wareWaitlist.upsert({
      where: { wareId_email: { wareId, email } },
      update: { note: note || null },
      create: { wareId, email, note: note || null },
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Waitlist error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
