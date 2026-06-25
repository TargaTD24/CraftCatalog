import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  const maker = await prisma.maker.upsert({
    where: { slug: 'demo-studio' },
    update: {},
    create: {
      slug: 'demo-studio',
      handle: 'demo',
      companyName: 'Demo Studio',
      status: 'ACTIVE',
      craftTags: ['ceramics', 'textiles'],
      wagePerHourCents: 2500,
      domains: {
        create: {
          domain: 'craftcatalog.local',
          isPrimary: true,
          verifiedAt: new Date(),
        },
      },
      theme: {
        create: {
          colorBg: '#fefdfb',
          colorText: '#29261b',
          colorText2: '#6b6455',
          colorText3: '#8a7a5e',
          colorAccent: '#5c7a6b',
          colorAccentSoft: '#eaf0ec',
          colorLine: '#e8e0d4',
          colorSurface: '#f5f0e8',
          fontDisplay: 'Source Serif 4',
          fontBody: 'Geist',
        },
      },
      settings: {
        create: {
          storeName: 'Demo Studio',
          supportEmail: 'hello@demo.local',
          sellerEmail: 'todd.pocobello@gmail.com',
          announcementEnabled: false,
        },
      },
    },
  })

  console.log('Seeded maker:', maker.companyName, '— handle:', maker.handle)
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
