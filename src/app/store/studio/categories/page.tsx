import { getCurrentMaker } from '@/lib/tenant-context'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

export default async function CategoriesPage() {
  const maker = await getCurrentMaker()
  if (!maker) notFound()

  const categories = await prisma.category.findMany({
    where: { makerId: maker.id },
    include: { _count: { select: { wares: true } } },
    orderBy: { sortOrder: 'asc' },
  })

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <h1 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '26px', color: '#29261b', margin: 0 }}>
          Categories
        </h1>
        <Link href="/studio/categories/new" style={{
          backgroundColor: '#29261b', color: '#fefdfb',
          padding: '10px 20px', borderRadius: '6px',
          textDecoration: 'none', fontSize: '14px',
        }}>
          + New Category
        </Link>
      </div>

      {categories.length === 0 ? (
        <div style={{ backgroundColor: '#f5f0e8', border: '1px dashed #e8e0d4', borderRadius: '10px', padding: '48px', textAlign: 'center' }}>
          <p style={{ color: '#8a7a5e', fontSize: '15px', marginBottom: '20px' }}>
            No categories yet. Group your wares to make them easier to browse.
          </p>
          <Link href="/studio/categories/new" style={{
            backgroundColor: '#5c7a6b', color: '#fff',
            padding: '10px 20px', borderRadius: '6px',
            textDecoration: 'none', fontSize: '14px',
          }}>
            Create first category
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {categories.map(cat => (
            <Link key={cat.id} href={`/studio/categories/${cat.id}`} style={{
              backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4',
              borderRadius: '10px', padding: '18px 20px',
              textDecoration: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ fontSize: '15px', color: '#29261b', fontWeight: '500', marginBottom: '4px' }}>
                  {cat.name}
                </div>
                {cat.description && (
                  <div style={{ fontSize: '13px', color: '#6b6455' }}>
                    {cat.description.slice(0, 80)}{cat.description.length > 80 ? '...' : ''}
                  </div>
                )}
              </div>
              <div style={{ fontSize: '13px', color: '#8a7a5e' }}>
                {cat._count.wares} wares
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
