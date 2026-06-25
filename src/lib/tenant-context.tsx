import { cache } from 'react'
import { headers } from 'next/headers'
import { getMakerByDomain } from './maker'
import type { MakerContext } from './maker'

export const getCurrentMaker = cache(async (): Promise<MakerContext | null> => {
  const headersList = await headers()
  const host = headersList.get('x-host') ?? 'localhost'
  return getMakerByDomain(host)
})

// Alias for backward compat during migration
export const getCurrentTenant = getCurrentMaker
