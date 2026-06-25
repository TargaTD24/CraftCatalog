'use client'
import { useState, useEffect } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import Link from 'next/link'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

interface CartItem {
  id: string
  name: string
  product: string
  color: string
  hex: string
  size: string
  qty: number
  price: number
  imageUrl: string
}

type Step = 'details' | 'payment' | 'confirmation'

function PaymentForm({
  clientSecret, form, cart, shipping, promoApplied,
  onSuccess
}: {
  clientSecret: string
  form: any
  cart: CartItem[]
  shipping: string
  promoApplied: boolean
  onSuccess: (orderNumber: string) => void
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
          cart, form, shipping, promoApplied,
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
        <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '13px', color: '#bc5a29' }}>
          {error}
        </div>
      )}
      <div style={{ display: 'flex', gap: '12px' }}>
        <button
          type="button"
          onClick={() => window.history.back()}
          style={{
            padding: '14px 24px', borderRadius: '8px',
            border: '1px solid #c9bb9c', backgroundColor: 'transparent',
            fontFamily: '"Oswald", sans-serif', fontSize: '13px',
            letterSpacing: '.1em', textTransform: 'uppercase',
            cursor: 'pointer', color: '#544d40',
          }}
        >← Back</button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={processing || !stripe}
          style={{
            flex: 1,
            backgroundColor: processing ? '#c9bb9c' : '#bc5a29',
            color: '#f4ece0',
            padding: '14px 32px', borderRadius: '8px', border: 'none',
            fontFamily: '"Oswald", sans-serif', fontSize: '14px',
            letterSpacing: '.1em', textTransform: 'uppercase',
            cursor: processing ? 'wait' : 'pointer',
            outline: '2px dashed rgba(244,236,224,.55)',
            outlineOffset: '-6px',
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
  const [orderNumber, setOrderNumber] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [promoCode, setPromoCode] = useState('')
  const [promoApplied, setPromoApplied] = useState(false)
  const [promoError, setPromoError] = useState('')

  const [form, setForm] = useState({
    email: '', firstName: '', lastName: '',
    address: '', city: '', state: '', zip: '',
    shipping: 'standard',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem('uncharted-stitch-cart')
    if (stored) setCart(JSON.parse(stored))
  }, [])

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const discountAmount = promoApplied ? subtotal * 0.10 : 0
  const discountedSubtotal = subtotal - discountAmount
  const freeShipping = discountedSubtotal >= 50
  const shippingCost = form.shipping === 'express' ? 9.95 : freeShipping ? 0 : 4.95
  const total = discountedSubtotal + shippingCost

  function applyPromo() {
    if (promoCode.toUpperCase() === 'STITCH10') {
      setPromoApplied(true)
      setPromoError('')
    } else {
      setPromoError('Invalid promo code')
    }
  }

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
      body: JSON.stringify({ cart, shipping: form.shipping, promoApplied }),
    })
    const data = await res.json()
    if (data.clientSecret) {
      setClientSecret(data.clientSecret)
      setStep('payment')
    }
  }

  function handleOrderSuccess(num: string) {
    setOrderNumber(num)
    localStorage.removeItem('uncharted-stitch-cart')
    setStep('confirmation')
  }

  const inputStyle = (field: string): React.CSSProperties => ({
    width: '100%', padding: '10px 14px',
    backgroundColor: '#faf5e9',
    border: `1px solid ${errors[field] ? '#bc5a29' : '#c9bb9c'}`,
    borderRadius: '8px', fontFamily: '"DM Sans", sans-serif',
    fontSize: '14px', color: '#262119', boxSizing: 'border-box',
  })

  const labelStyle: React.CSSProperties = {
    display: 'block', fontFamily: '"Oswald", sans-serif',
    fontSize: '11px', textTransform: 'uppercase',
    letterSpacing: '.14em', color: '#8a8070', marginBottom: '6px',
  }

  const sectionStyle: React.CSSProperties = {
    fontFamily: '"Oswald", sans-serif', fontSize: '14px',
    textTransform: 'uppercase', letterSpacing: '.1em',
    color: '#3c4a30', marginBottom: '16px', marginTop: '8px',
    paddingBottom: '8px', borderBottom: '1.5px dashed #c5b794',
  }

  if (!mounted) return null

  return (
    <main style={{
      backgroundColor: '#e9dfca',
      backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(60,74,48,.05) 1px, transparent 0)',
      backgroundSize: '18px 18px',
      minHeight: '100vh',
    }}>

      <header style={{
        padding: '16px 40px',
        borderBottom: '1px solid #c9bb9c',
        backgroundColor: '#e9dfca',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <Link href="/" style={{ textDecoration: 'none' }}>
          <span style={{
            fontFamily: '"Oswald", sans-serif', fontSize: '20px',
            textTransform: 'uppercase', letterSpacing: '.06em', color: '#262119',
          }}>Uncharted Stitch</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#4f7a3f' }} />
          <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '13px', color: '#544d40' }}>
            Secure Checkout
          </span>
        </div>
      </header>

      {step === 'confirmation' ? (
        <div style={{ maxWidth: '600px', margin: '80px auto', padding: '0 40px', textAlign: 'center' }}>
          <div style={{
            width: '64px', height: '64px', borderRadius: '50%',
            backgroundColor: 'rgba(79,122,63,.16)',
            border: '2px dashed #4f7a3f',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 24px', fontSize: '28px',
          }}>✓</div>
          <h1 style={{
            fontFamily: '"Oswald", sans-serif', fontSize: '32px',
            textTransform: 'uppercase', letterSpacing: '.04em',
            color: '#262119', marginBottom: '8px',
          }}>Order Stitched Up!</h1>
          <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '16px', color: '#8a8070', marginBottom: '8px' }}>
            Order #{orderNumber}
          </p>
          <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: '#544d40', marginBottom: '32px' }}>
            A confirmation has been sent to {form.email}. Your order will ship in 3-5 business days.
          </p>
          <Link href="/catalog" style={{
            display: 'inline-block',
            backgroundColor: '#bc5a29', color: '#f4ece0',
            padding: '14px 32px', borderRadius: '8px',
            fontFamily: '"Oswald", sans-serif', fontSize: '13px',
            letterSpacing: '.1em', textTransform: 'uppercase',
            textDecoration: 'none',
            outline: '2px dashed rgba(244,236,224,.55)',
            outlineOffset: '-6px',
          }}>Keep Browsing</Link>
        </div>
      ) : (
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '40px', display: 'grid', gridTemplateColumns: '1fr 380px', gap: '48px' }}>
          <div>
            {/* Progress */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '32px' }}>
              {(['details', 'payment'] as Step[]).map((s, i) => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    width: '28px', height: '28px', borderRadius: '50%',
                    backgroundColor: step === s ? '#bc5a29' : step === 'payment' && s === 'details' ? '#3c4a30' : '#c9bb9c',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: '"Oswald", sans-serif', fontSize: '12px', color: '#f4ece0',
                  }}>
                    {step === 'payment' && s === 'details' ? '✓' : i + 1}
                  </div>
                  <span style={{
                    fontFamily: '"Oswald", sans-serif', fontSize: '11px',
                    textTransform: 'uppercase', letterSpacing: '.1em',
                    color: step === s ? '#262119' : '#8a8070',
                  }}>
                    {s === 'details' ? 'Details' : 'Payment'}
                  </span>
                  {i === 0 && <div style={{ width: '40px', height: '1.5px', borderTop: '1.5px dashed #c5b794' }} />}
                </div>
              ))}
            </div>

            {step === 'details' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={sectionStyle}>Contact</div>
                <div>
                  <label style={labelStyle}>Email *</label>
                  <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} style={inputStyle('email')} placeholder="you@example.com" />
                </div>
                <div style={sectionStyle}>Shipping Address</div>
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
                <div style={sectionStyle}>Delivery</div>
                {[
                  { value: 'standard', label: 'Standard Shipping', sub: '5-7 business days', price: freeShipping ? 'FREE' : '$4.95' },
                  { value: 'express', label: 'Express Shipping', sub: '2-3 business days', price: '$9.95' },
                ].map(opt => (
                  <label key={opt.value} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '14px 16px', borderRadius: '8px', cursor: 'pointer',
                    border: form.shipping === opt.value ? '2px solid #bc5a29' : '1.5px solid #c9bb9c',
                    backgroundColor: form.shipping === opt.value ? 'rgba(188,90,41,.06)' : '#faf5e9',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <input type="radio" name="shipping" value={opt.value} checked={form.shipping === opt.value} onChange={e => setForm(f => ({ ...f, shipping: e.target.value }))} style={{ accentColor: '#bc5a29' }} />
                      <div>
                        <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: '#262119', fontWeight: 500 }}>{opt.label}</div>
                        <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '12px', color: '#8a8070' }}>{opt.sub}</div>
                      </div>
                    </div>
                    <span style={{ fontFamily: '"Oswald", sans-serif', fontSize: '14px', color: opt.price === 'FREE' ? '#3c6b2f' : '#262119' }}>{opt.price}</span>
                  </label>
                ))}
                <button onClick={proceedToPayment} style={{
                  backgroundColor: '#bc5a29', color: '#f4ece0',
                  padding: '14px 32px', borderRadius: '8px', border: 'none',
                  fontFamily: '"Oswald", sans-serif', fontSize: '14px',
                  letterSpacing: '.1em', textTransform: 'uppercase',
                  cursor: 'pointer',
                  outline: '2px dashed rgba(244,236,224,.55)',
                  outlineOffset: '-6px',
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
                      colorPrimary: '#bc5a29',
                      colorBackground: '#faf5e9',
                      colorText: '#262119',
                      colorDanger: '#bc5a29',
                      fontFamily: 'DM Sans, sans-serif',
                      borderRadius: '8px',
                    },
                  },
                }}
              >
                <PaymentForm
                  clientSecret={clientSecret}
                  form={form}
                  cart={cart}
                  shipping={form.shipping}
                  promoApplied={promoApplied}
                  onSuccess={handleOrderSuccess}
                />
              </Elements>
            )}
          </div>

          {/* Order summary */}
          <div style={{
            backgroundColor: '#f6f1e7',
            border: '1px solid #d8ccae',
            borderRadius: '12px',
            padding: '24px',
            height: 'fit-content',
            position: 'sticky', top: '24px',
          }}>
            <h2 style={{
              fontFamily: '"Oswald", sans-serif', fontSize: '14px',
              textTransform: 'uppercase', letterSpacing: '.1em',
              color: '#262119', marginBottom: '16px',
            }}>Order Summary</h2>

            {cart.map(item => (
              <div key={item.id} style={{
                display: 'flex', gap: '12px', alignItems: 'center',
                padding: '10px 0', borderBottom: '1.5px dashed #c5b794',
              }}>
                <div style={{ position: 'relative' }}>
                  <img src={item.imageUrl} alt={item.name} style={{ width: '48px', height: '48px', objectFit: 'contain', borderRadius: '6px', backgroundColor: '#f2ead8' }} />
                  <div style={{
                    position: 'absolute', top: '-6px', right: '-6px',
                    width: '18px', height: '18px', borderRadius: '50%',
                    backgroundColor: '#262119', color: '#f4ece0',
                    fontFamily: '"Oswald", sans-serif', fontSize: '10px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>{item.qty}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '13px', color: '#262119', fontWeight: 500 }}>{item.name}</div>
                  <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '11px', color: '#8a8070' }}>{item.color} · {item.size}</div>
                </div>
                <div style={{ fontFamily: '"Oswald", sans-serif', fontSize: '14px', color: '#bc5a29' }}>
                  ${(item.price * item.qty).toFixed(2)}
                </div>
              </div>
            ))}

            <div style={{ padding: '16px 0', borderBottom: '1.5px dashed #c5b794' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  value={promoCode}
                  onChange={e => setPromoCode(e.target.value)}
                  placeholder="Promo code"
                  disabled={step === 'payment'}
                  style={{
                    flex: 1, padding: '8px 12px',
                    backgroundColor: '#faf5e9', border: '1px solid #c9bb9c',
                    borderRadius: '6px', fontFamily: '"DM Sans", sans-serif',
                    fontSize: '13px', color: '#262119',
                  }}
                />
                <button onClick={applyPromo} disabled={step === 'payment'} style={{
                  padding: '8px 16px', borderRadius: '6px',
                  backgroundColor: '#3c4a30', color: '#f4ece0',
                  border: 'none', cursor: 'pointer',
                  fontFamily: '"Oswald", sans-serif', fontSize: '11px',
                  textTransform: 'uppercase', letterSpacing: '.1em',
                }}>Apply</button>
              </div>
              {promoApplied && <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '12px', color: '#3c6b2f', marginTop: '6px' }}>✓ STITCH10 — 10% off</div>}
              {promoError && <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '12px', color: '#bc5a29', marginTop: '6px' }}>{promoError}</div>}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: '#544d40' }}>Subtotal</span>
                <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: '#262119' }}>${subtotal.toFixed(2)}</span>
              </div>
              {promoApplied && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: '#3c6b2f' }}>Discount</span>
                  <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: '#3c6b2f' }}>-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: '#544d40' }}>Shipping</span>
                <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '14px', color: freeShipping ? '#3c6b2f' : '#262119' }}>
                  {freeShipping ? 'FREE' : `$${shippingCost.toFixed(2)}`}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1.5px dashed #c5b794' }}>
                <span style={{ fontFamily: '"Oswald", sans-serif', fontSize: '16px', textTransform: 'uppercase', letterSpacing: '.06em', color: '#262119' }}>Total</span>
                <span style={{ fontFamily: '"Oswald", sans-serif', fontSize: '20px', color: '#bc5a29' }}>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
