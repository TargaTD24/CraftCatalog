import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { headers } from 'next/headers'
import fs from 'fs'
import path from 'path'

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, categoryContext } = await request.json()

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
    const ext = imageUrl.split('.').pop()?.toLowerCase() ?? 'jpg'
    const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg'

    const systemPrompt = `You are an expert at describing handmade physical goods for an independent maker's storefront.

You examine a photograph of a handmade object and extract precise, useful information for a product listing.

Rules:
- Identify the object type (bowl, mug, bag, ring, etc.)
- Note the apparent material (stoneware, wood, wool, silver, leather, etc.)
- Describe the finish, glaze, surface, or texture if visible
- Note the form: thrown, hand-built, woven, carved, forged, cast, etc.
- If craft technique is visible (throwing marks, weave pattern, joinery, tool marks), mention it
- Describe color accurately
- Note any distinguishing details: size impression, weight impression, marks, edge treatment
- Do NOT reference garments, print placement, apparel, or colors in a fashion context
- Return ONLY the description — no preamble, no quotes, no markdown
- 2-4 sentences maximum`

    const userPrompt = `Describe this handmade object for a product listing.${categoryContext?.categoryName ? `\n\nCategory context: ${categoryContext.categoryName}` : ''}${categoryContext?.moodVibe ? `\nMood/vibe: ${categoryContext.moodVibe}` : ''}

Identify the object, material, form, and any visible craft technique. Be specific and accurate.`

    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'qwen2.5vl:7b',
        prompt: userPrompt,
        system: systemPrompt,
        images: [base64Image],
        stream: false,
        options: {
          temperature: 0.6,
          num_predict: 400,
          frequency_penalty: 0.6,
        },
      }),
    })

    if (!response.ok) throw new Error('OLLAMA vision request failed')

    const data = await response.json()
    let description = data.response ?? ''
    if (description.includes('</think>')) {
      description = description.split('</think>').pop() ?? ''
    }
    description = description.trim()

    return NextResponse.json({ description })
  } catch (error) {
    console.error('Ware description error:', error)
    return NextResponse.json({ error: 'Description generation failed' }, { status: 500 })
  }
}
