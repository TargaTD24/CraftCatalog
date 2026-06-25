'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

const CART_KEY = 'craftcatalog-cart'

interface CartItem {
  id: string
  slug: string
  name: string
  price: number
  imageUrl: string
  qty: number
}

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem(CART_KEY)
    if (stored) setCart(JSON.parse(stored))
  }, [])

  function save(updated: CartItem[]) {
    setCart(updated)
    localStorage.setItem(CART_KEY, JSON.stringify(updated))
    window.dispatchEvent(new Event('cart-updated'))
  }

  function removeItem(id: string) {
    save(cart.filter(item => item.id !== id))
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const freeShipping = subtotal >= 50
  const shipping = freeShipping ? 0 : 4.95
  const total = subtotal + shipping

  if (!mounted) return null

  return (
    <main style={{ backgroundColor: 'var(--color-bg, #fefdfb)', minHeight: '100vh' }}>

      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 40px',
        borderBottom: '1px solid var(--color-line, #e8e0d4)',
        backgroundColor: 'var(--color-bg, #fefdfb)',
      }}>
        <Link href="/" style={{ textDecoration: 'none', fontFamily: '"Source Serif 4", serif', fontSize: '19px', color: '#29261b' }}>
          Studio
        </Link>
        <Link href="/catalog" style={{ fontSize: '14px', color: '#6b6455', textDecoration: 'none' }}>
          ← Continue shopping
        </Link>
      </nav>

      <div style={{ maxWidth: '860px', margin: '0 auto', padding: '40px' }}>
        <h1 style={{
          fontFamily: '"Source Serif 4", serif', fontSize: '32px',
          color: '#29261b', marginBottom: '32px', fontWeight: '400',
        }}>
          Your Cart
        </h1>

        {cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <p style={{ fontSize: '16px', color: '#8a7a5e', marginBottom: '24px' }}>
              Your cart is empty.
            </p>
            <Link href="/catalog" style={{
              backgroundColor: '#5c7a6b', color: '#fff',
              padding: '12px 28px', borderRadius: '6px',
              textDecoration: 'none', fontSize: '14px',
            }}>
              Browse wares
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '40px' }}>

            <div>
              {cart.map((item, i) => (
                <div key={item.id} style={{
                  display: 'grid', gridTemplateColumns: '72px 1fr auto',
                  gap: '16px', alignItems: 'start',
                  padding: '18px 0',
                  borderBottom: i < cart.length - 1 ? '1px solid #e8e0d4' : 'none',
                }}>
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '6px', backgroundColor: '#f5f0e8' }}
                  />
                  <div>
                    <div style={{ fontSize: '15px', color: '#29261b', marginBottom: '8px' }}>
                      {item.name}
                    </div>
                    <button onClick={() => removeItem(item.id)} style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: '12px', color: '#8a7a5e', textDecoration: 'underline', padding: 0,
                    }}>
                      Remove
                    </button>
                  </div>
                  <div style={{ fontSize: '16px', color: '#29261b', fontWeight: '500', textAlign: 'right' }}>
                    ${(item.price * item.qty).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            <div style={{
              backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4',
              borderRadius: '10px', padding: '22px',
              height: 'fit-content', position: 'sticky', top: '24px',
            }}>
              <h2 style={{ fontFamily: '"Source Serif 4", serif', fontSize: '16px', color: '#29261b', marginBottom: '18px', marginTop: 0 }}>
                Order Summary
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '14px', color: '#6b6455' }}>Subtotal</span>
                  <span style={{ fontSize: '14px', color: '#29261b' }}>${subtotal.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '14px', color: '#6b6455' }}>Shipping</span>
                  <span style={{ fontSize: '14px', color: freeShipping ? '#5c7a6b' : '#29261b' }}>
                    {freeShipping ? 'Free' : `$${shipping.toFixed(2)}`}
                  </span>
                </div>
                {!freeShipping && (
                  <div style={{ fontSize: '12px', color: '#8a7a5e' }}>
                    Add ${(50 - subtotal).toFixed(2)} more for free shipping
                  </div>
                )}
              </div>

              <div style={{
                display: 'flex', justifyContent: 'space-between',
                paddingTop: '14px', borderTop: '1px solid #e8e0d4', marginBottom: '18px',
              }}>
                <span style={{ fontFamily: '"Source Serif 4", serif', fontSize: '15px', color: '#29261b' }}>Total</span>
                <span style={{ fontFamily: '"Source Serif 4", serif', fontSize: '18px', color: '#29261b' }}>${total.toFixed(2)}</span>
              </div>

              <Link href="/checkout" style={{
                display: 'block', textAlign: 'center',
                backgroundColor: '#29261b', color: '#fefdfb',
                padding: '13px', borderRadius: '6px',
                textDecoration: 'none', fontSize: '15px',
                fontFamily: '"Source Serif 4", serif',
              }}>
                Checkout
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
