'use client'

import { useEffect, useState } from 'react'

interface Ware {
  id: string
  name: string
  title: string | null
  imageUrl: string
  price: number | null
}

interface ConfirmSheet {
  ware: Ware
  open: boolean
}

export default function POSPage() {
  const [wares, setWares] = useState<Ware[]>([])
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState<ConfirmSheet | null>(null)
  const [method, setMethod] = useState<'cash' | 'link'>('link')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [recording, setRecording] = useState(false)
  const [result, setResult] = useState<{ saleNumber: string; link?: string } | null>(null)

  useEffect(() => {
    fetch('/api/studio/wares?filter=live&status=active')
      .then(r => r.json())
      .then(d => { setWares(d.wares ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  function openConfirm(ware: Ware) {
    setConfirm({ ware, open: true })
    setMethod('link')
    setCustomerName('')
    setCustomerEmail('')
    setResult(null)
  }

  function closeConfirm() {
    setConfirm(null)
    setResult(null)
  }

  async function recordSale() {
    if (!confirm) return
    setRecording(true)
    const r = await fetch('/api/studio/pos-sale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wareId: confirm.ware.id,
        method,
        customerName: customerName || 'POS Customer',
        customerEmail: customerEmail || null,
        amount: confirm.ware.price ?? 0,
      }),
    })
    const d = await r.json()
    setRecording(false)
    setResult({ saleNumber: d.saleNumber, link: d.paymentLink })
    // Remove the ware from the grid immediately
    if (d.saleNumber) {
      setWares(ws => ws.filter(w => w.id !== confirm.ware.id))
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <h1 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '26px', color: '#29261b', margin: 0 }}>
          POS Mode
        </h1>
        <div style={{ fontSize: '13px', color: '#8a7a5e' }}>
          {wares.length} live {wares.length === 1 ? 'ware' : 'wares'}
        </div>
      </div>

      {loading ? (
        <p style={{ color: '#8a7a5e' }}>Loading...</p>
      ) : wares.length === 0 ? (
        <div style={{ backgroundColor: '#f5f0e8', border: '1px dashed #e8e0d4', borderRadius: '10px', padding: '48px', textAlign: 'center' }}>
          <p style={{ color: '#8a7a5e', fontSize: '15px' }}>No live wares available for sale.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
          {wares.map(ware => (
            <button
              key={ware.id}
              onClick={() => openConfirm(ware)}
              style={{
                border: '2px solid #e8e0d4',
                borderRadius: '12px',
                overflow: 'hidden',
                backgroundColor: '#f5f0e8',
                cursor: 'pointer',
                padding: 0,
                textAlign: 'left',
                transition: 'border-color 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = '#5c7a6b')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = '#e8e0d4')}
            >
              <div style={{ aspectRatio: '1', backgroundColor: '#ede7da', overflow: 'hidden' }}>
                <img src={ware.imageUrl} alt={ware.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ padding: '14px 16px' }}>
                <div style={{ fontSize: '14px', color: '#29261b', fontWeight: '500', marginBottom: '5px', fontFamily: '"Source Serif 4", serif' }}>
                  {ware.title || ware.name}
                </div>
                {ware.price != null && (
                  <div style={{ fontSize: '18px', color: '#29261b', fontWeight: '600' }}>
                    ${Number(ware.price).toFixed(2)}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Confirm sheet */}
      {confirm && (
        <div
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(41,38,27,.5)',
            zIndex: 100, display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
          }}
          onClick={e => { if (e.target === e.currentTarget) closeConfirm() }}
        >
          <div style={{
            backgroundColor: '#fefdfb',
            borderRadius: '16px 16px 0 0',
            width: '100%', maxWidth: '520px',
            padding: '28px 28px 40px',
          }}>
            {result ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: '36px', marginBottom: '16px' }}>✓</div>
                <div style={{ fontFamily: '"Source Serif 4", serif', fontSize: '22px', color: '#29261b', marginBottom: '8px' }}>
                  Sale recorded
                </div>
                <div style={{ fontSize: '14px', color: '#6b6455', marginBottom: '20px' }}>
                  {result.saleNumber}
                </div>
                {result.link && (
                  <div style={{ backgroundColor: '#eaf0ec', border: '1px solid #c8ddd4', borderRadius: '8px', padding: '14px', marginBottom: '20px' }}>
                    <div style={{ fontSize: '12px', color: '#5c7a6b', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: '8px' }}>
                      Payment link
                    </div>
                    <a href={result.link} target="_blank" rel="noopener noreferrer"
                      style={{ fontSize: '13px', color: '#29261b', wordBreak: 'break-all' }}>
                      {result.link}
                    </a>
                  </div>
                )}
                <button onClick={closeConfirm} style={{
                  backgroundColor: '#29261b', color: '#fefdfb',
                  padding: '12px 28px', borderRadius: '6px',
                  border: 'none', cursor: 'pointer', fontSize: '14px',
                  fontFamily: '"Geist", sans-serif',
                }}>
                  Done
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', alignItems: 'flex-start' }}>
                  <img src={confirm.ware.imageUrl} alt="" style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontFamily: '"Source Serif 4", serif', fontSize: '18px', color: '#29261b', marginBottom: '4px' }}>
                      {confirm.ware.title || confirm.ware.name}
                    </div>
                    {confirm.ware.price != null && (
                      <div style={{ fontSize: '20px', color: '#29261b', fontWeight: '600' }}>
                        ${Number(confirm.ware.price).toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Customer (optional) */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ fontSize: '11px', letterSpacing: '.12em', textTransform: 'uppercase', color: '#8a7a5e', marginBottom: '10px' }}>
                    Customer (optional)
                  </div>
                  <input
                    style={{ width: '100%', padding: '10px 12px', backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '6px', fontSize: '14px', color: '#29261b', outline: 'none', fontFamily: '"Geist", sans-serif', boxSizing: 'border-box', marginBottom: '8px' }}
                    placeholder="Name"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                  />
                  <input
                    style={{ width: '100%', padding: '10px 12px', backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '6px', fontSize: '14px', color: '#29261b', outline: 'none', fontFamily: '"Geist", sans-serif', boxSizing: 'border-box' }}
                    placeholder="Email (for receipt)"
                    type="email"
                    value={customerEmail}
                    onChange={e => setCustomerEmail(e.target.value)}
                  />
                </div>

                {/* Method */}
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ fontSize: '11px', letterSpacing: '.12em', textTransform: 'uppercase', color: '#8a7a5e', marginBottom: '10px' }}>
                    Payment method
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <button
                      onClick={() => setMethod('link')}
                      style={{
                        padding: '14px', borderRadius: '8px', border: '2px solid ' + (method === 'link' ? '#5c7a6b' : '#e8e0d4'),
                        backgroundColor: method === 'link' ? '#eaf0ec' : '#f5f0e8',
                        cursor: 'pointer', fontFamily: '"Geist", sans-serif',
                      }}
                    >
                      <div style={{ fontSize: '18px', marginBottom: '6px' }}>🔗</div>
                      <div style={{ fontSize: '14px', color: '#29261b', fontWeight: '500' }}>Payment link</div>
                      <div style={{ fontSize: '12px', color: '#6b6455', marginTop: '3px' }}>Stripe link</div>
                    </button>
                    <button
                      onClick={() => setMethod('cash')}
                      style={{
                        padding: '14px', borderRadius: '8px', border: '2px solid ' + (method === 'cash' ? '#5c7a6b' : '#e8e0d4'),
                        backgroundColor: method === 'cash' ? '#eaf0ec' : '#f5f0e8',
                        cursor: 'pointer', fontFamily: '"Geist", sans-serif',
                      }}
                    >
                      <div style={{ fontSize: '18px', marginBottom: '6px' }}>💵</div>
                      <div style={{ fontSize: '14px', color: '#29261b', fontWeight: '500' }}>Mark sold — cash</div>
                      <div style={{ fontSize: '12px', color: '#6b6455', marginTop: '3px' }}>Record only</div>
                    </button>
                  </div>
                </div>

                <button
                  onClick={recordSale}
                  disabled={recording}
                  style={{
                    width: '100%', backgroundColor: '#5c7a6b', color: '#fff',
                    padding: '15px', borderRadius: '8px',
                    border: 'none', cursor: recording ? 'default' : 'pointer',
                    fontSize: '16px', fontFamily: '"Source Serif 4", serif',
                    opacity: recording ? 0.7 : 1,
                  }}
                >
                  {recording ? 'Recording sale...' : method === 'link' ? 'Generate payment link' : 'Mark sold'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
