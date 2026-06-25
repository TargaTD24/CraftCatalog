'use client'
import { useState } from 'react'

interface MagicWandButtonProps {
  targetId: string
  fieldType?: string
  collectionContext?: {
    brandVoice?: string
    targetCustomer?: string
    moodVibe?: string
    keyThemes?: string
  }
  onGenerated?: (outputId: string) => void
}

export default function MagicWandButton({
  targetId, fieldType = 'general', collectionContext, onGenerated
}: MagicWandButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleImprove() {
    const el = document.getElementById(targetId) as HTMLInputElement | HTMLTextAreaElement
    if (!el || !el.value.trim()) return

    setLoading(true)

    try {
      const res = await fetch('/api/ai/improve-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: el.value,
          fieldType,
          collectionContext,
        }),
      })
      const data = await res.json()
      if (data.improved) {
        // Fire a native input event with the new value so React controlled inputs pick it up
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
          'value'
        )?.set
        nativeInputValueSetter?.call(el, data.improved)
        el.dispatchEvent(new Event('input', { bubbles: true }))
        onGenerated?.(data.outputId)
      }
    } catch (e) {
      console.error('Brand Hermes failed', e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)' }}>
      <button
        type="button"
        onClick={handleImprove}
        disabled={loading}
        title="Improve with AI"
        style={{
          background: 'none', border: 'none',
          cursor: loading ? 'wait' : 'pointer',
          fontSize: '15px',
          opacity: loading ? 0.5 : 1,
          padding: '2px', lineHeight: 1,
        }}
      >
        {loading ? '⏳' : '✨'}
      </button>
    </div>
  )
}
