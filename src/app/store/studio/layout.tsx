import { notFound } from 'next/navigation'
import { getCurrentMaker } from '@/lib/tenant-context'
import { requireSellerSession } from '@/lib/studio-auth'
import Link from 'next/link'

const NAV_ITEMS = [
  { label: 'Studio', href: '/studio' },
  { label: 'Wares', href: '/studio/wares' },
  { label: 'Categories', href: '/studio/categories' },
  { label: 'Sales', href: '/studio/sales' },
  { label: 'POS Mode', href: '/studio/pos' },
  { label: 'Settings', href: '/studio/settings' },
]

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const maker = await getCurrentMaker()
  if (!maker) notFound()

  await requireSellerSession(maker)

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
  } : {}

  return (
    <div style={{ ...themeVars as React.CSSProperties, display: 'flex', minHeight: '100vh', fontFamily: '"Geist", sans-serif', backgroundColor: 'var(--color-bg)' }}>

      {/* Sidebar */}
      <aside style={{
        width: '220px',
        backgroundColor: '#29261b',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        position: 'fixed',
        top: 0, left: 0, bottom: 0,
      }}>
        <div style={{
          padding: '24px 20px 16px',
          borderBottom: '1px solid rgba(255,255,255,.07)',
        }}>
          <div style={{
            fontFamily: '"Source Serif 4", serif',
            fontSize: '10px', letterSpacing: '.22em', textTransform: 'uppercase',
            color: '#8a7a5e', marginBottom: '6px',
          }}>
            Maker Studio
          </div>
          <div style={{
            fontFamily: '"Source Serif 4", serif',
            fontSize: '17px',
            color: '#fefdfb',
          }}>
            {maker.companyName}
          </div>
        </div>

        <nav style={{ padding: '12px 0', flex: 1 }}>
          {NAV_ITEMS.map(item => (
            <Link key={item.href} href={item.href} style={{
              display: 'flex', alignItems: 'center',
              padding: '11px 20px',
              color: item.href === '/studio/pos' ? '#5c7a6b' : '#c8c0b0',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: item.href === '/studio/pos' ? '500' : '400',
            }}>
              {item.href === '/studio/pos' && (
                <span style={{ marginRight: '8px', fontSize: '13px' }}>⊕</span>
              )}
              {item.label}
            </Link>
          ))}
        </nav>

        <div style={{
          padding: '16px 20px',
          borderTop: '1px solid rgba(255,255,255,.07)',
        }}>
          <Link href="/" style={{
            fontSize: '12px', color: '#6b6455',
            textDecoration: 'none',
          }}>
            ← Storefront
          </Link>
        </div>
      </aside>

      {/* Main */}
      <div style={{ marginLeft: '220px', flex: 1, backgroundColor: 'var(--color-bg)' }}>
        <div style={{
          backgroundColor: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-line)',
          padding: '14px 32px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 10,
        }}>
          <div style={{
            fontFamily: '"Source Serif 4", serif',
            fontSize: '16px',
            color: 'var(--color-text)',
          }}>
            Craft Catalog
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '7px', height: '7px', borderRadius: '50%',
              backgroundColor: '#5c7a6b',
            }} />
            <span style={{ fontSize: '13px', color: 'var(--color-text-2)' }}>
              Studio live
            </span>
          </div>
        </div>

        <div style={{ padding: '32px' }}>
          {children}
        </div>
      </div>
    </div>
  )
}
