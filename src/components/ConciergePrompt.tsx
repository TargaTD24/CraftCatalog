interface ConciergePromptProps {
  message: string
  nextLabel: string
  nextHref: string
}

export default function ConciergePrompt({ message, nextLabel, nextHref }: ConciergePromptProps) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '14px 20px',
      backgroundColor: 'rgba(60,74,48,.1)',
      border: '1px solid rgba(60,74,48,.3)',
      borderRadius: '8px',
      marginBottom: '24px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ fontSize: '16px' }}>✓</span>
        <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: '#3c4a30' }}>
          {message}
        </span>
      </div>
      <a href={nextHref} style={{
        backgroundColor: '#bc5a29', color: '#f4ece0',
        padding: '8px 20px', borderRadius: '6px',
        fontFamily: '"Oswald", sans-serif', fontSize: '11px',
        letterSpacing: '.1em', textTransform: 'uppercase',
        textDecoration: 'none',
        outline: '2px dashed rgba(244,236,224,.55)',
        outlineOffset: '-5px',
      }}>
        {nextLabel} →
      </a>
    </div>
  )
}
