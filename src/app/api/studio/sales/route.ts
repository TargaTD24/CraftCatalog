import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'

export async function GET() {
  const headersList = await headers()
  const host = headersList.get('x-host') ?? 'localhost'
  const domain = await prisma.makerDomain.findUnique({
    where: { domain: host },
    include: { maker: true },
  })
  if (!domain) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

  const sales = await prisma.sale.findMany({
    where: { makerId: domain.maker.id },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ sales })
}
