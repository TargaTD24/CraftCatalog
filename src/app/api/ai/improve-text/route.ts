import { NextRequest, NextResponse } from 'next/server'
import { generateCopy } from '@/lib/brand-hermes'
import { headers } from 'next/headers'

export async function POST(request: NextRequest) {
  try {
    const { text, fieldType, categoryContext } = await request.json()

    if (!text?.trim()) {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 })
    }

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

    const result = await generateCopy({
      makerId: domainRecord.maker.id,
      fieldType: fieldType ?? 'general',
      inputText: text,
      categoryContext,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Brand Hermes error:', error)
    return NextResponse.json({ error: 'Generation failed' }, { status: 500 })
  }
}
