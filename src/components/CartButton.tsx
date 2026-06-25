'use client'
import { useCart } from './CartContext'
import Link from 'next/link'

export default function CartButton() {
  const { count } = useCart()
  return (
    <Link href="/store/cart" style={{
      backgroundColor: '#29261b', color: '#fefdfb',
      padding: '8px 20px', borderRadius: '999px',
      fontSize: '13px', textDecoration: 'none',
    }}>
      Cart {count > 0 ? `(${count})` : ''}
    </Link>
  )
}
