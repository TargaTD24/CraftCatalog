'use client'
import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const CART_KEY = 'craftcatalog-cart'

interface CartItem {
  id: string
  slug: string
  name: string
  price: number
  imageUrl: string
  qty: number
}

interface CartContextType {
  count: number
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (id: string) => void
  clearCart: () => void
  refreshCart: () => void
}

const CartContext = createContext<CartContextType>({
  count: 0,
  items: [],
  addItem: () => {},
  removeItem: () => {},
  clearCart: () => {},
  refreshCart: () => {},
})

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])

  const load = useCallback(() => {
    try {
      const raw = localStorage.getItem(CART_KEY)
      setItems(raw ? JSON.parse(raw) : [])
    } catch {
      setItems([])
    }
  }, [])

  const save = useCallback((next: CartItem[]) => {
    localStorage.setItem(CART_KEY, JSON.stringify(next))
    setItems(next)
    window.dispatchEvent(new Event('cart-updated'))
  }, [])

  useEffect(() => {
    load()
    window.addEventListener('storage', load)
    window.addEventListener('cart-updated', load)
    return () => {
      window.removeEventListener('storage', load)
      window.removeEventListener('cart-updated', load)
    }
  }, [load])

  function addItem(item: CartItem) {
    const next = [...items]
    const existing = next.find(i => i.id === item.id)
    if (existing) {
      existing.qty += item.qty
    } else {
      next.push(item)
    }
    save(next)
  }

  function removeItem(id: string) {
    save(items.filter(i => i.id !== id))
  }

  function clearCart() {
    save([])
  }

  const count = items.reduce((sum, i) => sum + i.qty, 0)

  return (
    <CartContext.Provider value={{ count, items, addItem, removeItem, clearCart, refreshCart: load }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
