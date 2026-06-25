import { getCurrentMaker } from '@/lib/tenant-context'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

export default async function WaresPage({ searchParams }: { searchParams: { filter?: string } }) {
  const maker = await getCurrentMaker()
  if (!maker) notFound()

  const filter = searchParams.filter
  const whereClause: any = { makerId: maker.id }

  if (filter === 'live') whereClause.cascadeStatus = 'LIVE'
  else if (filter === 'sold') whereClause.cascadeStatus = 'SOLD'
  else if (filter === 'draft') whereClause.status = 'DRAFT'

  const wares = await prisma.ware.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
  })

  const counts = await prisma.ware.groupBy({
    by: ['cascadeStatus'],
    where: { makerId: maker.id },
    _count: true,
  })

  const allCount = await prisma.ware.count({ where: { makerId: maker.id } })
  const liveCount = counts.find(c => c.cascadeStatus === 'LIVE')?._count ?? 0
  const soldCount = counts.find(c => c.cascadeStatus === 'SOLD')?._count ?? 0
  const draftCount = await prisma.ware.count({ where: { makerId: maker.id, status: 'DRAFT' } })

  const filters = [
    { label: `All (${allCount})`, value: undefined },
    { label: `Live (${liveCount})`, value: 'live' },
    { label: `Sold (${soldCount})`, value: 'sold' },
    { label: `Draft (${draftCount})`, value: 'draft' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <h1 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '26px', color: '#29261b', margin: 0 }}>
          Wares
        </h1>
        <Link href="/studio/wares/new" style={{
          backgroundColor: '#29261b', color: '#fefdfb',
          padding: '10px 20px', borderRadius: '6px',
          textDecoration: 'none', fontSize: '14px',
        }}>
          + Add Ware
        </Link>
      </div>

      {/* Filter chips */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        {filters.map(f => (
          <Link
            key={f.value ?? 'all'}
            href={f.value ? `/studio/wares?filter=${f.value}` : '/studio/wares'}
            style={{
              padding: '6px 14px', borderRadius: '999px',
              backgroundColor: filter === f.value ? '#29261b' : '#f5f0e8',
              color: filter === f.value ? '#fefdfb' : '#6b6455',
              border: '1px solid ' + (filter === f.value ? '#29261b' : '#e8e0d4'),
              textDecoration: 'none', fontSize: '13px',
            }}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {wares.length === 0 ? (
        <div style={{
          backgroundColor: '#f5f0e8', border: '1px dashed #e8e0d4',
          borderRadius: '10px', padding: '48px', textAlign: 'center',
        }}>
          <p style={{ color: '#8a7a5e', fontSize: '15px', marginBottom: '20px' }}>
            {filter ? `No ${filter} wares.` : 'No wares yet.'}
          </p>
          {!filter && (
            <Link href="/studio/wares/new" style={{
              backgroundColor: '#5c7a6b', color: '#fff',
              padding: '10px 20px', borderRadius: '6px',
              textDecoration: 'none', fontSize: '14px',
            }}>
              Add your first ware
            </Link>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
          {wares.map(ware => (
            <Link key={ware.id} href={`/studio/wares/${ware.id}`} style={{
              textDecoration: 'none',
              backgroundColor: '#f5f0e8',
              border: '1px solid #e8e0d4',
              borderRadius: '10px',
              overflow: 'hidden',
            }}>
              <div style={{ aspectRatio: '1', backgroundColor: '#ede7da', position: 'relative', overflow: 'hidden' }}>
                {ware.imageUrl && (
                  <img src={ware.imageUrl} alt={ware.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )}
                {ware.cascadeStatus === 'SOLD' && (
                  <div style={{
                    position: 'absolute', top: '8px', right: '8px',
                    backgroundColor: '#29261b', color: '#fefdfb',
                    fontSize: '10px', padding: '3px 8px', borderRadius: '4px',
                  }}>
                    SOLD
                  </div>
                )}
                {ware.status === 'DRAFT' && ware.cascadeStatus !== 'SOLD' && (
                  <div style={{
                    position: 'absolute', top: '8px', left: '8px',
                    backgroundColor: 'rgba(41,38,27,.65)', color: '#c8c0b0',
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {ware.price != null && (
                    <span style={{ fontSize: '13px', color: '#6b6455' }}>
                      ${Number(ware.price).toFixed(2)}
                    </span>
                  )}
                  {ware.materials.length > 0 && (
                    <span style={{ fontSize: '11px', color: '#8a7a5e' }}>
                      {ware.materials.slice(0, 2).join(', ')}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
