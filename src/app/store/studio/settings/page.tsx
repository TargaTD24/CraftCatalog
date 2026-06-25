'use client'

import { useEffect, useState } from 'react'

export default function SettingsPage() {
  const [form, setForm] = useState({
    storeName: '',
    supportEmail: '',
    sellerEmail: '',
    handle: '',
    wagePerHourDollars: '',
    announcementEnabled: false,
    announcementText: '',
    craftTags: '',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/studio/settings')
      .then(r => r.json())
      .then(d => {
        setForm({
          storeName: d.storeName ?? '',
          supportEmail: d.supportEmail ?? '',
          sellerEmail: d.sellerEmail ?? '',
          handle: d.handle ?? '',
          wagePerHourDollars: d.wagePerHourCents ? String(d.wagePerHourCents / 100) : '',
          announcementEnabled: d.announcementEnabled ?? false,
          announcementText: d.announcementText ?? '',
          craftTags: (d.craftTags ?? []).join(', '),
        })
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  async function save() {
    setSaving(true)
    await fetch('/api/studio/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeName: form.storeName,
        supportEmail: form.supportEmail,
        sellerEmail: form.sellerEmail,
        handle: form.handle,
        wagePerHourCents: form.wagePerHourDollars ? Math.round(parseFloat(form.wagePerHourDollars) * 100) : null,
        announcementEnabled: form.announcementEnabled,
        announcementText: form.announcementText,
        craftTags: form.craftTags.split(',').map((t: string) => t.trim()).filter(Boolean),
      }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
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
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '11px',
    letterSpacing: '.12em',
    textTransform: 'uppercase',
    color: '#8a7a5e',
    marginBottom: '7px',
  }

  if (loading) return <p style={{ color: '#8a7a5e' }}>Loading...</p>

  return (
    <div style={{ maxWidth: '600px' }}>
      <h1 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '26px', color: '#29261b', marginBottom: '32px' }}>
        Settings
      </h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '20px', marginTop: 0 }}>
            Store identity
          </h2>
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Store name</label>
            <input style={fieldStyle} value={form.storeName} onChange={e => setForm(f => ({ ...f, storeName: e.target.value }))} />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Handle</label>
            <input style={fieldStyle} value={form.handle} placeholder="yourname" onChange={e => setForm(f => ({ ...f, handle: e.target.value }))} />
            <div style={{ fontSize: '12px', color: '#8a7a5e', marginTop: '5px' }}>craftcatalog.co/{form.handle || 'yourname'}</div>
          </div>
          <div>
            <label style={labelStyle}>Craft tags</label>
            <input style={fieldStyle} value={form.craftTags} placeholder="ceramics, textiles, jewelry" onChange={e => setForm(f => ({ ...f, craftTags: e.target.value }))} />
            <div style={{ fontSize: '12px', color: '#8a7a5e', marginTop: '5px' }}>Comma-separated</div>
          </div>
        </section>

        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '20px', marginTop: 0 }}>
            Pricing calculator
          </h2>
          <div>
            <label style={labelStyle}>Your hourly wage ($ per hour)</label>
            <input
              type="number"
              style={fieldStyle}
              value={form.wagePerHourDollars}
              placeholder="25"
              min="0"
              step="0.01"
              onChange={e => setForm(f => ({ ...f, wagePerHourDollars: e.target.value }))}
            />
            <div style={{ fontSize: '12px', color: '#8a7a5e', marginTop: '5px' }}>
              Suggested price = (materials cost + hours × wage) × 2.5
            </div>
          </div>
        </section>

        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '20px', marginTop: 0 }}>
            Contact
          </h2>
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Support email</label>
            <input type="email" style={fieldStyle} value={form.supportEmail} onChange={e => setForm(f => ({ ...f, supportEmail: e.target.value }))} />
          </div>
          <div>
            <label style={labelStyle}>Studio login email</label>
            <input type="email" style={fieldStyle} value={form.sellerEmail} onChange={e => setForm(f => ({ ...f, sellerEmail: e.target.value }))} />
          </div>
        </section>

        <section style={{ backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4', borderRadius: '10px', padding: '24px' }}>
          <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '20px', marginTop: 0 }}>
            Announcement bar
          </h2>
          <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <input
              type="checkbox"
              id="ann-toggle"
              checked={form.announcementEnabled}
              onChange={e => setForm(f => ({ ...f, announcementEnabled: e.target.checked }))}
            />
            <label htmlFor="ann-toggle" style={{ fontSize: '14px', color: '#29261b', cursor: 'pointer' }}>
              Enable announcement bar
            </label>
          </div>
          {form.announcementEnabled && (
            <div>
              <label style={labelStyle}>Announcement text</label>
              <input style={fieldStyle} value={form.announcementText} onChange={e => setForm(f => ({ ...f, announcementText: e.target.value }))} />
            </div>
          )}
        </section>
      </div>

      <div style={{ marginTop: '28px' }}>
        <button
          onClick={save}
          disabled={saving}
          style={{
            backgroundColor: '#29261b', color: '#fefdfb',
            padding: '12px 28px', borderRadius: '6px',
            border: 'none', cursor: saving ? 'default' : 'pointer',
            fontSize: '14px', fontFamily: '"Geist", sans-serif',
            opacity: saving ? 0.7 : 1,
          }}
        >
          {saved ? 'Saved' : saving ? 'Saving...' : 'Save settings'}
        </button>
      </div>
    </div>
  )
}
