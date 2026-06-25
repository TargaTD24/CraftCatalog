import { auth } from './auth'
import { prisma } from './prisma'
import { redirect } from 'next/navigation'
import type { MakerContext } from './maker'

export async function requireSellerSession(maker: MakerContext) {
  const session = await auth()

  if (!session?.user?.email) {
    redirect('/api/auth/signin?callbackUrl=%2Fstudio')
  }

  const email = session.user.email
  const sellerEmail = maker.settings?.sellerEmail

  if (sellerEmail && email === sellerEmail) {
    await prisma.makerMembership.upsert({
      where: {
        userId_makerId: {
          userId: session.user.id,
          makerId: maker.id,
        },
      },
      update: { role: 'SELLER' },
      create: {
        userId: session.user.id,
        makerId: maker.id,
        role: 'SELLER',
      },
    })
    return session
  }

  const membership = await prisma.makerMembership.findUnique({
    where: {
      userId_makerId: {
        userId: session.user.id,
        makerId: maker.id,
      },
    },
  })

  if (!membership || membership.role !== 'SELLER') {
    redirect('/')
  }

  return session
}
