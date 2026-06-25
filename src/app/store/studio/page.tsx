import { getCurrentMaker } from '@/lib/tenant-context'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

export default async function StudioHome() {
  const maker = await getCurrentMaker()
  if (!maker) notFound()

  const [liveWares, soldWares, totalSales, recentWares] = await Promise.all([
    prisma.ware.count({ where: { makerId: maker.id, status: 'ACTIVE', cascadeStatus: 'LIVE' } }),
    prisma.ware.count({ where: { makerId: maker.id, cascadeStatus: 'SOLD' } }),
    prisma.sale.count({ where: { makerId: maker.id, paymentStatus: 'CAPTURED' } }),
    prisma.ware.findMany({
      where: { makerId: maker.id },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ])

  const stats = [
    { label: 'Live Wares', value: liveWares, href: '/studio/wares?filter=live' },
    { label: 'Sold', value: soldWares, href: '/studio/sales' },
    { label: 'Total Sales', value: totalSales, href: '/studio/sales' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
        <h1 style={{
          fontFamily: '"Source Serif 4", serif',
          fontSize: '26px',
          color: '#29261b', margin: 0,
        }}>
          {maker.companyName}
        </h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link href="/studio/pos" style={{
            display: 'inline-flex', alignItems: 'center', gap: '7px',
            backgroundColor: '#5c7a6b', color: '#fff',
            padding: '10px 18px', borderRadius: '6px',
            textDecoration: 'none', fontSize: '14px', fontWeight: '500',
          }}>
            ⊕ POS Mode
          </Link>
          <Link href="/studio/wares/new" style={{
            display: 'inline-flex', alignItems: 'center', gap: '7px',
            backgroundColor: '#29261b', color: '#fefdfb',
            padding: '10px 18px', borderRadius: '6px',
            textDecoration: 'none', fontSize: '14px',
          }}>
            + Add Ware
          </Link>
        </div>
      </div>

      {/* Stats row */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '16px', marginBottom: '36px',
      }}>
        {stats.map(stat => (
          <Link key={stat.label} href={stat.href} style={{
            backgroundColor: '#f5f0e8',
            border: '1px solid #e8e0d4',
            borderRadius: '10px',
            padding: '22px 24px',
            textDecoration: 'none',
          }}>
            <div style={{ fontSize: '11px', letterSpacing: '.14em', textTransform: 'uppercase', color: '#8a7a5e', marginBottom: '8px' }}>
              {stat.label}
            </div>
            <div style={{ fontFamily: '"Source Serif 4", serif', fontSize: '36px', color: '#29261b' }}>
              {stat.value}
            </div>
          </Link>
        ))}
      </div>

      {/* Recent wares grid */}
      <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '18px', color: '#29261b', margin: 0 }}>
          Your Wares
        </h2>
        <Link href="/studio/wares" style={{ fontSize: '13px', color: '#5c7a6b', textDecoration: 'none' }}>
          View all →
        </Link>
      </div>

      {recentWares.length === 0 ? (
        <div style={{
          backgroundColor: '#f5f0e8', border: '1px dashed #e8e0d4',
          borderRadius: '10px', padding: '48px',
          textAlign: 'center',
        }}>
          <p style={{ color: '#8a7a5e', fontSize: '15px', marginBottom: '20px' }}>
            No wares yet. Photograph something you made and add your first listing.
          </p>
          <Link href="/studio/wares/new" style={{
            backgroundColor: '#5c7a6b', color: '#fff',
            padding: '10px 20px', borderRadius: '6px',
            textDecoration: 'none', fontSize: '14px',
          }}>
            Add your first ware
          </Link>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '14px',
        }}>
          {recentWares.map(ware => (
            <Link key={ware.id} href={`/studio/wares/${ware.id}`} style={{
              textDecoration: 'none',
              backgroundColor: '#f5f0e8',
              border: '1px solid #e8e0d4',
              borderRadius: '10px',
              overflow: 'hidden',
              display: 'block',
            }}>
              <div style={{ aspectRatio: '1', backgroundColor: '#ede7da', position: 'relative', overflow: 'hidden' }}>
                {ware.imageUrl && (
                  <img
                    src={ware.imageUrl}
                    alt={ware.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
                {ware.cascadeStatus === 'SOLD' && (
                  <div style={{
                    position: 'absolute', top: '8px', right: '8px',
                    backgroundColor: '#29261b', color: '#fefdfb',
                    fontSize: '10px', padding: '3px 8px', borderRadius: '4px',
                    letterSpacing: '.08em',
                  }}>
                    SOLD
                  </div>
                )}
                {ware.status === 'DRAFT' && (
                  <div style={{
                    position: 'absolute', top: '8px', left: '8px',
                    backgroundColor: 'rgba(41,38,27,.7)', color: '#c8c0b0',
                    fontSize: '10px', padding: '3px 8px', borderRadius: '4px',
                  }}>
                    Draft
                  </div>
                )}
              </div>
              <div style={{ padding: '12px' }}>
                <div style={{ fontSize: '13px', color: '#29261b', fontWeight: '500', marginBottom: '4px' }}>
                  {ware.name}
                </div>
                {ware.price && (
                  <div style={{ fontSize: '13px', color: '#6b6455' }}>
                    ${Number(ware.price).toFixed(2)}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
