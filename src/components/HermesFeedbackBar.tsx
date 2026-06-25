'use client'
import { useState, useEffect } from 'react'

interface HermesFeedbackBarProps {
  sessionId: string
  outputIds: string[]
}

export default function HermesFeedbackBar({ sessionId, outputIds }: HermesFeedbackBarProps) {
  const [rating, setRating] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Only show if wand was used at least once this session
    setVisible(outputIds.length > 0)
  }, [outputIds])

  if (!visible || submitted) {
    return submitted ? (
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        padding: '10px 16px',
        backgroundColor: 'rgba(79,122,63,.12)',
        border: '1px solid rgba(79,122,63,.3)',
        borderRadius: '8px',
        marginTop: '8px',
      }}>
        <span style={{ fontSize: '14px' }}>✓</span>
        <span style={{
          fontFamily: '"Oswald", sans-serif',
          fontSize: '11px', textTransform: 'uppercase',
          letterSpacing: '.1em', color: '#3c6b2f',
        }}>
          Got it — the AI is learning your style!
        </span>
      </div>
    ) : null
  }

  async function submitRating(stars: number) {
    setRating(stars)
    try {
      await fetch('/api/ai/session-rating', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, starRating: stars, outputIds }),
      })
      setSubmitted(true)
    } catch (e) {
      console.error('Rating failed', e)
    }
  }

  const activeRating = hover ?? rating

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '12px',
      padding: '12px 16px',
      backgroundColor: '#f2ead8',
      border: '1px solid #c9bb9c',
      borderRadius: '8px',
      marginTop: '8px',
    }}>
      <span style={{
        fontFamily: '"Oswald", sans-serif',
        fontSize: '11px', textTransform: 'uppercase',
        letterSpacing: '.1em', color: '#544d40',
        whiteSpace: 'nowrap',
      }}>
        Rate the writing assist:
      </span>
      <div style={{ display: 'flex', gap: '4px' }}>
        {[1, 2, 3, 4, 5].map(star => (
          <button
            key={star}
            type="button"
            onClick={() => submitRating(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(null)}
            style={{
              background: 'none', border: 'none',
              cursor: 'pointer', padding: '2px',
              fontSize: '22px', lineHeight: 1,
              filter: (activeRating ?? 0) >= star ? 'none' : 'grayscale(1) opacity(0.35)',
              transition: 'filter 0.1s',
            }}
          >
            ⭐
          </button>
        ))}
      </div>
      <span style={{
        fontFamily: '"DM Sans", sans-serif',
        fontSize: '12px', color: '#8a8070',
        fontStyle: 'italic',
      }}>
        {activeRating === 1 ? 'Not what I needed' :
         activeRating === 2 ? 'Could be better' :
         activeRating === 3 ? 'Good enough' :
         activeRating === 4 ? 'Really good' :
         activeRating === 5 ? 'Perfect — exactly my voice' :
         'Optional — helps the AI learn your style'}
      </span>
    </div>
  )
}
