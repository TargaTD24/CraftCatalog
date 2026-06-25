'use client'

import { useCart } from '@/components/CartContext'
import { useState } from 'react'

interface Props {
  ware: {
    id: string
    slug: string
    name: string
    price: number
    imageUrl: string
  }
}

export default function WareAddToCart({ ware }: Props) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)

  function add() {
    addItem({
      id: ware.id,
      slug: ware.slug,
      name: ware.name,
      price: ware.price,
      imageUrl: ware.imageUrl,
      qty: 1,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <button
      onClick={add}
      style={{
        width: '100%',
        backgroundColor: added ? '#5c7a6b' : '#29261b',
        color: '#fefdfb',
        padding: '16px',
        borderRadius: '6px',
        border: 'none',
        cursor: 'pointer',
        fontSize: '16px',
        fontFamily: '"Source Serif 4", serif',
        transition: 'background-color 0.2s',
      }}
    >
      {added ? 'Added to cart' : 'Add to cart'}
    </button>
  )
}
