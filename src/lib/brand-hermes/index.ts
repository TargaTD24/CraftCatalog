import { prisma } from '@/lib/prisma'
import { getPreset } from './presets'

const OLLAMA_URL = 'http://localhost:11434/api/generate'
const MODEL = 'qwen2.5:14b-instruct-q6_K'
const DESCRIPTOR_WINDOW = 8

const DESCRIPTOR_PATTERNS = /\b([a-z]+ly|[a-z]+(ed|ing|ful|less|ous|ive|al|ic|en))\b/gi

interface GenerateOptions {
  makerId: string
  fieldType: string
  inputText: string
  categoryContext?: {
    brandVoice?: string | null
    targetCustomer?: string | null
    moodVibe?: string | null
    keyThemes?: string | null
  }
}

interface GenerateResult {
  improved: string
  outputId: string
}

export async function generateCopy(options: GenerateOptions): Promise<GenerateResult> {
  const { makerId, fieldType, inputText, categoryContext } = options

  let memory = await prisma.makerBrandMemory.findUnique({
    where: { makerId },
  })

  if (!memory) {
    memory = await prisma.makerBrandMemory.create({
      data: { makerId },
    })
  }

  const preset = getPreset(memory.presetVoiceId)
  const approved = (memory.approvedExamples as Array<{ input: string; output: string }>) ?? []
  const rejected = (memory.rejectedExamples as Array<{ input: string; output: string }>) ?? []
  const recentDescriptors = (memory.recentDescriptors as Array<{ word: string; outputIndex: number }>) ?? []

  const totalOutputs = approved.length + rejected.length
  const activeDescriptors = recentDescriptors
    .filter(d => totalOutputs - d.outputIndex < DESCRIPTOR_WINDOW)
    .map(d => d.word)

  const anchor = (memory.anchorExamples as Array<{ input: string; output: string }>) ?? []
  const rotation = (memory.rotationExamples as Array<{ input: string; output: string }>) ?? []
  const restricted = (memory.restrictedPatterns as Array<{ input: string; output: string }>) ?? []
  const blacklisted = (memory.blacklistedPatterns as Array<{ input: string; output: string }>) ?? []

  const rotationSample = rotation
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)

  const bestExamples = anchor.length > 0
    ? [...anchor, ...rotationSample]
    : rotation.length > 0
      ? rotationSample
      : approved.length > 0
        ? approved.slice(-5)
        : preset.seedApprovedExamples.slice(0, 5)

  const recentRejected = rejected.slice(-3)

  const examplesBlock = `\nGOLD STANDARD EXAMPLES (match this voice exactly):\n${bestExamples.slice(0, 6).map(e => `Input: "${e.input}"\nOutput: "${e.output}"`).join('\n\n')}`

  const rejectedBlock = recentRejected.length > 0
    ? `\nREJECTED PATTERNS (never write like this):\n${recentRejected.map(e => `"${e.output}"`).join('\n')}`
    : ''

  const blacklistedBlock = blacklisted.length > 0
    ? `\nBLACKLISTED PATTERNS (absolutely never use these):\n${blacklisted.map(e => `"${e.output}"`).join('\n')}`
    : ''

  const restrictedBlock = restricted.length > 0
    ? `\nRESTRICTED PATTERNS (avoid this style):\n${restricted.slice(-5).map(e => `"${e.output}"`).join('\n')}`
    : ''

  const cooldownBlock = activeDescriptors.length > 0
    ? `\nDESCRIPTOR COOLDOWN (avoid these recently used words): ${activeDescriptors.join(', ')}`
    : ''

  const categoryBlock = categoryContext
    ? `\nCATEGORY CONTEXT:
- Target Customer: ${categoryContext.targetCustomer ?? 'not specified'}
- Mood/Vibe: ${categoryContext.moodVibe ?? 'not specified'}
- Key Themes: ${categoryContext.keyThemes ?? 'not specified'}
- Voice Override: ${categoryContext.brandVoice ?? 'use preset voice'}`
    : ''

  const systemPrompt = `${preset.systemPrompt}

ABSOLUTE RULES:
- This is copy for handmade physical goods — never reference garments, print placement, or fashion context
- Preserve the core subject matter of the input — specific materials or objects MUST appear in your output
- Return ONLY the improved copy — no explanation, no preamble, no quotes, no markdown
- Maximum 2-3 sentences
- Never use em dashes
- Never start with "I" or "We"
${cooldownBlock}`

  const userPrompt = `${categoryBlock}
${examplesBlock}
${rejectedBlock}
${blacklistedBlock}
${restrictedBlock}

FIELD TYPE: ${fieldType}
INPUT TO IMPROVE: "${inputText}"

Write the improved version now.`

  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      prompt: userPrompt,
      system: systemPrompt,
      stream: false,
      options: {
        temperature: 0.85,
        num_predict: 600,
        num_ctx: 4096,
        frequency_penalty: 0.8,
        presence_penalty: 0.6,
      },
    }),
  })

  if (!response.ok) {
    throw new Error(`OLLAMA request failed: ${response.status}`)
  }

  const data = await response.json()
  let raw = data.response ?? ''

  if (raw.includes('</think>')) {
    raw = raw.split('</think>').pop() ?? ''
  }
  raw = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()

  const improved = raw.trim()

  const newDescriptors = [...improved.matchAll(DESCRIPTOR_PATTERNS)]
    .map(m => m[0].toLowerCase())
    .filter((w, i, arr) => arr.indexOf(w) === i)
    .filter(w => w.length > 4)
    .map(w => ({ word: w, outputIndex: totalOutputs + 1 }))

  const trimmedDescriptors = [
    ...recentDescriptors.filter(d => totalOutputs + 1 - d.outputIndex < DESCRIPTOR_WINDOW),
    ...newDescriptors,
  ]

  await prisma.makerBrandMemory.update({
    where: { makerId },
    data: { recentDescriptors: trimmedDescriptors },
  })

  const outputId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  const pendingOutputs = ((memory.brandVoiceProfile as any)?.pendingOutputs ?? []) as Array<{
    outputId: string
    input: string
    output: string
    fieldType: string
    ts: number
  }>

  pendingOutputs.push({ outputId, input: inputText, output: improved, fieldType, ts: Date.now() })

  await prisma.makerBrandMemory.update({
    where: { makerId },
    data: {
      brandVoiceProfile: {
        ...(memory.brandVoiceProfile as object),
        pendingOutputs: pendingOutputs.slice(-20),
      },
    },
  })

  return { improved, outputId }
}

