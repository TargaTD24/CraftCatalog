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

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const makerId = await getMakerId()
  if (!makerId) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

  const ware = await prisma.ware.findFirst({
    where: { id, makerId },
  })
  if (!ware) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const sales = await prisma.saleItem.findMany({
    where: { wareId: id },
    include: { sale: true },
    orderBy: { sale: { createdAt: 'desc' } },
  })

  return NextResponse.json({ ware, sales: sales.map(si => si.sale) })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const makerId = await getMakerId()
  if (!makerId) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

  const body = await request.json()
  const { name, title, story, price, costCents, hours, materials, craftTags, tags, status } = body

  const ware = await prisma.ware.updateMany({
    where: { id, makerId },
    data: {
      ...(name !== undefined && { name }),
      ...(title !== undefined && { title }),
      ...(story !== undefined && { story }),
      ...(price !== undefined && { price }),
      ...(costCents !== undefined && { costCents }),
      ...(hours !== undefined && { hours }),
      ...(materials !== undefined && { materials }),
      ...(craftTags !== undefined && { craftTags }),
      ...(tags !== undefined && { tags }),
      ...(status !== undefined && { status }),
    },
  })

  return NextResponse.json({ ok: true, count: ware.count })
}
