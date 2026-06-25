'use client'
import { useCart } from './CartContext'
import Link from 'next/link'

export default function CartButton() {
  const { count } = useCart()
  return (
    <Link href="/cart" style={{
      backgroundColor: 'var(--color-ink, #262119)', color: '#f4ece0',
      padding: '8px 20px', borderRadius: '999px',
      fontFamily: '"Oswald", sans-serif', fontSize: '12px',
      letterSpacing: '.1em', textTransform: 'uppercase',
      textDecoration: 'none',
    }}>
      Cart ({count})
    </Link>
  )
}
