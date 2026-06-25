import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

interface OrderConfirmationProps {
  to: string
  orderNumber: string
  customerName: string
  items: Array<{
    name: string
    color: string
    size: string
    qty: number
    price: number
  }>
  subtotal: number
  shippingAmount: number
  discountAmount: number
  totalAmount: number
  shippingMethod: string
  address: {
    line1: string
    city: string
    state: string
    zip: string
  }
  tenantName: string
  tenantDomain: string
}

export async function sendOrderConfirmation(props: OrderConfirmationProps) {
  const {
    to, orderNumber, customerName, items,
    subtotal, shippingAmount, discountAmount, totalAmount,
    shippingMethod, address, tenantName, tenantDomain,
  } = props

  const itemsHtml = items.map(item => `
    <tr>
      <td style="padding: 12px 0; border-bottom: 1px solid #e8dcc8; font-family: 'DM Sans', Arial, sans-serif; font-size: 14px; color: #262119;">
        ${item.name}<br/>
        <span style="color: #8a8070; font-size: 12px;">${item.color} · ${item.size} · Qty ${item.qty}</span>
      </td>
      <td style="padding: 12px 0; border-bottom: 1px solid #e8dcc8; text-align: right; font-family: 'Oswald', Arial, sans-serif; font-size: 14px; color: #bc5a29;">
        $${(item.price * item.qty).toFixed(2)}
      </td>
    </tr>
  `).join('')

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 0; background-color: #f4ece0;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4ece0; padding: 40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%;">

        <!-- Header -->
        <tr>
          <td style="background-color: #2c3623; padding: 32px 40px; border-radius: 12px 12px 0 0;">
            <p style="margin: 0; font-family: 'Oswald', Arial, sans-serif; font-size: 22px; text-transform: uppercase; letter-spacing: .1em; color: #f4ece0; font-weight: 700;">
              ${tenantName}
            </p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background-color: #faf5e9; padding: 40px; border-radius: 0 0 12px 12px;">

            <!-- Confirmation -->
            <h2 style="margin: 0 0 8px; font-family: 'Oswald', Arial, sans-serif; font-size: 28px; text-transform: uppercase; letter-spacing: .04em; color: #262119;">
              Order Stitched Up!
            </h2>
            <p style="margin: 0 0 32px; font-family: 'DM Sans', Arial, sans-serif; font-size: 15px; color: #8a8070;">
              Hi ${customerName} — your order <strong style="color: #262119;">#${orderNumber}</strong> is confirmed and being prepared.
            </p>

            <!-- Items -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
              <tr>
                <td style="padding-bottom: 8px; font-family: 'Oswald', Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: .14em; color: #8a8070; border-bottom: 2px solid #e8dcc8;">
                  Your Items
                </td>
                <td style="padding-bottom: 8px; text-align: right; font-family: 'Oswald', Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: .14em; color: #8a8070; border-bottom: 2px solid #e8dcc8;">
                  Price
                </td>
              </tr>
              ${itemsHtml}
            </table>

            <!-- Totals -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 32px;">
              ${discountAmount > 0 ? `
              <tr>
                <td style="padding: 6px 0; font-family: 'DM Sans', Arial, sans-serif; font-size: 14px; color: #544d40;">Discount</td>
                <td style="padding: 6px 0; text-align: right; font-family: 'DM Sans', Arial, sans-serif; font-size: 14px; color: #3c6b2f;">-$${discountAmount.toFixed(2)}</td>
              </tr>` : ''}
              <tr>
                <td style="padding: 6px 0; font-family: 'DM Sans', Arial, sans-serif; font-size: 14px; color: #544d40;">Shipping (${shippingMethod === 'EXPRESS' ? 'Express' : 'Standard'})</td>
                <td style="padding: 6px 0; text-align: right; font-family: 'DM Sans', Arial, sans-serif; font-size: 14px; color: ${shippingAmount === 0 ? '#3c6b2f' : '#544d40'};">${shippingAmount === 0 ? 'FREE' : `$${shippingAmount.toFixed(2)}`}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0 6px; font-family: 'Oswald', Arial, sans-serif; font-size: 16px; text-transform: uppercase; letter-spacing: .06em; color: #262119; border-top: 1.5px dashed #c9bb9c;">Total</td>
                <td style="padding: 12px 0 6px; text-align: right; font-family: 'Oswald', Arial, sans-serif; font-size: 20px; color: #bc5a29; border-top: 1.5px dashed #c9bb9c;">$${totalAmount.toFixed(2)}</td>
              </tr>
            </table>

            <!-- Shipping address -->
            <div style="background-color: #f2ead8; border-radius: 8px; padding: 20px; margin-bottom: 32px;">
              <div style="font-family: 'Oswald', Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: .14em; color: #8a8070; margin-bottom: 8px;">
                Ships To
              </div>
              <div style="font-family: 'DM Sans', Arial, sans-serif; font-size: 14px; color: #262119; line-height: 1.6;">
                ${customerName}<br/>
                ${address.line1}<br/>
                ${address.city}, ${address.state} ${address.zip}
              </div>
            </div>

            <!-- CTA -->
            <div style="text-align: center; margin-bottom: 32px;">
              <a href="https://${tenantDomain}/catalog" style="display: inline-block; background-color: #bc5a29; color: #f4ece0; padding: 14px 32px; border-radius: 8px; font-family: 'Oswald', Arial, sans-serif; font-size: 13px; letter-spacing: .1em; text-transform: uppercase; text-decoration: none;">
                Keep Browsing
              </a>
            </div>

            <!-- Footer -->
            <p style="margin: 0; font-family: 'DM Sans', Arial, sans-serif; font-size: 12px; color: #8a8070; text-align: center;">
              Questions? Reply to this email or visit <a href="https://${tenantDomain}" style="color: #bc5a29;">${tenantDomain}</a>
            </p>

          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
  `

  await resend.emails.send({
    from: `${tenantName} <orders@${tenantDomain}>`,
    to,
    subject: `Order Confirmed — #${orderNumber}`,
    html,
  })
}
