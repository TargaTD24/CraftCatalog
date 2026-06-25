'use client'
import { useState, useEffect } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import Link from 'next/link'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)
const CART_KEY = 'craftcatalog-cart'

interface CartItem {
  id: string
  slug: string
  name: string
  price: number
  imageUrl: string
  qty: number
}

type Step = 'details' | 'payment' | 'confirmation'

function PaymentForm({
  clientSecret, form, cart,
  onSuccess
}: {
  clientSecret: string
  form: any
  cart: CartItem[]
  onSuccess: (saleNumber: string) => void
}) {
  const stripe = useStripe()
  const elements = useElements()
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    if (!stripe || !elements) return
    setProcessing(true)
    setError('')

    const { error: submitError } = await elements.submit()
    if (submitError) {
      setError(submitError.message ?? 'Payment failed')
      setProcessing(false)
      return
    }

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    })

    if (confirmError) {
      setError(confirmError.message ?? 'Payment failed')
      setProcessing(false)
      return
    }

    if (paymentIntent?.status === 'succeeded') {
      const res = await fetch('/api/checkout/confirm-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentIntentId: paymentIntent.id,
          cart, form, shipping: form.shipping, promoApplied: false,
        }),
      })
      const data = await res.json()
      if (data.orderNumber) {
        onSuccess(data.orderNumber)
      } else {
        setError('Order creation failed. Please contact support.')
      }
    }

    setProcessing(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PaymentElement />
      {error && (
        <div style={{ fontSize: '13px', color: '#c0392b' }}>{error}</div>
      )}
      <div style={{ display: 'flex', gap: '12px' }}>
        <button
          type="button"
          onClick={() => window.history.back()}
          style={{
            padding: '13px 22px', borderRadius: '6px',
            border: '1px solid #e8e0d4', backgroundColor: 'transparent',
            fontSize: '14px', cursor: 'pointer', color: '#6b6455',
          }}
        >← Back</button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={processing || !stripe}
          style={{
            flex: 1,
            backgroundColor: processing ? '#a0b8af' : '#5c7a6b',
            color: '#fefdfb',
            padding: '13px 32px', borderRadius: '6px', border: 'none',
            fontSize: '14px', cursor: processing ? 'wait' : 'pointer',
          }}
        >
          {processing ? 'Processing...' : 'Place Order'}
        </button>
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [mounted, setMounted] = useState(false)
  const [step, setStep] = useState<Step>('details')
  const [saleNumber, setSaleNumber] = useState('')
  const [clientSecret, setClientSecret] = useState('')

  const [form, setForm] = useState({
    email: '', firstName: '', lastName: '',
    address: '', city: '', state: '', zip: '',
    shipping: 'standard',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem(CART_KEY)
    if (stored) setCart(JSON.parse(stored))
  }, [])

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const freeShipping = subtotal >= 50
  const shippingCost = freeShipping ? 0 : 4.95
  const total = subtotal + shippingCost

  function validateDetails() {
    const e: Record<string, string> = {}
    if (!form.email) e.email = 'Required'
    if (!form.firstName) e.firstName = 'Required'
    if (!form.lastName) e.lastName = 'Required'
    if (!form.address) e.address = 'Required'
    if (!form.city) e.city = 'Required'
    if (!form.state) e.state = 'Required'
    if (!form.zip) e.zip = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function proceedToPayment() {
    if (!validateDetails()) return
    const res = await fetch('/api/checkout/create-payment-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cart, shipping: form.shipping, promoApplied: false }),
    })
    const data = await res.json()
    if (data.clientSecret) {
      setClientSecret(data.clientSecret)
      setStep('payment')
    }
  }

  function handleOrderSuccess(num: string) {
    setSaleNumber(num)
    localStorage.removeItem(CART_KEY)
    setStep('confirmation')
  }

  const inputStyle = (field: string): React.CSSProperties => ({
    width: '100%', padding: '10px 14px',
    backgroundColor: '#fefdfb',
    border: `1px solid ${errors[field] ? '#c0392b' : '#e8e0d4'}`,
    borderRadius: '6px', fontSize: '14px', color: '#29261b',
    boxSizing: 'border-box',
  })

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '12px', fontWeight: '500',
    color: '#6b6455', marginBottom: '6px',
  }

  if (!mounted) return null

  return (
    <main style={{ backgroundColor: '#fefdfb', minHeight: '100vh' }}>

      <header style={{
        padding: '16px 40px',
        borderBottom: '1px solid #e8e0d4',
        backgroundColor: '#fefdfb',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <Link href="/store" style={{ textDecoration: 'none', fontFamily: '"Source Serif 4", serif', fontSize: '18px', color: '#29261b' }}>
          Craft Catalog
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#5c7a6b' }} />
          <span style={{ fontSize: '13px', color: '#6b6455' }}>Secure Checkout</span>
        </div>
      </header>

      {step === 'confirmation' ? (
        <div style={{ maxWidth: '560px', margin: '80px auto', padding: '0 40px', textAlign: 'center' }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '50%',
            backgroundColor: '#eaf0ec', border: '2px solid #5c7a6b',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 24px', fontSize: '24px', color: '#5c7a6b',
          }}>✓</div>
          <h1 style={{
            fontFamily: '"Source Serif 4", serif', fontSize: '30px',
            color: '#29261b', marginBottom: '8px', fontWeight: '400',
          }}>Order Confirmed</h1>
          <p style={{ fontSize: '16px', color: '#8a7a5e', marginBottom: '8px' }}>
            {saleNumber}
          </p>
          <p style={{ fontSize: '14px', color: '#6b6455', marginBottom: '32px' }}>
            A confirmation has been sent to {form.email}.
          </p>
          <Link href="/store/catalog" style={{
            display: 'inline-block',
            backgroundColor: '#5c7a6b', color: '#fefdfb',
            padding: '13px 32px', borderRadius: '6px',
            fontSize: '14px', textDecoration: 'none',
          }}>Browse More</Link>
        </div>
      ) : (
        <div style={{ maxWidth: '1060px', margin: '0 auto', padding: '40px', display: 'grid', gridTemplateColumns: '1fr 340px', gap: '48px' }}>
          <div>
            {/* Progress steps */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '32px' }}>
              {(['details', 'payment'] as Step[]).map((s, i) => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    width: '26px', height: '26px', borderRadius: '50%',
                    backgroundColor: step === s ? '#29261b' : step === 'payment' && s === 'details' ? '#5c7a6b' : '#e8e0d4',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '12px', color: '#fefdfb',
                  }}>
                    {step === 'payment' && s === 'details' ? '✓' : i + 1}
                  </div>
                  <span style={{ fontSize: '12px', color: step === s ? '#29261b' : '#8a7a5e', letterSpacing: '.04em' }}>
                    {s === 'details' ? 'Details' : 'Payment'}
                  </span>
                  {i === 0 && <div style={{ width: '32px', height: '1px', backgroundColor: '#e8e0d4' }} />}
                </div>
              ))}
            </div>

            {step === 'details' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ fontSize: '13px', color: '#8a7a5e', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '4px' }}>Contact</div>
                <div>
                  <label style={labelStyle}>Email *</label>
                  <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} style={inputStyle('email')} placeholder="you@example.com" />
                </div>
                <div style={{ fontSize: '13px', color: '#8a7a5e', textTransform: 'uppercase', letterSpacing: '.06em', marginTop: '8px', marginBottom: '4px' }}>Shipping Address</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>First Name *</label>
                    <input value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} style={inputStyle('firstName')} />
                  </div>
                  <div>
                    <label style={labelStyle}>Last Name *</label>
                    <input value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} style={inputStyle('lastName')} />
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Street Address *</label>
                  <input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} style={inputStyle('address')} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>City *</label>
                    <input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} style={inputStyle('city')} />
                  </div>
                  <div>
                    <label style={labelStyle}>State *</label>
                    <input value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} style={inputStyle('state')} maxLength={2} />
                  </div>
                  <div>
                    <label style={labelStyle}>ZIP *</label>
                    <input value={form.zip} onChange={e => setForm(f => ({ ...f, zip: e.target.value }))} style={inputStyle('zip')} />
                  </div>
                </div>
                <button onClick={proceedToPayment} style={{
                  backgroundColor: '#29261b', color: '#fefdfb',
                  padding: '13px 32px', borderRadius: '6px', border: 'none',
                  fontSize: '15px', cursor: 'pointer', marginTop: '8px',
                  fontFamily: '"Source Serif 4", serif',
                }}>
                  Continue to Payment
                </button>
              </div>
            )}

            {step === 'payment' && clientSecret && (
              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret,
                  appearance: {
                    theme: 'flat',
                    variables: {
                      colorPrimary: '#5c7a6b',
                      colorBackground: '#fefdfb',
                      colorText: '#29261b',
                      colorDanger: '#c0392b',
                      borderRadius: '6px',
                    },
                  },
                }}
              >
                <PaymentForm
                  clientSecret={clientSecret}
                  form={form}
                  cart={cart}
                  onSuccess={handleOrderSuccess}
                />
              </Elements>
            )}
          </div>

          {/* Order summary */}
          <div style={{
            backgroundColor: '#f5f0e8',
            border: '1px solid #e8e0d4',
            borderRadius: '10px',
            padding: '22px',
            height: 'fit-content',
            position: 'sticky', top: '24px',
          }}>
            <h2 style={{
              fontFamily: '"Source Serif 4", serif', fontSize: '15px',
              color: '#29261b', marginBottom: '16px', marginTop: 0, fontWeight: '400',
            }}>Order Summary</h2>

            {cart.map(item => (
              <div key={item.id} style={{
                display: 'flex', gap: '12px', alignItems: 'center',
                padding: '10px 0', borderBottom: '1px solid #e8e0d4',
              }}>
                {item.imageUrl && (
                  <img src={item.imageUrl} alt={item.name} style={{ width: '46px', height: '46px', objectFit: 'cover', borderRadius: '4px', backgroundColor: '#f5f0e8' }} />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', color: '#29261b' }}>{item.name}</div>
                  <div style={{ fontSize: '12px', color: '#8a7a5e' }}>Qty {item.qty}</div>
                </div>
                <div style={{ fontSize: '14px', color: '#29261b' }}>
                  ${(item.price * item.qty).toFixed(2)}
                </div>
              </div>
            ))}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px 0 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '14px', color: '#6b6455' }}>Subtotal</span>
                <span style={{ fontSize: '14px', color: '#29261b' }}>${subtotal.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '14px', color: '#6b6455' }}>Shipping</span>
                <span style={{ fontSize: '14px', color: freeShipping ? '#5c7a6b' : '#29261b' }}>
                  {freeShipping ? 'FREE' : `$${shippingCost.toFixed(2)}`}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid #e8e0d4' }}>
                <span style={{ fontFamily: '"Source Serif 4", serif', fontSize: '15px', color: '#29261b' }}>Total</span>
                <span style={{ fontFamily: '"Source Serif 4", serif', fontSize: '18px', color: '#29261b' }}>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