export async function recordImplicitSignal(
  makerId: string,
  outputId: string,
  signal: 'accept' | 'reject'
): Promise<void> {
  const memory = await prisma.makerBrandMemory.findUnique({ where: { makerId } })
  if (!memory) return

  const pendingOutputs = ((memory.brandVoiceProfile as any)?.pendingOutputs ?? []) as Array<{
    outputId: string; input: string; output: string; fieldType: string; ts: number
  }>

  const pending = pendingOutputs.find(p => p.outputId === outputId)
  if (!pending) return

  if (signal === 'reject') {
    const rejected = (memory.rejectedExamples as Array<{ input: string; output: string }>) ?? []
    rejected.push({ input: pending.input, output: pending.output })
    await prisma.makerBrandMemory.update({
      where: { makerId },
      data: { rejectedExamples: rejected.slice(-20) },
    })
  }

  const remaining = pendingOutputs.filter(p => p.outputId !== outputId)
  await prisma.makerBrandMemory.update({
    where: { makerId },
    data: {
      brandVoiceProfile: {
        ...(memory.brandVoiceProfile as object),
        pendingOutputs: remaining,
      },
    },
  })
}

export async function recordSessionRating(
  makerId: string,
  sessionId: string,
  starRating: number,
  outputIds: string[]
): Promise<void> {
  const memory = await prisma.makerBrandMemory.findUnique({ where: { makerId } })
  if (!memory) return

  const pendingOutputs = ((memory.brandVoiceProfile as any)?.pendingOutputs ?? []) as Array<{
    outputId: string; input: string; output: string; fieldType: string; ts: number
  }>

  const sessionOutputs = pendingOutputs.filter(p => outputIds.includes(p.outputId))

  const anchor = (memory.anchorExamples as Array<{ input: string; output: string }>) ?? []
  const rotation = (memory.rotationExamples as Array<{ input: string; output: string }>) ?? []
  const restricted = (memory.restrictedPatterns as Array<{ input: string; output: string }>) ?? []
  const blacklisted = (memory.blacklistedPatterns as Array<{ input: string; output: string }>) ?? []

  for (const output of sessionOutputs) {
    const example = { input: output.input, output: output.output }

    if (starRating === 5) {
      anchor.push(example)
      if (anchor.length > 10) anchor.shift()
    } else if (starRating === 4) {
      rotation.push(example)
      if (rotation.length > 30) rotation.shift()
    } else if (starRating === 3) {
      const approved = (memory.approvedExamples as Array<{ input: string; output: string }>) ?? []
      approved.push(example)
      await prisma.makerBrandMemory.update({
        where: { makerId },
        data: { approvedExamples: approved.slice(-20) },
      })
    } else if (starRating === 2) {
      restricted.push(example)
      if (restricted.length > 20) restricted.shift()
    } else if (starRating === 1) {
      blacklisted.push(example)
      if (blacklisted.length > 20) blacklisted.shift()
    }
  }

  const remaining = pendingOutputs.filter(p => !outputIds.includes(p.outputId))

  await prisma.makerBrandMemory.update({
    where: { makerId },
    data: {
      anchorExamples: anchor,
      rotationExamples: rotation,
      restrictedPatterns: restricted,
      blacklistedPatterns: blacklisted,
      brandVoiceProfile: {
        ...(memory.brandVoiceProfile as object),
        pendingOutputs: remaining,
      },
    },
  })

  await prisma.copyFeedback.create({
    data: {
      makerId,
      fieldName: 'session',
      original: JSON.stringify(sessionOutputs.map(o => o.input)),
      rating: starRating,
    },
  })
}
