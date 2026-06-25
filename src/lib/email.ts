import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

interface SaleConfirmationProps {
  to: string
  saleNumber: string
  customerName: string
  items: Array<{
    name: string
    qty: number
    price: number
  }>
  subtotal: number
  shippingAmount: number
  discountAmount: number
  totalAmount: number
  shippingMethod: string | null
  address: {
    line1: string
    city: string
    state: string
    zip: string
  }
  makerName: string
  makerDomain: string
}

export async function sendOrderConfirmation(props: SaleConfirmationProps) {
  const {
    to, saleNumber, customerName, items,
    subtotal, shippingAmount, discountAmount, totalAmount,
    shippingMethod, address, makerName, makerDomain,
  } = props

  const itemsHtml = items.map(item => `
    <tr>
      <td style="padding: 12px 0; border-bottom: 1px solid #e8e0d4; font-family: Georgia, serif; font-size: 14px; color: #29261b;">
        ${item.name}
        <span style="display: block; color: #8a7a5e; font-size: 12px; font-family: Arial, sans-serif;">Qty ${item.qty}</span>
      </td>
      <td style="padding: 12px 0; border-bottom: 1px solid #e8e0d4; text-align: right; font-family: Arial, sans-serif; font-size: 14px; color: #29261b;">
        $${(item.price * item.qty).toFixed(2)}
      </td>
    </tr>
  `).join('')

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 0; background-color: #f5f0e8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f0e8; padding: 40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%;">

        <tr>
          <td style="background-color: #29261b; padding: 32px 40px; border-radius: 10px 10px 0 0;">
            <p style="margin: 0; font-family: Georgia, serif; font-size: 22px; color: #fefdfb; font-weight: normal;">
              ${makerName}
            </p>
          </td>
        </tr>

        <tr>
          <td style="background-color: #fefdfb; padding: 40px; border-radius: 0 0 10px 10px;">

            <h2 style="margin: 0 0 8px; font-family: Georgia, serif; font-size: 28px; color: #29261b; font-weight: normal;">
              Order Confirmed
            </h2>
            <p style="margin: 0 0 32px; font-family: Arial, sans-serif; font-size: 15px; color: #6b6455;">
              Hi ${customerName} — your order <strong style="color: #29261b;">${saleNumber}</strong> has been received. Thank you for supporting independent makers.
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
              <tr>
                <td style="padding-bottom: 8px; font-family: Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: .1em; color: #8a7a5e; border-bottom: 1px solid #e8e0d4;">
                  Your Items
                </td>
                <td style="padding-bottom: 8px; text-align: right; font-family: Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: .1em; color: #8a7a5e; border-bottom: 1px solid #e8e0d4;">
                  Price
                </td>
              </tr>
              ${itemsHtml}
            </table>

            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 32px;">
              ${discountAmount > 0 ? `
              <tr>
                <td style="padding: 6px 0; font-family: Arial, sans-serif; font-size: 14px; color: #6b6455;">Discount</td>
                <td style="padding: 6px 0; text-align: right; font-family: Arial, sans-serif; font-size: 14px; color: #5c7a6b;">-$${discountAmount.toFixed(2)}</td>
              </tr>` : ''}
              <tr>
                <td style="padding: 6px 0; font-family: Arial, sans-serif; font-size: 14px; color: #6b6455;">Shipping (${shippingMethod === 'EXPRESS' ? 'Express' : 'Standard'})</td>
                <td style="padding: 6px 0; text-align: right; font-family: Arial, sans-serif; font-size: 14px; color: ${shippingAmount === 0 ? '#5c7a6b' : '#6b6455'};">${shippingAmount === 0 ? 'FREE' : `$${shippingAmount.toFixed(2)}`}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0 6px; font-family: Georgia, serif; font-size: 16px; color: #29261b; border-top: 1px solid #e8e0d4;">Total</td>
                <td style="padding: 12px 0 6px; text-align: right; font-family: Georgia, serif; font-size: 20px; color: #29261b; border-top: 1px solid #e8e0d4;">$${totalAmount.toFixed(2)}</td>
              </tr>
            </table>

            <div style="background-color: #f5f0e8; border-radius: 8px; padding: 20px; margin-bottom: 32px;">
              <div style="font-family: Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: .1em; color: #8a7a5e; margin-bottom: 8px;">
                Ships To
              </div>
              <div style="font-family: Arial, sans-serif; font-size: 14px; color: #29261b; line-height: 1.6;">
                ${customerName}<br/>
                ${address.line1}<br/>
                ${address.city}, ${address.state} ${address.zip}
              </div>
            </div>

            <div style="text-align: center; margin-bottom: 32px;">
              <a href="https://${makerDomain}/store/catalog" style="display: inline-block; background-color: #5c7a6b; color: #fefdfb; padding: 14px 32px; border-radius: 6px; font-family: Arial, sans-serif; font-size: 13px; letter-spacing: .05em; text-decoration: none;">
                Browse More
              </a>
            </div>

            <p style="margin: 0; font-family: Arial, sans-serif; font-size: 12px; color: #8a7a5e; text-align: center;">
              Questions? Reply to this email or visit <a href="https://${makerDomain}" style="color: #5c7a6b;">${makerDomain}</a>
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
    from: `${makerName} <orders@${makerDomain}>`,
    to,
    subject: `Order Confirmed — ${saleNumber}`,
    html,
  })
}
