import { clsx, type ClassValue } from 'clsx'
import { format, parseISO, subMonths } from 'date-fns'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ───────────────────────────────── money ───────────────────────────────────
export function formatINR(
  value: number,
  opts: { compact?: boolean; decimals?: number } = {},
): string {
  const n = Number.isFinite(value) ? value : 0

  if (opts.compact && Math.abs(n) >= 1000) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(n)
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: opts.decimals ?? 0,
    maximumFractionDigits: opts.decimals ?? 2,
  }).format(n)
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatQty(value: number): string {
  return formatNumber(value, Number.isInteger(value) ? 0 : 2)
}

// ───────────────────────────────── dates ───────────────────────────────────
export function formatDate(input: string | Date | null | undefined, lang = 'en'): string {
  if (!input) return '—'
  const date = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'te' ? 'te-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(input: string | Date | null | undefined, lang = 'en'): string {
  if (!input) return '—'
  const date = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'te' ? 'te-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export function isoDaysAgo(days: number, hourOffset = 10): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hourOffset, 15, 0, 0)
  return d.toISOString()
}

export function isoMonthsAgo(months: number, day = 12): string {
  const d = subMonths(new Date(), months)
  d.setDate(Math.min(day, 28))
  d.setHours(11, 30, 0, 0)
  return d.toISOString()
}

/** Last N month buckets, oldest first: [{ key: '2026-07', label: 'Jul' }] */
export function recentMonthBuckets(count: number, lang = 'en'): { key: string; label: string }[] {
  const buckets: { key: string; label: string }[] = []
  for (let i = count - 1; i >= 0; i--) {
    const date = subMonths(new Date(), i)
    buckets.push({
      key: format(date, 'yyyy-MM'),
      label: new Intl.DateTimeFormat(lang === 'te' ? 'te-IN' : 'en-IN', {
        month: 'short',
      }).format(date),
    })
  }
  return buckets
}

export function monthKey(input: string | Date): string {
  const date = typeof input === 'string' ? parseISO(input) : input
  return format(date, 'yyyy-MM')
}

// ───────────────────────────────── strings ─────────────────────────────────
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

export function randomSuffix(length = 4): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  let out = ''
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return out
}

export function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0
    const v = char === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error) return error
  return 'Something went wrong. Please try again.'
}

export function percent(part: number, total: number): number {
  if (!total) return 0
  return Math.round((part / total) * 100)
}

export function sumBy<T>(items: T[], selector: (item: T) => number): number {
  return items.reduce((sum, item) => sum + (Number(selector(item)) || 0), 0)
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

// ──────────────────────────────── whatsapp ─────────────────────────────────
export function normalizeWhatsAppNumber(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`
  if (digits.length >= 11 && digits.length <= 15) return digits
  return digits
}

export function whatsappLink(phone: string, message: string): string {
  const number = normalizeWhatsAppNumber(phone)
  const base = number ? `https://wa.me/${number}` : 'https://wa.me/'
  return `${base}?text=${encodeURIComponent(message)}`
}

// ───────────────────────────────── exports ─────────────────────────────────
export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function downloadJSON(filename: string, data: unknown) {
  downloadBlob(
    filename,
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }),
  )
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
) {
  const content = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
  // BOM keeps Telugu/₹ text readable in Excel.
  downloadBlob(filename, new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }))
}
