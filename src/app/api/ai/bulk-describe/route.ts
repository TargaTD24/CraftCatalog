import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'
import fs from 'fs'
import path from 'path'

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, categoryContext, wareName } = await request.json()

    const headersList = await headers()
    const host = headersList.get('x-host') ?? 'localhost'

    const domainRecord = await prisma.makerDomain.findUnique({
      where: { domain: host },
      include: { maker: true },
    })
    if (!domainRecord) return NextResponse.json({ error: 'Maker not found' }, { status: 404 })

    const filename = imageUrl.split('/').pop()!
    const localPath = path.join(process.cwd(), 'public', 'uploads', 'wares', filename)
    const imageBuffer = fs.readFileSync(localPath)
    const base64Image = imageBuffer.toString('base64')

    const systemPrompt = `CRITICAL: Respond in English only.

You are an expert at describing handmade physical goods for an independent maker's storefront.

Rules:
- Identify the object type (bowl, mug, bag, ring, etc.)
- Note the apparent material (stoneware, wood, wool, silver, leather, etc.)
- Describe the finish, glaze, surface, or texture if visible
- Note the form: thrown, hand-built, woven, carved, forged, cast, etc.
- If the item name "${wareName}" is given, reference it naturally
- Mention visible craft technique if present (throwing marks, weave pattern, joinery)
- Describe color accurately
- Do NOT reference garments, print placement, apparel, or fashion context
- Return ONLY the description — no preamble, no quotes, no markdown
- 2-3 sentences maximum`

    const userPrompt = `Describe this handmade object called "${wareName}" for a product listing.${categoryContext?.categoryName ? `\n\nCategory: ${categoryContext.categoryName}` : ''}${categoryContext?.moodVibe ? `\nMood: ${categoryContext.moodVibe}` : ''}`

    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'qwen2.5vl:7b',
        prompt: userPrompt,
        system: systemPrompt,
        images: [base64Image],
        stream: false,
        options: { temperature: 0.6, num_predict: 300, frequency_penalty: 0.6 },
      }),
    })

    if (!response.ok) throw new Error('OLLAMA vision request failed')

    const data = await response.json()
    let description = data.response ?? ''
    if (description.includes('</think>')) {
      description = description.split('</think>').pop() ?? ''
    }

    return NextResponse.json({ description: description.trim() })
  } catch (error) {
    console.error('Bulk describe error:', error)
    return NextResponse.json({ error: 'Description generation failed' }, { status: 500 })
  }
}
