'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

export default function WareDetailPage() {
  const { id } = useParams()
  const router = useRouter()

  const [ware, setWare] = useState<any>(null)
  const [sales, setSales] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [markingSold, setMarkingSold] = useState(false)
  const [wandLoading, setWandLoading] = useState<Record<string, boolean>>({})

  const [form, setForm] = useState({
    name: '', title: '', story: '', tags: '', craftTags: '', materials: '', hours: '', costDollars: '', price: '',
  })

  useEffect(() => {
    fetch(`/api/studio/wares/${id}`)
      .then(r => r.json())
      .then(d => {
        setWare(d.ware)
        setSales(d.sales ?? [])
        if (d.ware) {
          setForm({
            name: d.ware.name ?? '',
            title: d.ware.title ?? '',
            story: d.ware.story ?? '',
            tags: (d.ware.tags ?? []).join(', '),
            craftTags: (d.ware.craftTags ?? []).join(', '),
            materials: (d.ware.materials ?? []).join(', '),
            hours: d.ware.hours ?? '',
            costDollars: d.ware.costCents ? String(d.ware.costCents / 100) : '',
            price: d.ware.price ?? '',
          })
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [id])

  async function save() {
    setSaving(true)
    await fetch(`/api/studio/wares/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name, title: form.title, story: form.story,
        price: form.price ? parseFloat(form.price) : null,
        costCents: form.costDollars ? Math.round(parseFloat(form.costDollars) * 100) : null,
        hours: form.hours ? parseFloat(form.hours) : null,
        materials: form.materials.split(',').map((s: string) => s.trim()).filter(Boolean),
        craftTags: form.craftTags.split(',').map((s: string) => s.trim()).filter(Boolean),
        tags: form.tags.split(',').map((s: string) => s.trim()).filter(Boolean),
      }),
    })
    setSaving(false)
  }

  async function markSold() {
    setMarkingSold(true)
    await fetch(`/api/studio/wares/${id}/mark-sold`, { method: 'POST' })
    router.refresh()
    const r = await fetch(`/api/studio/wares/${id}`)
    const d = await r.json()
    setWare(d.ware)
    setMarkingSold(false)
  }

  async function toggleStatus() {
    const next = ware.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE'
    await fetch(`/api/studio/wares/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    })
    setWare((w: any) => ({ ...w, status: next }))
  }

  async function wand(field: string) {
    const text = form[field as keyof typeof form]
    if (!text?.trim()) return
    setWandLoading(w => ({ ...w, [field]: true }))
    const r = await fetch('/api/ai/improve-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, fieldType: field }),
    })
    const d = await r.json()
    if (d.improved) setForm(f => ({ ...f, [field]: d.improved }))
    setWandLoading(w => ({ ...w, [field]: false }))
  }

  const fieldStyle: React.CSSProperties = {
    width: '100%', padding: '10px 12px',
    backgroundColor: '#fefdfb', border: '1px solid #e8e0d4',
    borderRadius: '6px', fontSize: '14px', color: '#29261b',
    outline: 'none', fontFamily: '"Geist", sans-serif', boxSizing: 'border-box',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '11px', letterSpacing: '.12em',
    textTransform: 'uppercase', color: '#8a7a5e', marginBottom: '7px',
  }

  if (loading) return <p style={{ color: '#8a7a5e' }}>Loading...</p>
  if (!ware) return <p style={{ color: '#8a7a5e' }}>Ware not found.</p>

  const isSold = ware.cascadeStatus === 'SOLD'

  return (
    <div style={{ maxWidth: '700px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <h1 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '22px', color: '#29261b', margin: 0 }}>
          {ware.name}
        </h1>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {isSold ? (
            <span style={{ fontSize: '13px', color: '#8a7a5e', backgroundColor: '#ede7da', padding: '6px 14px', borderRadius: '4px' }}>
              Sold
            </span>
          ) : (
            <button
              onClick={markSold}
              disabled={markingSold}
              style={{
                fontSize: '13px', color: '#29261b',
                backgroundColor: 'transparent', border: '1px solid #e8e0d4',
                padding: '8px 16px', borderRadius: '6px', cursor: 'pointer',
                fontFamily: '"Geist", sans-serif',
              }}
            >
              {markingSold ? 'Marking...' : 'Mark as sold'}
            </button>
          )}
          <button
            onClick={toggleStatus}
            style={{
              fontSize: '13px',
              backgroundColor: ware.status === 'ACTIVE' ? '#eaf0ec' : '#f5f0e8',
              color: ware.status === 'ACTIVE' ? '#5c7a6b' : '#6b6455',
              border: '1px solid ' + (ware.status === 'ACTIVE' ? '#c8ddd4' : '#e8e0d4'),
              padding: '8px 16px', borderRadius: '6px', cursor: 'pointer',
              fontFamily: '"Geist", sans-serif',
            }}
          >
            {ware.status === 'ACTIVE' ? 'Live' : 'Draft'} → toggle
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
        {ware.imageUrl && (
          <img src={ware.imageUrl} alt={ware.name} style={{ width: '180px', height: '180px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }} />
        )}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={labelStyle}>Internal name</label>
            <input style={fieldStyle} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <label style={labelStyle}>Listing title</label>
            <div style={{ position: 'relative' }}>
              <input style={fieldStyle} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              <button onClick={() => wand('title')} disabled={wandLoading.title}
                style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px', opacity: wandLoading.title ? 0.5 : 1 }}>
                ✨
              </button>
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={labelStyle}>Story</label>
        <div style={{ position: 'relative' }}>
          <textarea style={{ ...fieldStyle, minHeight: '90px', resize: 'vertical' }} value={form.story} onChange={e => setForm(f => ({ ...f, story: e.target.value }))} />
          <button onClick={() => wand('story')} disabled={wandLoading.story}
            style={{ position: 'absolute', right: '8px', top: '8px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px', opacity: wandLoading.story ? 0.5 : 1 }}>
            ✨
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
        <div>
          <label style={labelStyle}>Materials</label>
          <input style={fieldStyle} value={form.materials} onChange={e => setForm(f => ({ ...f, materials: e.target.value }))} />
        </div>
        <div>
          <label style={labelStyle}>Craft tags</label>
          <input style={fieldStyle} value={form.craftTags} onChange={e => setForm(f => ({ ...f, craftTags: e.target.value }))} />
        </div>
        <div>
          <label style={labelStyle}>Price ($)</label>
          <input type="number" style={fieldStyle} value={form.price} step="0.01" onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
        </div>
        <div>
          <label style={labelStyle}>Tags</label>
          <input style={fieldStyle} value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
        </div>
      </div>

      <button onClick={save} disabled={saving}
        style={{
          backgroundColor: '#5c7a6b', color: '#fff',
          padding: '11px 24px', borderRadius: '6px', border: 'none',
          cursor: saving ? 'default' : 'pointer', fontSize: '14px',
          fontFamily: '"Geist", sans-serif', opacity: saving ? 0.7 : 1, marginBottom: '32px',
        }}>
        {saving ? 'Saving...' : 'Save changes'}
      </button>

      {/* Sale history */}
      {sales.length > 0 && (
        <div>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '18px', color: '#29261b', marginBottom: '12px' }}>
            Sale history
          </h2>
          {sales.map((s: any) => (
            <div key={s.id} style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '8px', padding: '14px 16px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '14px', color: '#29261b' }}>{s.saleNumber} — {s.customerName}</div>
                <div style={{ fontSize: '12px', color: '#8a7a5e', marginTop: '3px' }}>{s.saleType} · {new Date(s.createdAt).toLocaleDateString()}</div>
              </div>
              <div style={{ fontSize: '15px', color: '#29261b', fontWeight: '500' }}>
                ${Number(s.totalAmount).toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
