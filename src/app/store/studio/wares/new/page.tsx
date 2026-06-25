'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'

const MARGIN_MULTIPLIER = 2.5

export default function NewWarePage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)

  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [describing, setDescribing] = useState(false)

  const [form, setForm] = useState({
    name: '',
    title: '',
    story: '',
    tags: '',
    craftTags: '',
    materials: '',
    hours: '',
    costDollars: '',
    price: '',
  })

  const [aiDescription, setAiDescription] = useState('')
  const [suggestedPrice, setSuggestedPrice] = useState<number | null>(null)
  const [wagePerHour, setWagePerHour] = useState(25)
  const [saving, setSaving] = useState(false)
  const [wandLoading, setWandLoading] = useState<Record<string, boolean>>({})

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    const r = await fetch('/api/uploads/designs', { method: 'POST', body: fd })
    const d = await r.json()
    setImageUrl(d.url ?? '')
    setUploading(false)

    if (d.url) {
      setDescribing(true)
      const dr = await fetch('/api/ai/describe-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: d.url }),
      })
      const dd = await dr.json()
      setAiDescription(dd.description ?? '')
      if (dd.description && !form.story) {
        setForm(f => ({ ...f, story: dd.description }))
      }
      setDescribing(false)
    }
  }

  function recalcPrice() {
    const cost = parseFloat(form.costDollars) || 0
    const hours = parseFloat(form.hours) || 0
    const suggested = (cost + hours * wagePerHour) * MARGIN_MULTIPLIER
    if (suggested > 0) {
      setSuggestedPrice(Math.round(suggested * 100) / 100)
    }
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

  async function save(status: 'DRAFT' | 'ACTIVE') {
    if (!form.name || !imageUrl) return
    setSaving(true)
    const r = await fetch('/api/studio/wares', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        title: form.title || form.name,
        story: form.story,
        imageUrl,
        aiDescription,
        price: form.price ? parseFloat(form.price) : null,
        costCents: form.costDollars ? Math.round(parseFloat(form.costDollars) * 100) : null,
        hours: form.hours ? parseFloat(form.hours) : null,
        materials: form.materials.split(',').map(s => s.trim()).filter(Boolean),
        craftTags: form.craftTags.split(',').map(s => s.trim()).filter(Boolean),
        tags: form.tags.split(',').map(s => s.trim()).filter(Boolean),
        status,
      }),
    })
    const d = await r.json()
    setSaving(false)
    if (d.id) router.push(`/studio/wares/${d.id}`)
  }

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: '#fefdfb',
    border: '1px solid #e8e0d4',
    borderRadius: '6px',
    fontSize: '14px',
    color: '#29261b',
    outline: 'none',
    fontFamily: '"Geist", sans-serif',
    boxSizing: 'border-box',
    resize: 'vertical' as const,
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '11px',
    letterSpacing: '.12em',
    textTransform: 'uppercase',
    color: '#8a7a5e',
    marginBottom: '7px',
  }

  return (
    <div style={{ maxWidth: '700px' }}>
      <h1 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '26px', color: '#29261b', marginBottom: '32px' }}>
        Add Ware
      </h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Photo */}
        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '16px', marginTop: 0 }}>
            Photo
          </h2>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />

          {imageUrl ? (
            <div style={{ position: 'relative' }}>
              <img src={imageUrl} alt="Ware" style={{ width: '100%', maxHeight: '400px', objectFit: 'contain', borderRadius: '8px', backgroundColor: '#ede7da' }} />
              {describing && (
                <div style={{ marginTop: '12px', fontSize: '13px', color: '#5c7a6b' }}>
                  AI is describing your ware...
                </div>
              )}
              <button
                onClick={() => fileRef.current?.click()}
                style={{ marginTop: '12px', fontSize: '13px', color: '#6b6455', background: 'none', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
              >
                Replace photo
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              style={{
                width: '100%', aspectRatio: '4/3', maxHeight: '300px',
                backgroundColor: '#ede7da', border: '2px dashed #e8e0d4',
                borderRadius: '8px', cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: '12px', color: '#8a7a5e', fontSize: '14px',
                fontFamily: '"Geist", sans-serif',
              }}
            >
              {uploading ? 'Uploading...' : (
                <>
                  <span style={{ fontSize: '32px' }}>+</span>
                  <span>Tap to upload a photo</span>
                  <span style={{ fontSize: '12px' }}>PNG, JPG, WebP, HEIC</span>
                </>
              )}
            </button>
          )}
        </section>

        {/* Identity */}
        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '16px', marginTop: 0 }}>
            Identity
          </h2>
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Internal name</label>
            <input style={fieldStyle} value={form.name} placeholder="e.g. speckled stoneware mug #3" onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <label style={labelStyle}>Listing title</label>
            <div style={{ position: 'relative' }}>
              <input style={fieldStyle} value={form.title} placeholder="e.g. Speckled Stoneware Mug" onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              <button
                onClick={() => wand('title')}
                disabled={wandLoading.title}
                title="✨ Improve with AI"
                style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', opacity: wandLoading.title ? 0.5 : 1 }}
              >
                ✨
              </button>
            </div>
          </div>
        </section>

        {/* Story */}
        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '16px', marginTop: 0 }}>
            Story
          </h2>
          {aiDescription && (
            <div style={{ fontSize: '13px', color: '#5c7a6b', backgroundColor: '#eaf0ec', padding: '10px 12px', borderRadius: '6px', marginBottom: '12px' }}>
              AI saw: {aiDescription}
            </div>
          )}
          <div style={{ position: 'relative' }}>
            <textarea
              style={{ ...fieldStyle, minHeight: '100px' }}
              value={form.story}
              placeholder="Describe what you made and how..."
              onChange={e => setForm(f => ({ ...f, story: e.target.value }))}
            />
            <button
              onClick={() => wand('story')}
              disabled={wandLoading.story}
              title="✨ Improve with AI"
              style={{ position: 'absolute', right: '8px', top: '8px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', opacity: wandLoading.story ? 0.5 : 1 }}
            >
              ✨
            </button>
          </div>
        </section>

        {/* Materials + tags */}
        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '16px', marginTop: 0 }}>
            Materials & Tags
          </h2>
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Materials</label>
            <input style={fieldStyle} value={form.materials} placeholder="stoneware, iron oxide glaze" onChange={e => setForm(f => ({ ...f, materials: e.target.value }))} />
            <div style={{ fontSize: '12px', color: '#8a7a5e', marginTop: '5px' }}>Comma-separated</div>
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Craft tags</label>
            <input style={fieldStyle} value={form.craftTags} placeholder="ceramics, wheel-thrown" onChange={e => setForm(f => ({ ...f, craftTags: e.target.value }))} />
          </div>
          <div>
            <label style={labelStyle}>Tags</label>
            <input style={fieldStyle} value={form.tags} placeholder="mug, functional, gift" onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
          </div>
        </section>

        {/* Pricing calculator */}
        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '16px', marginTop: 0 }}>
            Pricing
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={labelStyle}>Materials cost ($)</label>
              <input type="number" style={fieldStyle} value={form.costDollars} placeholder="0.00" min="0" step="0.01"
                onChange={e => setForm(f => ({ ...f, costDollars: e.target.value }))} />
            </div>
            <div>
              <label style={labelStyle}>Hours invested</label>
              <input type="number" style={fieldStyle} value={form.hours} placeholder="0.0" min="0" step="0.5"
                onChange={e => setForm(f => ({ ...f, hours: e.target.value }))} />
            </div>
            <div>
              <label style={labelStyle}>Wage ($/hr)</label>
              <input type="number" style={fieldStyle} value={wagePerHour} min="0" step="1"
                onChange={e => setWagePerHour(parseFloat(e.target.value) || 0)} />
            </div>
          </div>

          {(form.costDollars || form.hours) && (
            <div style={{ marginBottom: '16px' }}>
              <button
                onClick={recalcPrice}
                style={{
                  fontSize: '13px', color: '#5c7a6b', background: 'none',
                  border: '1px solid #c8ddd4', borderRadius: '6px',
                  padding: '7px 14px', cursor: 'pointer',
                  fontFamily: '"Geist", sans-serif',
                }}
              >
                Calculate suggested price →
              </button>
              {suggestedPrice !== null && (
                <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '13px', color: '#6b6455' }}>
                    Suggested: ${suggestedPrice.toFixed(2)} (×{MARGIN_MULTIPLIER})
                  </span>
                  <button
                    onClick={() => setForm(f => ({ ...f, price: suggestedPrice.toFixed(2) }))}
                    style={{ fontSize: '12px', color: '#5c7a6b', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                  >
                    Use this price
                  </button>
                </div>
              )}
            </div>
          )}

          <div>
            <label style={labelStyle}>Listing price ($)</label>
            <input type="number" style={fieldStyle} value={form.price} placeholder="0.00" min="0" step="0.01"
              onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
          </div>
        </section>
      </div>

      {/* Actions */}
      <div style={{ marginTop: '28px', display: 'flex', gap: '12px' }}>
        <button
          onClick={() => save('ACTIVE')}
          disabled={saving || !form.name || !imageUrl}
          style={{
            backgroundColor: '#5c7a6b', color: '#fff',
            padding: '12px 28px', borderRadius: '6px',
            border: 'none', cursor: saving || !form.name || !imageUrl ? 'default' : 'pointer',
            fontSize: '14px', fontFamily: '"Geist", sans-serif',
            opacity: saving || !form.name || !imageUrl ? 0.6 : 1,
          }}
        >
          {saving ? 'Publishing...' : 'Publish'}
        </button>
        <button
          onClick={() => save('DRAFT')}
          disabled={saving || !form.name || !imageUrl}
          style={{
            backgroundColor: 'transparent', color: '#6b6455',
            padding: '12px 28px', borderRadius: '6px',
            border: '1px solid #e8e0d4', cursor: saving || !form.name || !imageUrl ? 'default' : 'pointer',
            fontSize: '14px', fontFamily: '"Geist", sans-serif',
            opacity: saving || !form.name || !imageUrl ? 0.6 : 1,
          }}
        >
          Save as draft
        </button>
      </div>
    </div>
  )
}
