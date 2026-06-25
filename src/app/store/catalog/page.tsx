import type { Metadata } from 'next'
import { getCurrentMaker } from '@/lib/tenant-context'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import CartButton from '@/components/CartButton'

export async function generateMetadata(): Promise<Metadata> {
  const maker = await getCurrentMaker()
  return {
    title: `All Wares — ${maker?.companyName ?? 'Studio'}`,
  }
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string }>
}) {
  const maker = await getCurrentMaker()
  if (!maker) notFound()

  const { category: categorySlug, sort = 'newest' } = await searchParams

  const categories = await prisma.category.findMany({
    where: { makerId: maker.id, status: 'ACTIVE' },
    orderBy: { sortOrder: 'asc' },
  })

  const activeCategory = categorySlug
    ? categories.find(c => c.slug === categorySlug)
    : null

  const wares = await prisma.ware.findMany({
    where: {
      makerId: maker.id,
      status: 'ACTIVE',
      ...(activeCategory && {
        categories: { some: { categoryId: activeCategory.id } },
      }),
    },
    orderBy: sort === 'az' ? { name: 'asc' } : { createdAt: 'desc' },
  })

  return (
    <main style={{
      backgroundColor: 'var(--color-bg, #fefdfb)',
      minHeight: '100vh',
    }}>

      {/* Nav */}
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 40px',
        borderBottom: '1px solid var(--color-line, #e8e0d4)',
        backgroundColor: 'var(--color-bg, #fefdfb)',
      }}>
        <Link href="/" style={{ textDecoration: 'none' }}>
          <span style={{
            fontFamily: '"Source Serif 4", serif', fontSize: '19px',
            color: 'var(--color-text, #29261b)',
          }}>
            {maker.companyName}
          </span>
        </Link>
        <div style={{ display: 'flex', gap: '28px', alignItems: 'center' }}>
          <Link href="/catalog" style={{ color: 'var(--color-text-2, #6b6455)', fontSize: '14px', textDecoration: 'none' }}>
            All Wares
          </Link>
          <CartButton />
        </div>
      </nav>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px' }}>

        <div style={{ marginBottom: '28px' }}>
          <h1 style={{
            fontFamily: '"Source Serif 4", serif', fontSize: '34px',
            color: 'var(--color-text, #29261b)', margin: '0 0 8px', fontWeight: '400',
          }}>
            {activeCategory ? activeCategory.name : 'All Wares'}
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--color-text-2, #6b6455)', margin: 0 }}>
            {wares.filter(w => w.cascadeStatus === 'LIVE').length} available
            {wares.filter(w => w.cascadeStatus === 'SOLD').length > 0 &&
              ` · ${wares.filter(w => w.cascadeStatus === 'SOLD').length} sold`}
          </p>
        </div>

        {/* Category filter chips */}
        {categories.length > 0 && (
          <div style={{
            display: 'flex', gap: '8px', flexWrap: 'wrap',
            marginBottom: '32px', paddingBottom: '24px',
            borderBottom: '1px solid var(--color-line, #e8e0d4)',
          }}>
            <Link href="/catalog" style={{
              padding: '7px 16px', borderRadius: '999px',
              fontSize: '13px', textDecoration: 'none',
              backgroundColor: !activeCategory ? 'var(--color-text, #29261b)' : 'var(--color-surface, #f5f0e8)',
              color: !activeCategory ? '#fefdfb' : 'var(--color-text-2, #6b6455)',
              border: !activeCategory ? 'none' : '1px solid var(--color-line, #e8e0d4)',
            }}>
              All
            </Link>
            {categories.map(cat => (
              <Link key={cat.id} href={`/catalog?category=${cat.slug}`} style={{
                padding: '7px 16px', borderRadius: '999px',
                fontSize: '13px', textDecoration: 'none',
                backgroundColor: activeCategory?.id === cat.id ? 'var(--color-text, #29261b)' : 'var(--color-surface, #f5f0e8)',
                color: activeCategory?.id === cat.id ? '#fefdfb' : 'var(--color-text-2, #6b6455)',
                border: activeCategory?.id === cat.id ? 'none' : '1px solid var(--color-line, #e8e0d4)',
              }}>
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        {/* Ware grid */}
        {wares.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <p style={{ fontSize: '16px', color: 'var(--color-text-2, #6b6455)' }}>
              {activeCategory ? 'No wares in this category yet.' : 'No wares available.'}
            </p>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '20px',
          }}>
            {wares.map(ware => (
              <Link key={ware.id} href={`/wares/${ware.slug}`} style={{ textDecoration: 'none' }}>
                <div>
                  <div style={{
                    aspectRatio: '1',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    backgroundColor: 'var(--color-surface, #f5f0e8)',
                    position: 'relative',
                    marginBottom: '10px',
                  }}>
                    {ware.imageUrl && (
                      <img
                        src={ware.imageUrl}
                        alt={ware.title || ware.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                    {ware.cascadeStatus === 'SOLD' && (
                      <div style={{
                        position: 'absolute', inset: 0,
                        backgroundColor: 'rgba(41,38,27,.5)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <span style={{
                          backgroundColor: 'rgba(41,38,27,.85)', color: '#fefdfb',
                          fontSize: '11px', letterSpacing: '.12em', textTransform: 'uppercase',
                          padding: '5px 14px', borderRadius: '4px',
                        }}>
                          Sold
                        </span>
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--color-text, #29261b)', marginBottom: '4px' }}>
                    {ware.title || ware.name}
                  </div>
                  {ware.materials.length > 0 && (
                    <div style={{ fontSize: '12px', color: 'var(--color-text-3, #8a7a5e)', marginBottom: '4px' }}>
                      {ware.materials.slice(0, 2).join(', ')}
                    </div>
                  )}
                  {ware.cascadeStatus === 'LIVE' && ware.price != null ? (
                    <div style={{ fontSize: '15px', color: 'var(--color-text, #29261b)', fontWeight: '500' }}>
                      ${Number(ware.price).toFixed(2)}
                    </div>
                  ) : ware.cascadeStatus === 'SOLD' ? (
                    <div style={{ fontSize: '13px', color: 'var(--color-text-3, #8a7a5e)' }}>Sold</div>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <footer style={{
        backgroundColor: 'var(--color-surface, #f5f0e8)',
        borderTop: '1px solid var(--color-line, #e8e0d4)',
        padding: '28px 40px', marginTop: '60px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <span style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: 'var(--color-text, #29261b)' }}>
          {maker.companyName}
        </span>
        <span style={{ fontSize: '13px', color: 'var(--color-text-3, #8a7a5e)' }}>
          © {new Date().getFullYear()} {maker.companyName}
        </span>
      </footer>
    </main>
  )
}
