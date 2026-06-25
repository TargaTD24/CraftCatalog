import { notFound } from 'next/navigation'
import { getCurrentMaker } from '@/lib/tenant-context'
import { CartProvider } from '@/components/CartContext'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const maker = await getCurrentMaker()
  if (!maker) notFound()

  const t = maker.theme

  const themeVars = t ? {
    '--color-bg': t.colorBg,
    '--color-text': t.colorText,
    '--color-text-2': t.colorText2,
    '--color-text-3': t.colorText3,
    '--color-accent': t.colorAccent,
    '--color-accent-soft': t.colorAccentSoft,
    '--color-line': t.colorLine,
    '--color-surface': t.colorSurface,
    '--color-canvas': t.colorBg,
    '--color-canvas-raised': t.colorSurface,
    '--color-ink': t.colorText,
    '--color-border': t.colorLine,
    '--color-muted': t.colorText3,
  } : {}

  return (
    <div style={themeVars as React.CSSProperties}>
      <CartProvider>
        {children}
      </CartProvider>
    </div>
  )
}
