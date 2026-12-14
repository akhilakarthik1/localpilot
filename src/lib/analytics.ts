import { format, subMonths } from 'date-fns'
import type { Customer, Expense, Order, Product } from '@/types'
import { monthKey, recentMonthBuckets, round2, sumBy } from './utils'

export const activeOrders = (orders: Order[]) => orders.filter((order) => order.status !== 'cancelled')
export const paidOrders = (orders: Order[]) => orders.filter((order) => order.paymentStatus === 'paid')

export function ordersInMonth(orders: Order[], key: string): Order[] {
  return activeOrders(orders).filter((order) => monthKey(order.createdAt) === key)
}

export function expensesInMonth(expenses: Expense[], key: string): Expense[] {
  return expenses.filter((expense) => monthKey(expense.paidOn) === key)
}

export function outstandingTotal(orders: Order[]): number {
  return round2(
    activeOrders(orders).reduce((sum, order) => sum + Math.max(order.total - order.paidAmount, 0), 0),
  )
}

export function totalReceived(orders: Order[]): number {
  return round2(sumBy(activeOrders(orders), (order) => order.paidAmount))
}

export function salesTotal(orders: Order[]): number {
  return round2(sumBy(activeOrders(orders), (order) => order.total))
}

export function deltaPercent(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null
  return Math.round(((current - previous) / previous) * 100)
}

export interface MonthPoint {
  key: string
  label: string
  revenue: number
  expenses: number
  profit: number
  orders: number
}

export function monthlySeries(
  orders: Order[],
  expenses: Expense[],
  months: number,
  lang = 'en',
): MonthPoint[] {
  const buckets = recentMonthBuckets(months, lang)
  return buckets.map((bucket) => {
    const monthOrders = ordersInMonth(orders, bucket.key)
    const monthExpenses = expensesInMonth(expenses, bucket.key)
    const revenue = salesTotal(monthOrders)
    const expenseTotal = round2(sumBy(monthExpenses, (expense) => expense.amount))
    return {
      key: bucket.key,
      label: bucket.label,
      revenue,
      expenses: expenseTotal,
      profit: round2(revenue - expenseTotal),
      orders: monthOrders.length,
    }
  })
}

export function lastMonthKeys(): { current: string; previous: string } {
  return {
    current: format(new Date(), 'yyyy-MM'),
    previous: format(subMonths(new Date(), 1), 'yyyy-MM'),
  }
}

export function topProducts(
  orders: Order[],
  limit = 5,
): { name: string; quantity: number; revenue: number }[] {
  const map = new Map<string, { name: string; quantity: number; revenue: number }>()
  for (const order of activeOrders(orders)) {
    for (const item of order.items) {
      const key = item.productId ?? item.name.toLowerCase()
      const entry = map.get(key) ?? { name: item.name, quantity: 0, revenue: 0 }
      entry.quantity = round2(entry.quantity + item.quantity)
      entry.revenue = round2(entry.revenue + item.total)
      map.set(key, entry)
    }
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit)
}

export function topCustomers(
  orders: Order[],
  customers: Customer[],
  limit = 5,
): { name: string; orders: number; revenue: number; outstanding: number }[] {
  const map = new Map<string, { name: string; orders: number; revenue: number; outstanding: number }>()
  for (const order of activeOrders(orders)) {
    const key = order.customerId ?? order.customerName
    const entry = map.get(key) ?? {
      name: customers.find((customer) => customer.id === order.customerId)?.name ?? order.customerName,
      orders: 0,
      revenue: 0,
      outstanding: 0,
    }
    entry.orders += 1
    entry.revenue = round2(entry.revenue + order.total)
    entry.outstanding = round2(entry.outstanding + Math.max(order.total - order.paidAmount, 0))
    map.set(key, entry)
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit)
}

export function expenseBreakdown(expenses: Expense[]): { name: string; value: number }[] {
  const map = new Map<string, number>()
  for (const expense of expenses) {
    map.set(expense.category, round2((map.get(expense.category) ?? 0) + expense.amount))
  }
  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

export function customerStats(orders: Order[], customerId: string) {
  const rows = activeOrders(orders).filter((order) => order.customerId === customerId)
  return {
    orderCount: rows.length,
    totalSpent: round2(sumBy(rows, (order) => order.total)),
    outstanding: round2(
      rows.reduce((sum, order) => sum + Math.max(order.total - order.paidAmount, 0), 0),
    ),
  }
}

export function lowStockProducts(products: Product[], threshold = 5): Product[] {
  return products
    .filter((product) => product.stock !== null && product.stock <= threshold)
    .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))
    .slice(0, 6)
}

export function paymentMethodTotals(
  orders: Order[],
): { method: string; amount: number }[] {
  const map = new Map<string, number>()
  for (const order of orders) {
    if (order.paidAmount > 0) {
      map.set('collected', round2((map.get('collected') ?? 0) + order.paidAmount))
    }
  }
  return [...map.entries()].map(([method, amount]) => ({ method, amount }))
}

export function orderProfitEstimate(order: Order, products: Product[]): number {
  const cost = order.items.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.productId)
    return sum + (product?.cost ?? 0) * item.quantity
  }, 0)
  return round2(order.total - cost)
}

export const CHART_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#14b8a6',
  '#a855f7',
]
