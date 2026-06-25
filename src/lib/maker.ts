import { headers } from 'next/headers'
import { prisma } from './prisma'
import type { Maker, MakerTheme, MakerSettings } from '@prisma/client'

export type MakerContext = Maker & {
  theme: MakerTheme | null
  settings: MakerSettings | null
}

export async function getMakerByDomain(domain: string): Promise<MakerContext | null> {
  const record = await prisma.makerDomain.findUnique({
    where: { domain },
    include: {
      maker: {
        include: {
          theme: true,
          settings: true,
        },
      },
    },
  })
  return record?.maker ?? null
}

export async function getCurrentMaker(): Promise<MakerContext | null> {
  const headersList = await headers()
  const host = headersList.get('x-host') ?? headersList.get('host') ?? ''
  const domain = host.split(':')[0]
  return getMakerByDomain(domain)
}
