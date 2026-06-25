import type { Metadata } from 'next'
import { getCurrentMaker } from '@/lib/tenant-context'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import CartButton from '@/components/CartButton'

export async function generateMetadata(): Promise<Metadata> {
  const maker = await getCurrentMaker()
  return {
    title: maker?.companyName ?? 'Studio',
    description: `Handmade goods by ${maker?.companyName}`,
  }
}

export default async function StorePage() {
  const maker = await getCurrentMaker()
  if (!maker) notFound()

  const settings = maker.settings
  const announcement = settings?.announcementEnabled ? settings.announcementText : null

  const [liveWares, featuredCategory] = await Promise.all([
    prisma.ware.findMany({
      where: { makerId: maker.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.category.findFirst({
      where: { makerId: maker.id, isFeatured: true, status: 'ACTIVE' },
    }),
  ])

  const liveCount = liveWares.filter(w => w.cascadeStatus === 'LIVE').length
  const soldCount = liveWares.filter(w => w.cascadeStatus === 'SOLD').length

  return (
    <main style={{
      fontFamily: 'var(--font-body, "Geist", sans-serif)',
      backgroundColor: 'var(--color-bg, #fefdfb)',
      minHeight: '100vh',
    }}>

      {/* Announcement bar */}
      {announcement && (
        <div style={{
          backgroundColor: 'var(--color-text, #29261b)',
          color: '#fefdfb',
          textAlign: 'center',
          padding: '8px 16px',
          fontSize: '13px',
          fontFamily: 'var(--font-display, "Source Serif 4", serif)',
          letterSpacing: '.08em',
        }}>
          {announcement}
        </div>
      )}

      {/* Nav */}
      <nav style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 40px',
        backgroundColor: 'var(--color-bg, #fefdfb)',
        borderBottom: '1px solid var(--color-line, #e8e0d4)',
      }}>
        <div style={{
          fontFamily: 'var(--font-display, "Source Serif 4", serif)',
          fontSize: '20px',
          color: 'var(--color-text, #29261b)',
        }}>
          {maker.companyName}
        </div>
        <div style={{ display: 'flex', gap: '28px', alignItems: 'center' }}>
          <Link href="/catalog" style={{ color: 'var(--color-text-2, #6b6455)', fontSize: '14px', textDecoration: 'none' }}>
            All Wares
          </Link>
          <Link href="/catalog" style={{ color: 'var(--color-text-2, #6b6455)', fontSize: '14px', textDecoration: 'none' }}>
            Categories
          </Link>
          <CartButton />
        </div>
      </nav>

      {/* Hero */}
      <div style={{
        padding: '60px 40px 48px',
        textAlign: 'center',
        borderBottom: '1px solid var(--color-line, #e8e0d4)',
      }}>
        <h1 style={{
          fontFamily: 'var(--font-display, "Source Serif 4", serif)',
          fontSize: '42px',
          color: 'var(--color-text, #29261b)',
          margin: '0 0 12px',
          fontWeight: '400',
        }}>
          {maker.companyName}
        </h1>
        <p style={{
          fontSize: '16px',
          color: 'var(--color-text-2, #6b6455)',
          margin: '0 auto 24px',
          maxWidth: '480px',
          lineHeight: '1.6',
        }}>
          {liveCount} {liveCount === 1 ? 'piece' : 'pieces'} available
          {soldCount > 0 && ` · ${soldCount} sold`}
        </p>
        <Link href="/catalog" style={{
          display: 'inline-block',
          backgroundColor: 'var(--color-accent, #5c7a6b)',
          color: '#fff',
          padding: '12px 28px',
          borderRadius: '6px',
          textDecoration: 'none',
          fontSize: '14px',
          fontWeight: '500',
        }}>
          Browse all wares
        </Link>
      </div>

      {/* Ware grid */}
      <div style={{ padding: '48px 40px' }}>
        {featuredCategory && (
          <div style={{ marginBottom: '16px' }}>
            <span style={{ fontSize: '13px', color: 'var(--color-text-3, #8a7a5e)', letterSpacing: '.1em', textTransform: 'uppercase' }}>
              {featuredCategory.name}
            </span>
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '16px',
        }}>
          {liveWares.map(ware => (
            <Link key={ware.id} href={`/wares/${ware.slug}`} style={{
              textDecoration: 'none',
              display: 'block',
            }}>
              <div style={{
                aspectRatio: '1',
                backgroundColor: 'var(--color-surface, #f5f0e8)',
                borderRadius: '8px',
                overflow: 'hidden',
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
                    backgroundColor: 'rgba(41,38,27,.55)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <span style={{
                      backgroundColor: 'rgba(41,38,27,.9)', color: '#fefdfb',
                      fontSize: '12px', letterSpacing: '.14em', textTransform: 'uppercase',
                      padding: '6px 16px', borderRadius: '4px',
                    }}>
                      Sold
                    </span>
                  </div>
                )}
              </div>
              <div style={{ fontSize: '14px', color: 'var(--color-text, #29261b)', marginBottom: '4px' }}>
                {ware.title || ware.name}
              </div>
              {ware.price != null && ware.cascadeStatus !== 'SOLD' && (
                <div style={{ fontSize: '14px', color: 'var(--color-text-2, #6b6455)' }}>
                  ${Number(ware.price).toFixed(2)}
                </div>
              )}
              {ware.cascadeStatus === 'SOLD' && (
                <div style={{ fontSize: '13px', color: 'var(--color-text-3, #8a7a5e)' }}>
                  Sold — {ware.materials.slice(0, 1).join('')}
                </div>
              )}
            </Link>
          ))}
        </div>

        {liveWares.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-2, #6b6455)', fontSize: '15px' }}>
            No wares available yet.
          </div>
        )}
      </div>

      {/* Footer */}
      <footer style={{
        backgroundColor: 'var(--color-surface, #f5f0e8)',
        borderTop: '1px solid var(--color-line, #e8e0d4)',
        padding: '32px 40px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: 'var(--color-text, #29261b)' }}>
          {maker.companyName}
        </div>
        <p style={{ fontSize: '13px', color: 'var(--color-text-3, #8a7a5e)', margin: 0 }}>
          © {new Date().getFullYear()} {maker.companyName}
        </p>
      </footer>

    </main>
  )
}
