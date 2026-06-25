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

function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export async function GET(request: NextRequest) {
  const makerId = await getMakerId()
  if (!makerId) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

  const { searchParams } = new URL(request.url)
  const filter = searchParams.get('filter')
  const status = searchParams.get('status')

  const where: any = { makerId }
  if (filter === 'live') where.cascadeStatus = 'LIVE'
  if (filter === 'sold') where.cascadeStatus = 'SOLD'
  if (status === 'active') where.status = 'ACTIVE'
  if (status === 'draft') where.status = 'DRAFT'

  const wares = await prisma.ware.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ wares })
}

export async function POST(request: NextRequest) {
  const makerId = await getMakerId()
  if (!makerId) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

  const body = await request.json()
  const { name, title, story, imageUrl, aiDescription, aiOutputId, price, costCents, hours, materials, craftTags, tags, status } = body

  const baseSlug = slugify(name)
  let slug = baseSlug
  let attempt = 0
  while (await prisma.ware.findUnique({ where: { makerId_slug: { makerId, slug } } })) {
    attempt++
    slug = `${baseSlug}-${attempt}`
  }

  const ware = await prisma.ware.create({
    data: {
      makerId, name, slug,
      title: title || name,
      story: story || null,
      imageUrl,
      aiDescription: aiDescription || null,
      aiOutputId: aiOutputId || null,
      price: price != null ? price : null,
      costCents: costCents ?? null,
      hours: hours ?? null,
      materials: materials ?? [],
      craftTags: craftTags ?? [],
      tags: tags ?? [],
      status: status ?? 'DRAFT',
      cascadeStatus: 'LIVE',
    },
  })

  return NextResponse.json(ware)
}
