import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  IndianRupee,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  ShoppingBag,
  StickyNote,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { customerStats } from '@/lib/analytics'
import { formatDate, formatINR, getErrorMessage } from '@/lib/utils'
import { openWhatsApp } from '@/lib/whatsapp'
import type { Customer } from '@/types'
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  OrderStatusBadge,
  PageHeader,
  PageSkeleton,
  PaymentStatusBadge,
  TableShell,
  tdClass,
  thClass,
} from '@/components/ui'
import { CustomerFormModal } from './CustomerFormModal'

export default function CustomerDetailPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { customerId } = useParams<{ customerId: string }>()
  const { business, isOwner } = useBusiness()
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  useDocumentTitle(t('customers.detailTitle'))

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [customers, orders] = await Promise.all([
      dataRepo.listCustomers(business.id),
      dataRepo.listOrders(business.id),
    ])
    return {
      customer: customers.find((entry) => entry.id === customerId) ?? null,
      orders,
    }
  }, [business.id, customerId])

  const stats = useMemo(
    () => (customerId ? customerStats(data?.orders ?? [], customerId) : null),
    [data?.orders, customerId],
  )

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const customer = data?.customer
  if (!customer) {
    return (
      <Card>
        <EmptyState
          title={t('common.notFound')}
          description={t('errors.notFound')}
          icon={<ShoppingBag className="size-6" aria-hidden />}
          action={
            <Link to="/app/customers">
              <Button variant="outline" leftIcon={<ArrowLeft className="size-4" aria-hidden />}>
                {t('nav.customers')}
              </Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const orders = (data?.orders ?? [])
    .filter((order) => order.customerId === customer.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await dataRepo.deleteCustomer(customer.id, business.id)
      toast.success(t('customers.deleted'))
      navigate('/app/customers', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  const sendWhatsApp = () => {
    if (!openWhatsApp(customer.phone, `Namaste ${customer.name}! This is ${business.name}.`)) {
      toast.error(t('errors.notFound'))
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to="/app/customers"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        {t('nav.customers')}
      </Link>

      <PageHeader
        eyebrow={t('customers.customerSince', { date: formatDate(customer.createdAt, i18n.language) })}
        title={customer.name}
        description={customer.phone || customer.email || t('common.customer')}
        action={
          <>
            <Button
              variant="outline"
              onClick={() => setFormOpen(true)}
              leftIcon={<Pencil className="size-4" aria-hidden />}
            >
              {t('common.edit')}
            </Button>
            {customer.phone && (
              <Button
                variant="outline"
                onClick={sendWhatsApp}
                leftIcon={<MessageCircle className="size-4" aria-hidden />}
              >
                {t('common.whatsapp')}
              </Button>
            )}
            <Link to={`/app/orders/new?customer=${customer.id}`}>
              <Button leftIcon={<Plus className="size-4" aria-hidden />}>{t('customers.newOrder')}</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('customers.totalSpent')}</p>
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <IndianRupee className="size-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {formatINR(stats?.totalSpent ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-400">{t('dashboard.ordersCount', { count: stats?.orderCount ?? 0 })}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('customers.outstanding')}</p>
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
              <Wallet className="size-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {formatINR(stats?.outstanding ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-400">{t('common.balance')}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('common.orders')}</p>
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
              <ReceiptText className="size-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">{stats?.orderCount ?? 0}</p>
          <p className="mt-1 text-xs text-slate-400">{t('common.all')}</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={t('customers.orderHistory')}
            description={t('common.orders')}
            action={
              <Link to={`/app/orders/new?customer=${customer.id}`} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                {t('customers.newOrder')}
              </Link>
            }
          />
          {orders.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="size-6" aria-hidden />}
              title={t('customers.noOrders')}
              description={t('dashboard.noOrdersDesc')}
              action={
                <Link to={`/app/orders/new?customer=${customer.id}`}>
                  <Button size="sm" leftIcon={<Plus className="size-4" aria-hidden />}>
                    {t('customers.newOrder')}
                  </Button>
                </Link>
              }
            />
          ) : (
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.order')}</th>
                  <th className={thClass}>{t('common.date')}</th>
                  <th className={`${thClass} text-right`}>{t('common.total')}</th>
                  <th className={`${thClass} text-right`}>{t('common.paid')}</th>
                  <th className={thClass}>{t('common.status')}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className={tdClass}>
                      <Link to={`/app/orders/${order.id}`} className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400">
                        {order.orderNumber}
                      </Link>
                      <p className="text-[11px] text-slate-400">{t('orders.itemsCount', { count: order.items.length })}</p>
                    </td>
                    <td className={tdClass}>
                      <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(order.createdAt, i18n.language)}
                      </span>
                    </td>
                    <td className={`${tdClass} text-right font-semibold text-slate-900 dark:text-white`}>
                      {formatINR(order.total)}
                    </td>
                    <td className={`${tdClass} text-right text-xs`}>{formatINR(order.paidAmount)}</td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-1">
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title={t('customers.detailTitle')} />
            <div className="space-y-3 p-5 text-sm">
              <p className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-[11px] text-slate-400">{t('common.phone')}</span>
                  <span className="break-all font-medium text-slate-800 dark:text-slate-200">{customer.phone || '—'}</span>
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-[11px] text-slate-400">{t('common.email')}</span>
                  <span className="break-all font-medium text-slate-800 dark:text-slate-200">{customer.email || '—'}</span>
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-[11px] text-slate-400">{t('common.address')}</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{customer.address || '—'}</span>
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-[11px] text-slate-400">{t('common.gstin')}</span>
                  <span className="font-mono text-xs font-medium uppercase text-slate-800 dark:text-slate-200">
                    {customer.gstin || '—'}
                  </span>
                </span>
              </p>
              {customer.notes && (
                <div className="flex items-start gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <StickyNote className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                  <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{customer.notes}</p>
                </div>
              )}
            </div>
          </Card>

          {isOwner && (
            <Card className="p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                <Trash2 className="size-3.5" aria-hidden />
                {t('common.delete')}
              </p>
              <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                {t('customers.deleteDesc', { name: customer.name })}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
                onClick={() => setDeleteOpen(true)}
                leftIcon={<Trash2 className="size-3.5" aria-hidden />}
              >
                {t('common.delete')}
              </Button>
            </Card>
          )}
        </div>
      </div>

      <CustomerFormModal
        businessId={business.id}
        customer={customer as Customer}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void reload()}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
        title={t('customers.deleteTitle')}
        description={t('customers.deleteDesc', { name: customer.name })}
        confirmLabel={t('common.delete')}
        loading={deleting}
      />
    </div>
  )
}
