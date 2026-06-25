import type { Metadata } from 'next'
import { getCurrentMaker } from '@/lib/tenant-context'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import CartButton from '@/components/CartButton'
import WareAddToCart from './_components/WareAddToCart'
import WareWaitlistForm from './_components/WareWaitlistForm'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const maker = await getCurrentMaker()
  const ware = maker ? await prisma.ware.findUnique({ where: { makerId_slug: { makerId: maker.id, slug } } }) : null
  return {
    title: `${ware?.title || ware?.name || 'Ware'} — ${maker?.companyName}`,
    description: ware?.story ?? undefined,
  }
}

export default async function WareDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const maker = await getCurrentMaker()
  if (!maker) notFound()

  const ware = await prisma.ware.findUnique({
    where: { makerId_slug: { makerId: maker.id, slug } },
    include: {
      categories: { include: { category: true } },
    },
  })
  if (!ware) notFound()

  const isSold = ware.cascadeStatus === 'SOLD'

  return (
    <main style={{
      backgroundColor: 'var(--color-bg, #fefdfb)',
      minHeight: '100vh',
    }}>
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 40px',
        borderBottom: '1px solid var(--color-line, #e8e0d4)',
      }}>
        <Link href="/" style={{ textDecoration: 'none', fontFamily: '"Source Serif 4", serif', fontSize: '19px', color: 'var(--color-text, #29261b)' }}>
          {maker.companyName}
        </Link>
        <div style={{ display: 'flex', gap: '28px', alignItems: 'center' }}>
          <Link href="/catalog" style={{ color: 'var(--color-text-2, #6b6455)', fontSize: '14px', textDecoration: 'none' }}>
            All Wares
          </Link>
          <CartButton />
        </div>
      </nav>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '48px 40px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', alignItems: 'start' }}>

        {/* Left — image */}
        <div>
          <div style={{
            backgroundColor: 'var(--color-surface, #f5f0e8)',
            borderRadius: '10px', overflow: 'hidden',
            aspectRatio: '1', position: 'relative',
          }}>
            {ware.imageUrl && (
              <img
                src={ware.imageUrl}
                alt={ware.title || ware.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}
            {isSold && (
              <div style={{
                position: 'absolute', top: '16px', left: '16px',
                backgroundColor: '#29261b', color: '#fefdfb',
                fontSize: '11px', letterSpacing: '.12em', textTransform: 'uppercase',
                padding: '6px 14px', borderRadius: '4px',
              }}>
                Sold
              </div>
            )}
          </div>
        </div>

        {/* Right — details */}
        <div>
          {/* Breadcrumb */}
          <div style={{ fontSize: '12px', color: 'var(--color-text-3, #8a7a5e)', marginBottom: '16px' }}>
            <Link href="/catalog" style={{ color: 'inherit', textDecoration: 'none' }}>All Wares</Link>
            {ware.categories[0] && (
              <>
                {' '}·{' '}
                <Link href={`/catalog?category=${ware.categories[0].category.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                  {ware.categories[0].category.name}
                </Link>
              </>
            )}
          </div>

          <h1 style={{
            fontFamily: '"Source Serif 4", serif',
            fontSize: '30px', fontWeight: '400',
            color: 'var(--color-text, #29261b)',
            margin: '0 0 12px',
          }}>
            {ware.title || ware.name}
          </h1>

          {ware.materials.length > 0 && (
            <div style={{ fontSize: '13px', color: 'var(--color-text-3, #8a7a5e)', marginBottom: '20px' }}>
              {ware.materials.join(', ')}
            </div>
          )}

          {!isSold && ware.price != null && (
            <div style={{
              fontFamily: '"Source Serif 4", serif',
              fontSize: '28px', color: 'var(--color-text, #29261b)',
              marginBottom: '24px',
            }}>
              ${Number(ware.price).toFixed(2)}
            </div>
          )}

          {ware.story && (
            <p style={{
              fontSize: '15px', lineHeight: '1.65',
              color: 'var(--color-text-2, #6b6455)',
              margin: '0 0 28px',
            }}>
              {ware.story}
            </p>
          )}

          {/* Craft tags */}
          {ware.craftTags.length > 0 && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '28px' }}>
              {ware.craftTags.map(tag => (
                <span key={tag} style={{
                  fontSize: '12px', color: 'var(--color-text-3, #8a7a5e)',
                  backgroundColor: 'var(--color-surface, #f5f0e8)',
                  border: '1px solid var(--color-line, #e8e0d4)',
                  padding: '4px 10px', borderRadius: '999px',
                }}>
                  {tag}
                </span>
              ))}
            </div>
          )}

          {isSold ? (
            <WareWaitlistForm wareId={ware.id} wareName={ware.title || ware.name} />
          ) : (
            <WareAddToCart ware={{
              id: ware.id,
              slug: ware.slug,
              name: ware.title || ware.name,
              price: Number(ware.price ?? 0),
              imageUrl: ware.imageUrl,
            }} />
          )}
        </div>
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
