'use client'

import { useEffect, useState } from 'react'

interface SaleItem {
  id: string
  name: string
  qty: number
  unitPrice: number
}

interface Sale {
  id: string
  saleNumber: string
  saleType: 'ONLINE' | 'POS'
  customerName: string
  email: string
  totalAmount: number
  saleStatus: string
  paymentStatus: string
  cascadeRunAt: string | null
  createdAt: string
  items: SaleItem[]
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/studio/sales')
      .then(r => r.json())
      .then(d => { setSales(d.sales ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '26px', color: '#29261b', marginBottom: '28px' }}>
        Sales
      </h1>

      {loading ? (
        <p style={{ color: '#8a7a5e' }}>Loading...</p>
      ) : sales.length === 0 ? (
        <div style={{
          backgroundColor: '#f5f0e8', border: '1px dashed #e8e0d4',
          borderRadius: '10px', padding: '48px', textAlign: 'center',
        }}>
          <p style={{ color: '#8a7a5e', fontSize: '15px' }}>No sales yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {sales.map(sale => (
            <div key={sale.id} style={{
              backgroundColor: '#f5f0e8',
              border: '1px solid #e8e0d4',
              borderRadius: '10px',
              padding: '18px 20px',
              display: 'grid',
              gridTemplateColumns: '120px 1fr 1fr 120px 100px',
              gap: '16px',
              alignItems: 'center',
            }}>
              <div>
                <div style={{ fontSize: '12px', color: '#8a7a5e', marginBottom: '3px' }}>Sale #</div>
                <div style={{ fontSize: '14px', color: '#29261b', fontWeight: '500' }}>{sale.saleNumber}</div>
              </div>

              <div>
                <div style={{ fontSize: '14px', color: '#29261b' }}>{sale.customerName}</div>
                <div style={{ fontSize: '12px', color: '#8a7a5e' }}>{sale.email}</div>
              </div>

              <div>
                <div style={{ fontSize: '13px', color: '#6b6455' }}>
                  {sale.items.map(i => i.name).join(', ')}
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '16px', color: '#29261b', fontWeight: '500' }}>
                  ${Number(sale.totalAmount).toFixed(2)}
                </div>
                <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', marginTop: '4px' }}>
                  <span style={{
                    fontSize: '10px', padding: '2px 7px', borderRadius: '4px',
                    backgroundColor: sale.saleType === 'POS' ? '#eaf0ec' : '#f5f0e8',
                    color: sale.saleType === 'POS' ? '#5c7a6b' : '#6b6455',
                    border: '1px solid ' + (sale.saleType === 'POS' ? '#c8ddd4' : '#e8e0d4'),
                  }}>
                    {sale.saleType}
                  </span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12px', color: '#8a7a5e' }}>
                  {new Date(sale.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
                {sale.cascadeRunAt && (
                  <div style={{ fontSize: '11px', color: '#5c7a6b', marginTop: '3px' }}>
                    Cascade fired
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
