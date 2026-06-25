import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'

async function getMakerId() {
  const headersList = await headers()
  const host = headersList.get('x-host') ?? 'localhost'
  const domain = await prisma.makerDomain.findUnique({
    where: { domain: host },
    include: { maker: true },
  })
  return domain?.maker.id ?? null
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const makerId = await getMakerId()
  if (!makerId) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

  await prisma.ware.updateMany({
    where: { id, makerId },
    data: { cascadeStatus: 'SOLD', status: 'ARCHIVED' },
  })

  return NextResponse.json({ ok: true })
}
