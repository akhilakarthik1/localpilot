import { round2 } from './utils'

export interface LineInput {
  quantity: number
  unitPrice: number
}

export interface OrderTotals {
  subtotal: number
  discount: number
  taxRate: number
  taxAmount: number
  total: number
}

/**
 * The single source of truth for order maths on the client. The database
 * independently enforces non-negative totals and computes line totals; invoice
 * totals are always copied from the trusted order row.
 */
export function computeOrderTotals(
  items: LineInput[],
  discount: number,
  taxRate: number,
): OrderTotals {
  const subtotal = round2(
    items.reduce((sum, item) => {
      const qty = Number(item.quantity) || 0
      const price = Number(item.unitPrice) || 0
      return sum + round2(qty * price)
    }, 0),
  )
  const safeDiscount = round2(Math.min(Math.max(Number(discount) || 0, 0), subtotal))
  const safeRate = Math.min(Math.max(Number(taxRate) || 0, 0), 100)
  const taxable = round2(subtotal - safeDiscount)
  const taxAmount = round2((taxable * safeRate) / 100)
  const total = round2(taxable + taxAmount)

  return {
    subtotal,
    discount: safeDiscount,
    taxRate: safeRate,
    taxAmount,
    total,
  }
}

export function outstandingOf(order: { total: number; paidAmount: number }): number {
  return round2(Math.max(0, order.total - order.paidAmount))
}
