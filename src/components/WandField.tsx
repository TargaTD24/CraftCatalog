'use client'
import { useState } from 'react'
import MagicWandButton from './MagicWandButton'

interface WandFieldProps {
  id: string
  name: string
  type?: 'input' | 'textarea'
  rows?: number
  defaultValue?: string
  placeholder?: string
  required?: boolean
  style?: React.CSSProperties
  fieldType?: string
  context?: {
    brandVoice?: string
    targetCustomer?: string
    moodVibe?: string
    keyThemes?: string
  }
  onOutputGenerated?: (outputId: string) => void
}

export default function WandField({
  id, name, type = 'input', rows = 3,
  defaultValue, placeholder, required, style,
  fieldType, context, onOutputGenerated
}: WandFieldProps) {
  const [value, setValue] = useState(defaultValue ?? '')

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 40px 10px 14px',
    backgroundColor: '#faf5e9',
    border: '1px solid #c9bb9c',
    borderRadius: '8px',
    fontFamily: '"DM Sans", sans-serif',
    fontSize: '14px',
    color: '#262119',
    boxSizing: 'border-box',
    resize: type === 'textarea' ? 'vertical' : undefined,
    ...style,
  }

  return (
    <div>
      <div style={{ position: 'relative' }}>
        {type === 'textarea' ? (
          <textarea
            id={id} name={name} rows={rows}
            required={required} placeholder={placeholder}
            value={value}
            onChange={e => setValue(e.target.value)}
            style={fieldStyle}
          />
        ) : (
          <input
            id={id} name={name} type="text"
            required={required} placeholder={placeholder}
            value={value}
            onChange={e => setValue(e.target.value)}
            style={fieldStyle}
          />
        )}
        <MagicWandButton
          targetId={id}
          fieldType={fieldType}
          collectionContext={context}
          onGenerated={onOutputGenerated}
        />
      </div>
    </div>
  )
}
