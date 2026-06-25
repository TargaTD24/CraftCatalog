import { prisma } from './prisma'

export async function runCascade(saleId: string): Promise<void> {
  const sale = await prisma.sale.findUnique({
    where: { id: saleId },
    include: { items: true },
  })
  if (!sale) return

  const wareIds = sale.items.map(i => i.wareId)

  await prisma.ware.updateMany({
    where: { id: { in: wareIds } },
    data: {
      cascadeStatus: 'SOLD',
      status: 'ARCHIVED',
    },
  })

  await prisma.sale.update({
    where: { id: saleId },
    data: { cascadeRunAt: new Date() },
  })
}
