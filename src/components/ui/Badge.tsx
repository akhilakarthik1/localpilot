import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type {
  InvoiceStatus,
  OrderStatus,
  PaymentStatus,
  RequestStatus,
  StaffRole,
  SubscriptionStatus,
} from '@/types'

type Tone = 'slate' | 'brand' | 'emerald' | 'amber' | 'rose' | 'violet' | 'sky'

const tones: Record<Tone, string> = {
  slate:
    'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  brand:
    'bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/20',
  emerald:
    'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20',
  amber:
    'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20',
  violet:
    'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/20',
}

export function Badge({
  children,
  tone = 'slate',
  dot = false,
  className,
}: {
  children: ReactNode
  tone?: Tone
  dot?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  )
}

const orderTones: Record<OrderStatus, Tone> = {
  pending: 'amber',
  confirmed: 'sky',
  completed: 'emerald',
  cancelled: 'rose',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone={orderTones[status]} dot>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  )
}

const paymentTones: Record<PaymentStatus, Tone> = {
  unpaid: 'rose',
  partial: 'amber',
  paid: 'emerald',
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge tone={paymentTones[status]} dot>
      {status === 'partial' ? 'Partial' : status === 'unpaid' ? 'Unpaid' : 'Paid'}
    </Badge>
  )
}

const invoiceTones: Record<InvoiceStatus, Tone> = {
  draft: 'slate',
  sent: 'sky',
  paid: 'emerald',
  overdue: 'rose',
  cancelled: 'slate',
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <Badge tone={invoiceTones[status]} dot>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  )
}

const requestTones: Record<RequestStatus, Tone> = {
  pending: 'amber',
  approved: 'emerald',
  rejected: 'rose',
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return (
    <Badge tone={requestTones[status]} dot>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  )
}

const subscriptionTones: Record<SubscriptionStatus, Tone> = {
  active: 'emerald',
  past_due: 'amber',
  canceled: 'rose',
}

export function SubscriptionStatusBadge({ status }: { status: SubscriptionStatus }) {
  return (
    <Badge tone={subscriptionTones[status]} dot>
      {status === 'past_due' ? 'Past due' : status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  )
}

export function RoleBadge({ role }: { role: StaffRole }) {
  return (
    <Badge tone={role === 'owner' ? 'violet' : 'slate'}>
      {role === 'owner' ? 'Owner' : 'Staff'}
    </Badge>
  )
}
