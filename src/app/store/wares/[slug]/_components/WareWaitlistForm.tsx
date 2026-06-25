'use client'

import { useState } from 'react'

interface Props {
  wareId: string
  wareName: string
}

export default function WareWaitlistForm({ wareId, wareName }: Props) {
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setSubmitting(true)
    await fetch('/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wareId, email, note }),
    })
    setSubmitted(true)
    setSubmitting(false)
  }

  if (submitted) {
    return (
      <div style={{
        backgroundColor: 'var(--color-accent-soft, #eaf0ec)',
        border: '1px solid #c8ddd4',
        borderRadius: '8px', padding: '20px',
        fontSize: '15px', color: '#29261b',
      }}>
        You're on the list. If {wareName} comes back, you'll hear about it.
      </div>
    )
  }

  return (
    <div>
      <div style={{
        fontSize: '14px', color: 'var(--color-text-2, #6b6455)',
        marginBottom: '16px',
      }}>
        This piece is sold. Join the waitlist if you'd like to know when something similar is available.
      </div>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <input
          type="email"
          required
          placeholder="Your email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={{
            width: '100%',
            padding: '12px',
            backgroundColor: 'var(--color-surface, #f5f0e8)',
            border: '1px solid var(--color-line, #e8e0d4)',
            borderRadius: '6px',
            fontSize: '14px', color: '#29261b',
            outline: 'none',
            fontFamily: '"Geist", sans-serif',
            boxSizing: 'border-box',
          }}
        />
        <textarea
          placeholder="Optional note (what you're looking for)"
          value={note}
          onChange={e => setNote(e.target.value)}
          rows={2}
          style={{
            width: '100%',
            padding: '12px',
            backgroundColor: 'var(--color-surface, #f5f0e8)',
            border: '1px solid var(--color-line, #e8e0d4)',
            borderRadius: '6px',
            fontSize: '14px', color: '#29261b',
            outline: 'none', resize: 'none',
            fontFamily: '"Geist", sans-serif',
            boxSizing: 'border-box',
          }}
        />
        <button
          type="submit"
          disabled={submitting}
          style={{
            backgroundColor: 'var(--color-text, #29261b)', color: '#fefdfb',
            padding: '13px', borderRadius: '6px',
            border: 'none', cursor: submitting ? 'default' : 'pointer',
            fontSize: '14px',
            fontFamily: '"Geist", sans-serif',
            opacity: submitting ? 0.7 : 1,
          }}
        >
          {submitting ? 'Joining...' : 'Join waitlist'}
        </button>
      </form>
    </div>
  )
}
