import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'

async function getMaker() {
  const headersList = await headers()
  const host = headersList.get('x-host') ?? 'localhost'
  const domain = await prisma.makerDomain.findUnique({
    where: { domain: host },
    include: { maker: { include: { settings: true } } },
  })
  return domain?.maker ?? null
}

export async function GET() {
  const maker = await getMaker()
  if (!maker) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

  return NextResponse.json({
    storeName: maker.settings?.storeName ?? maker.companyName,
    supportEmail: maker.settings?.supportEmail ?? '',
    sellerEmail: maker.settings?.sellerEmail ?? '',
    handle: maker.handle,
    wagePerHourCents: maker.wagePerHourCents,
    craftTags: maker.craftTags,
    announcementEnabled: maker.settings?.announcementEnabled ?? false,
    announcementText: maker.settings?.announcementText ?? '',
  })
}

export async function POST(request: NextRequest) {
  const maker = await getMaker()
  if (!maker) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

  const body = await request.json()
  const { storeName, supportEmail, sellerEmail, handle, wagePerHourCents, craftTags, announcementEnabled, announcementText } = body

  await prisma.maker.update({
    where: { id: maker.id },
    data: {
      ...(handle !== undefined && { handle }),
      ...(wagePerHourCents !== undefined && { wagePerHourCents }),
      ...(craftTags !== undefined && { craftTags }),
    },
  })

  await prisma.makerSettings.upsert({
    where: { makerId: maker.id },
    update: {
      ...(storeName !== undefined && { storeName }),
      ...(supportEmail !== undefined && { supportEmail }),
      ...(sellerEmail !== undefined && { sellerEmail }),
      ...(announcementEnabled !== undefined && { announcementEnabled }),
      ...(announcementText !== undefined && { announcementText }),
    },
    create: {
      makerId: maker.id,
      storeName: storeName ?? '',
      supportEmail: supportEmail ?? '',
      sellerEmail: sellerEmail ?? '',
      announcementEnabled: announcementEnabled ?? false,
      announcementText: announcementText ?? '',
    },
  })

  return NextResponse.json({ ok: true })
}
