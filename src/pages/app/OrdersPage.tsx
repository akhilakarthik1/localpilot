import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronRight,
  Plus,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDebounce, useDocumentTitle } from '@/hooks'
import { activeOrders, outstandingTotal, salesTotal } from '@/lib/analytics'
import { formatDate, formatINR, getErrorMessage } from '@/lib/utils'
import type { Order, OrderStatus, PaymentStatus } from '@/types'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  OrderStatusBadge,
  PageHeader,
  Pagination,
  PaymentStatusBadge,
  SearchInput,
  Select,
  TableShell,
  TableSkeleton,
  tdClass,
  thClass,
} from '@/components/ui'

const PAGE_SIZE = 10

export default function OrdersPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('nav.orders'))
  const { business, isOwner } = useBusiness()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | OrderStatus>('all')
  const [payment, setPayment] = useState<'all' | PaymentStatus>('all')
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState<Order | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const debounced = useDebounce(search, 250)
  const { data, loading, error, reload } = useAsyncData(
    () => dataRepo.listOrders(business.id),
    [business.id],
  )

  const orders = data ?? []

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    return orders.filter((order) => {
      if (status !== 'all' && order.status !== status) return false
      if (payment !== 'all' && order.paymentStatus !== payment) return false
      if (!query) return true
      return [order.orderNumber, order.customerName, order.notes]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    })
  }, [orders, debounced, status, payment])

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      await dataRepo.deleteOrder(deleting.id, business.id)
      toast.success(t('orders.deleted'))
      setDeleting(null)
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleteLoading(false)
    }
  }

  const totalSales = salesTotal(activeOrders(orders))
  const due = outstandingTotal(orders)
  const openOrders = activeOrders(orders).filter((order) => order.status !== 'completed').length

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('orders.title')}
        description={t('orders.subtitle')}
        action={
          <Link to="/app/orders/new">
            <Button leftIcon={<Plus className="size-4" aria-hidden />}>{t('orders.new')}</Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <ShoppingBag className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('reports.sales')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{formatINR(totalSales, { compact: true })}</p>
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
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
            <ShoppingBag className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('status.pending')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{openOrders}</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={t('orders.searchPlaceholder')}
            className="max-w-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as 'all' | OrderStatus)
                setPage(1)
              }}
              className="w-auto min-w-[130px]"
              aria-label={t('orders.statusLabel')}
            >
              <option value="all">{t('common.all')} · {t('common.status')}</option>
              <option value="pending">{t('status.pending')}</option>
              <option value="confirmed">{t('status.confirmed')}</option>
              <option value="completed">{t('status.completed')}</option>
              <option value="cancelled">{t('status.cancelled')}</option>
            </Select>
            <Select
              value={payment}
              onChange={(event) => {
                setPayment(event.target.value as 'all' | PaymentStatus)
                setPage(1)
              }}
              className="w-auto min-w-[130px]"
              aria-label={t('common.payment')}
            >
              <option value="all">{t('common.all')} · {t('common.payments')}</option>
              <option value="unpaid">{t('status.unpaid')}</option>
              <option value="partial">{t('status.partial')}</option>
              <option value="paid">{t('status.paid')}</option>
            </Select>
            <p className="text-xs text-slate-400">{filtered.length} {t('common.orders').toLowerCase()}</p>
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="size-6" aria-hidden />}
            title={orders.length === 0 ? t('orders.emptyTitle') : t('orders.noMatchTitle')}
            description={orders.length === 0 ? t('orders.emptyDesc') : t('customers.noMatchDesc')}
            action={
              orders.length === 0 ? (
                <Link to="/app/orders/new">
                  <Button leftIcon={<Plus className="size-4" aria-hidden />}>{t('orders.new')}</Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.order')}</th>
                  <th className={thClass}>{t('common.customer')}</th>
                  <th className={thClass}>{t('common.date')}</th>
                  <th className={`${thClass} text-right`}>{t('common.total')}</th>
                  <th className={`${thClass} text-right`}>{t('common.balance')}</th>
                  <th className={thClass}>{t('common.status')}</th>
                  <th className={`${thClass} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((order) => {
                  const balance = Math.max(order.total - order.paidAmount, 0)
                  return (
                    <tr key={order.id} className="group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className={tdClass}>
                        <Link
                          to={`/app/orders/${order.id}`}
                          className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                        >
                          {order.orderNumber}
                        </Link>
                        <p className="text-[11px] text-slate-400">
                          {t('orders.itemsCount', { count: order.items.length })}
                        </p>
                      </td>
                      <td className={tdClass}>
                        <p className="max-w-[180px] truncate font-medium text-slate-800 dark:text-slate-200">
                          {order.customerName}
                        </p>
                      </td>
                      <td className={tdClass}>
                        <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(order.createdAt, i18n.language)}
                        </span>
                      </td>
                      <td className={`${tdClass} text-right font-semibold text-slate-900 dark:text-white`}>
                        {formatINR(order.total)}
                      </td>
                      <td className={`${tdClass} text-right`}>
                        {balance > 0 ? (
                          <span className="font-medium text-amber-600 dark:text-amber-400">{formatINR(balance)}</span>
                        ) : (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400">{t('orders.noOutstanding')}</span>
                        )}
                      </td>
                      <td className={tdClass}>
                        <div className="flex flex-wrap gap-1">
                          <OrderStatusBadge status={order.status} />
                          <PaymentStatusBadge status={order.paymentStatus} />
                        </div>
                      </td>
                      <td className={`${tdClass} text-right`}>
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/app/orders/${order.id}`}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                            aria-label={t('common.view')}
                          >
                            <ChevronRight className="size-4" aria-hidden />
                          </Link>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => setDeleting(order)}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                              aria-label={t('common.delete')}
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                            </button>
                          )}
                        </div>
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

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
        title={t('orders.deleteTitle')}
        description={t('orders.deleteDesc')}
        confirmLabel={t('common.delete')}
        loading={deleteLoading}
      />
    </div>
  )
}
