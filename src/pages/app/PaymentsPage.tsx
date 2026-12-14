import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Coins, Plus, ReceiptIndianRupee, RotateCcw, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDebounce, useDocumentTitle } from '@/hooks'
import { outstandingTotal } from '@/lib/analytics'
import { formatDate, formatINR, getErrorMessage, monthKey } from '@/lib/utils'
import type { Payment, PaymentMethod } from '@/types'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  TableShell,
  TableSkeleton,
  tdClass,
  thClass,
} from '@/components/ui'
import { RecordPaymentModal } from './RecordPaymentModal'

const PAGE_SIZE = 12

export default function PaymentsPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('nav.payments'))
  const { business, isOwner } = useBusiness()
  const [search, setSearch] = useState('')
  const [method, setMethod] = useState<'all' | PaymentMethod>('all')
  const [page, setPage] = useState(1)
  const [recordOpen, setRecordOpen] = useState(false)
  const [voiding, setVoiding] = useState<Payment | null>(null)
  const [voidBusy, setVoidBusy] = useState(false)

  const debounced = useDebounce(search, 250)
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [payments, orders, customers] = await Promise.all([
      dataRepo.listPayments(business.id),
      dataRepo.listOrders(business.id),
      dataRepo.listCustomers(business.id),
    ])
    return { payments, orders, customers }
  }, [business.id])

  const payments = data?.payments ?? []
  const orders = data?.orders ?? []
  const customers = data?.customers ?? []

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    return payments.filter((payment) => {
      if (method !== 'all' && payment.method !== method) return false
      if (!query) return true
      const order = orders.find((entry) => entry.id === payment.orderId)
      const customer = customers.find((entry) => entry.id === payment.customerId)
      return [order?.orderNumber, order?.customerName, customer?.name, payment.reference, payment.notes]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(query))
    })
  }, [payments, orders, customers, debounced, method])

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const nowKey = monthKey(new Date())
  const collectedThisMonth = payments
    .filter((payment) => monthKey(payment.paidOn) === nowKey)
    .reduce((sum, payment) => sum + payment.amount, 0)
  const collectedTotal = payments.reduce((sum, payment) => sum + payment.amount, 0)
  const due = outstandingTotal(orders)

  const handleVoid = async () => {
    if (!voiding) return
    setVoidBusy(true)
    try {
      await dataRepo.voidPayment(voiding.id, business.id)
      toast.success(t('payments.voided'))
      setVoiding(null)
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setVoidBusy(false)
    }
  }

  const hasBalance = orders.some(
    (order) => order.status !== 'cancelled' && order.total > order.paidAmount,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('payments.title')}
        description={t('payments.subtitle')}
        action={
          <Button
            onClick={() => setRecordOpen(true)}
            disabled={!hasBalance}
            leftIcon={<Plus className="size-4" aria-hidden />}
          >
            {t('payments.record')}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Coins className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('payments.collectedMonth')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{formatINR(collectedThisMonth, { compact: true })}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <ReceiptIndianRupee className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('payments.totalCollected')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{formatINR(collectedTotal, { compact: true })}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
            <Wallet className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('dashboard.outstandingTotal')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{formatINR(due, { compact: true })}</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={t('payments.searchPlaceholder')}
            className="max-w-sm"
          />
          <div className="flex items-center gap-2">
            <Select
              value={method}
              onChange={(event) => {
                setMethod(event.target.value as 'all' | PaymentMethod)
                setPage(1)
              }}
              className="w-auto min-w-[130px]"
              aria-label={t('payments.allMethods')}
            >
              <option value="all">{t('payments.allMethods')}</option>
              {(['cash', 'upi', 'card', 'bank', 'other'] as PaymentMethod[]).map((entry) => (
                <option key={entry} value={entry}>{t(`method.${entry}`)}</option>
              ))}
            </Select>
            <p className="text-xs text-slate-400">{filtered.length} {t('common.payments').toLowerCase()}</p>
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Wallet className="size-6" aria-hidden />}
            title={payments.length === 0 ? t('payments.emptyTitle') : t('common.noResults')}
            description={payments.length === 0 ? t('payments.emptyDesc') : t('customers.noMatchDesc')}
            action={
              payments.length === 0 && hasBalance ? (
                <Button onClick={() => setRecordOpen(true)} leftIcon={<Plus className="size-4" aria-hidden />}>
                  {t('payments.record')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.date')}</th>
                  <th className={thClass}>{t('common.order')}</th>
                  <th className={thClass}>{t('payments.method')}</th>
                  <th className={thClass}>{t('common.reference')}</th>
                  <th className={`${thClass} text-right`}>{t('common.amount')}</th>
                  <th className={`${thClass} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((payment) => {
                  const order = orders.find((entry) => entry.id === payment.orderId)
                  const customer = customers.find((entry) => entry.id === payment.customerId)
                  return (
                    <tr key={payment.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className={tdClass}>
                        <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(payment.paidOn, i18n.language)}
                        </span>
                      </td>
                      <td className={tdClass}>
                        {order ? (
                          <Link to={`/app/orders/${order.id}`} className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400">
                            {order.orderNumber}
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                        <p className="max-w-[180px] truncate text-[11px] text-slate-400">
                          {order?.customerName ?? customer?.name ?? t('orders.walkIn')}
                        </p>
                      </td>
                      <td className={tdClass}>
                        <Badge tone="slate">{t(`method.${payment.method}`)}</Badge>
                      </td>
                      <td className={tdClass}>
                        <span className="block max-w-[160px] truncate text-xs text-slate-500 dark:text-slate-400">
                          {payment.reference || '—'}
                        </span>
                      </td>
                      <td className={`${tdClass} text-right font-semibold text-emerald-600 dark:text-emerald-400`}>
                        {formatINR(payment.amount)}
                      </td>
                      <td className={`${tdClass} text-right`}>
                        {isOwner ? (
                          <button
                            type="button"
                            onClick={() => setVoiding(payment)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                          >
                            <RotateCcw className="size-3" aria-hidden />
                            {t('payments.voidAction')}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">{t('common.view')}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </TableShell>
            <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
          </>
        )}
      </Card>

      {!isOwner && (
        <p className="text-center text-[11px] text-slate-400">{t('payments.staffNote')}</p>
      )}

      <RecordPaymentModal
        businessId={business.id}
        orders={orders}
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        onSaved={reload}
      />

      <ConfirmDialog
        open={Boolean(voiding)}
        onClose={() => setVoiding(null)}
        onConfirm={() => void handleVoid()}
        title={t('payments.voidTitle')}
        description={t('payments.voidDesc')}
        confirmLabel={t('payments.voidAction')}
        loading={voidBusy}
      />
    </div>
  )
}
