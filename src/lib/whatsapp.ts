import { formatINR, formatQty, normalizeWhatsAppNumber, whatsappLink } from './utils'
import type { Business, Invoice, Order } from '@/types'

export function catalogueUrl(slug: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://localpilot.app'
  return `${origin}/b/${slug}`
}

export function invoiceShareMessage(
  invoice: Invoice,
  order: Order,
  business: Business,
): string {
  const balance = Math.max(invoice.total - invoice.paidAmount, 0)
  const lines = [
    `Namaste from ${business.name}!`,
    '',
    `Invoice ${invoice.invoiceNumber}`,
    `Order ${order.orderNumber} · ${invoice.issueDate}`,
    `Total: ${formatINR(invoice.total)}`,
    balance > 0 ? `Balance due: ${formatINR(balance)}` : 'Status: Fully paid — thank you!',
  ]
  if (balance > 0 && business.upiId) lines.push(`Pay via UPI: ${business.upiId}`)
  lines.push('', `${business.phone} · ${business.city}`, 'Sent via LocalPilot')
  return lines.join('\n')
}

export function orderShareMessage(order: Order, business: Business): string {
  const lines = [
    `Namaste from ${business.name}!`,
    '',
    `Order ${order.orderNumber}`,
    ...order.items.map(
      (item) => `• ${item.name} × ${formatQty(item.quantity)} — ${formatINR(item.total)}`,
    ),
    '',
    `Subtotal: ${formatINR(order.subtotal)}`,
    ...(order.discount > 0 ? [`Discount: −${formatINR(order.discount)}`] : []),
    ...(order.taxAmount > 0 ? [`GST (${order.taxRate}%): ${formatINR(order.taxAmount)}`] : []),
    `Total: ${formatINR(order.total)}`,
    `Paid: ${formatINR(order.paidAmount)}`,
    `Balance: ${formatINR(Math.max(order.total - order.paidAmount, 0))}`,
  ]
  if (order.notes) lines.push('', `Note: ${order.notes}`)
  lines.push('', 'Thank you for your business!', `Sent via LocalPilot`)
  return lines.join('\n')
}

export function paymentReminderMessage(order: Order, business: Business): string {
  const balance = Math.max(order.total - order.paidAmount, 0)
  const lines = [
    `Namaste! A gentle reminder from ${business.name}.`,
    '',
    `Order ${order.orderNumber} has a balance of ${formatINR(balance)}.`,
  ]
  if (business.upiId) lines.push(`You can pay via UPI to ${business.upiId}.`)
  lines.push('', 'Thank you!', `${business.phone}`)
  return lines.join('\n')
}

export function catalogueShareMessage(businessName: string, slug: string): string {
  return [`Check out ${businessName} on LocalPilot.`, `Browse our catalogue and order on WhatsApp:`, catalogueUrl(slug)].join('\n')
}

export function whatsappUrlForCustomer(phone: string, message: string): string | null {
  const normalized = normalizeWhatsAppNumber(phone)
  if (normalized.length < 10) return null
  return whatsappLink(phone, message)
}

export function openWhatsApp(phone: string, message: string): boolean {
  const url = whatsappUrlForCustomer(phone, message)
  if (!url) return false
  window.open(url, '_blank', 'noopener,noreferrer')
  return true
}
