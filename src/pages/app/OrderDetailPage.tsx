import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  FileText,
  IndianRupee,
  MessageCircle,
  Plus,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { formatDate, formatINR, formatQty, getErrorMessage, todayISO } from '@/lib/utils'
import { orderShareMessage, openWhatsApp } from '@/lib/whatsapp'
import type { Payment, OrderStatus } from '@/types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  InvoiceStatusBadge,
  Modal,
  OrderStatusBadge,
  PageHeader,
  PageSkeleton,
  PaymentStatusBadge,
  Select,
  TableShell,
  tdClass,
  thClass,
  Field,
  Input,
  Textarea,
} from '@/components/ui'
import { RecordPaymentModal } from './RecordPaymentModal'

const statuses: OrderStatus[] = ['pending', 'confirmed', 'completed', 'cancelled']

export default function OrderDetailPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { orderId } = useParams<{ orderId: string }>()
  const { business, isOwner, membership } = useBusiness()
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [invoiceOpen, setInvoiceOpen] = useState(false)
  const [invoiceDueDate, setInvoiceDueDate] = useState('')
  const [invoiceNotes, setInvoiceNotes] = useState('')
  const [invoiceBusy, setInvoiceBusy] = useState(false)
  const [invoiceError, setInvoiceError] = useState<string | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [voiding, setVoiding] = useState<Payment | null>(null)
  const [voidBusy, setVoidBusy] = useState(false)
  useDocumentTitle(t('orders.detailTitle', { number: '' }))

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [orders, payments, invoices, customers] = await Promise.all([
      dataRepo.listOrders(business.id),
      dataRepo.listPayments(business.id),
      dataRepo.listInvoices(business.id),
      dataRepo.listCustomers(business.id),
    ])
    return {
      order: orders.find((entry) => entry.id === orderId) ?? null,
      orders,
      payments: payments.filter((payment) => payment.orderId === orderId),
      invoice: invoices.find((invoice) => invoice.orderId === orderId) ?? null,
      customer: customers.find(
        (entry) => entry.id === orders.find((order) => order.id === orderId)?.customerId,
      ) ?? null,
    }
  }, [business.id, orderId])

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const order = data?.order
  if (!order) {
    return (
      <Card>
        <EmptyState
          icon={<ShoppingBag className="size-6" aria-hidden />}
          title={t('common.notFound')}
          description={t('errors.notFound')}
          action={
            <Link to="/app/orders">
              <Button variant="outline" leftIcon={<ArrowLeft className="size-4" aria-hidden />}>
                {t('nav.orders')}
              </Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const balance = Math.max(order.total - order.paidAmount, 0)
  const payments = data?.payments ?? []
  const invoice = data?.invoice ?? null

  const updateStatus = async (status: OrderStatus) => {
    if (status === order.status) return
    setStatusBusy(true)
    try {
      await dataRepo.updateOrderStatus(order.id, business.id, status)
      toast.success(t('toast.orderStatusUpdated'))
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setStatusBusy(false)
    }
  }

  const shareOnWhatsApp = () => {
    if (!data?.customer?.phone) {
      toast.error(t('customers.phonePlaceholder'))
      return
    }
    const opened = openWhatsApp(data.customer.phone, orderShareMessage(order, business))
    if (!opened) toast.error(t('customers.phonePlaceholder'))
  }

  const handleCreateInvoice = async () => {
    setInvoiceBusy(true)
    setInvoiceError(null)
    try {
      const created = await dataRepo.createInvoice(
        business.id,
        order.id,
        invoiceDueDate,
        invoiceNotes,
      )
      toast.success(t('orders.invoiceCreated', { number: created.invoiceNumber }))
      setInvoiceOpen(false)
      setInvoiceNotes('')
      setInvoiceDueDate('')
      await reload()
    } catch (err) {
      setInvoiceError(getErrorMessage(err))
    } finally {
      setInvoiceBusy(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await dataRepo.deleteOrder(order.id, business.id)
      toast.success(t('orders.deleted'))
      navigate('/app/orders', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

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

  return (
    <div className="space-y-6">
      <Link
        to="/app/orders"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        {t('nav.orders')}
      </Link>

      <PageHeader
        eyebrow={t('orders.createdOn', { date: formatDate(order.createdAt, i18n.language) })}
        title={order.orderNumber}
        description={`${order.customerName}${data?.customer?.phone ? ` · ${data.customer.phone}` : ''}`}
        action={
          <>
            <Button
              variant="outline"
              onClick={shareOnWhatsApp}
              leftIcon={<MessageCircle className="size-4" aria-hidden />}
            >
              {t('orders.whatsappShare')}
            </Button>
            {order.status !== 'cancelled' && balance > 0 && (
              <Button
                onClick={() => setPaymentOpen(true)}
                variant="outline"
                leftIcon={<Wallet className="size-4" aria-hidden />}
              >
                {t('orders.recordPayment')}
              </Button>
            )}
            {invoice ? (
              <Link to={`/app/invoices/${invoice.id}`}>
                <Button variant="outline" leftIcon={<FileText className="size-4" aria-hidden />}>
                  {t('orders.viewInvoice')}
                </Button>
              </Link>
            ) : (
              order.status !== 'cancelled' && (
                <Button
                  onClick={() => setInvoiceOpen(true)}
                  leftIcon={<FileText className="size-4" aria-hidden />}
                >
                  {t('orders.generateInvoice')}
                </Button>
              )
            )}
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={t('orders.itemsTitle')}
              description={t('orders.itemsCount', { count: order.items.length })}
              action={
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              }
            />
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.item')}</th>
                  <th className={`${thClass} text-right`}>{t('common.qty')}</th>
                  <th className={`${thClass} text-right`}>{t('common.price')}</th>
                  <th className={`${thClass} text-right`}>{t('common.total')}</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className={tdClass}>
                      <span className="font-medium text-slate-900 dark:text-white">{item.name}</span>
                    </td>
                    <td className={`${tdClass} text-right`}>{formatQty(item.quantity)}</td>
                    <td className={`${tdClass} text-right`}>{formatINR(item.unitPrice)}</td>
                    <td className={`${tdClass} text-right font-semibold text-slate-900 dark:text-white`}>
                      {formatINR(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
            {order.notes && (
              <p className="border-t border-slate-100 px-5 py-3.5 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-300">{t('common.notes')}:</span>{' '}
                {order.notes}
              </p>
            )}
          </Card>

          <Card>
            <CardHeader
              title={t('orders.paymentsTitle')}
              action={
                order.status !== 'cancelled' && balance > 0 ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPaymentOpen(true)}
                    leftIcon={<Plus className="size-4" aria-hidden />}
                  >
                    {t('orders.recordPayment')}
                  </Button>
                ) : undefined
              }
            />
            {payments.length === 0 ? (
              <EmptyState
                icon={<Wallet className="size-6" aria-hidden />}
                title={t('orders.noPayments')}
                description={t('payments.emptyDesc')}
                className="py-9"
                action={
                  order.status !== 'cancelled' && balance > 0 ? (
                    <Button size="sm" onClick={() => setPaymentOpen(true)}>
                      {t('orders.recordPayment')}
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                        <IndianRupee className="size-3.5 text-emerald-500" aria-hidden />
                        {formatINR(payment.amount)}
                        <Badge tone="slate">
                          {t(`method.${payment.method}`)}
                        </Badge>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatDate(payment.paidOn, i18n.language)}
                        {payment.reference ? ` · ${payment.reference}` : ''}
                        {payment.notes ? ` · ${payment.notes}` : ''}
                      </p>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => setVoiding(payment)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      >
                        <RotateCcw className="size-3" aria-hidden />
                        {t('payments.voidAction')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs dark:border-slate-800">
              <span className="text-slate-400">{t('orders.balanceDue')}</span>
              <span className={balance > 0 ? 'font-bold text-amber-600 dark:text-amber-400' : 'font-bold text-emerald-600 dark:text-emerald-400'}>
                {formatINR(balance)}
              </span>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title={t('orders.orderInfo')} />
            <dl className="space-y-3 p-5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">{t('common.subtotal')}</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{formatINR(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400">{t('common.discount')}</dt>
                  <dd className="text-rose-600 dark:text-rose-400">− {formatINR(order.discount)}</dd>
                </div>
              )}
              {order.taxRate > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400">
                    {t('common.tax')} ({order.taxRate}%)
                  </dt>
                  <dd className="font-medium text-slate-900 dark:text-white">{formatINR(order.taxAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <dt className="font-semibold text-slate-900 dark:text-white">{t('orders.orderTotal')}</dt>
                <dd className="font-display text-lg font-bold text-brand-600 dark:text-brand-400">
                  {formatINR(order.total)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">{t('orders.amountPaid')}</dt>
                <dd className="font-medium text-emerald-600 dark:text-emerald-400">{formatINR(order.paidAmount)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">{t('orders.balanceDue')}</dt>
                <dd className={balance > 0 ? 'font-semibold text-amber-600 dark:text-amber-400' : 'font-semibold text-emerald-600 dark:text-emerald-400'}>
                  {formatINR(balance)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title={t('orders.updateStatus')} description={t('orders.statusHint')} />
            <div className="p-5">
              <Select
                value={order.status}
                onChange={(event) => void updateStatus(event.target.value as OrderStatus)}
                disabled={statusBusy}
                aria-label={t('orders.statusLabel')}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {t(`status.${status}`)}
                  </option>
                ))}
              </Select>
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t('common.invoice')}
              action={invoice ? <InvoiceStatusBadge status={invoice.status} /> : <ReceiptText className="size-4 text-slate-400" aria-hidden />}
            />
            <div className="p-5">
              {invoice ? (
                <div className="space-y-3 text-sm">
                  <p className="font-semibold text-slate-900 dark:text-white">{invoice.invoiceNumber}</p>
                  <p className="flex items-center justify-between text-xs text-slate-400">
                    <span>{t('common.issueDate')}</span>
                    <span>{formatDate(invoice.issueDate, i18n.language)}</span>
                  </p>
                  {invoice.dueDate && (
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <CalendarDays className="size-3.5" aria-hidden />
                      {t('invoices.dueIn', { date: formatDate(invoice.dueDate, i18n.language) })}
                    </p>
                  )}
                  <Link to={`/app/invoices/${invoice.id}`} className="block">
                    <Button variant="outline" size="sm" fullWidth leftIcon={<FileText className="size-3.5" aria-hidden />}>
                      {t('orders.viewInvoice')}
                    </Button>
                  </Link>
                </div>
              ) : (
                <>
                  <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                    {t('invoices.createSubtitle')}
                  </p>
                  <Button
                    size="sm"
                    className="mt-3"
                    fullWidth
                    disabled={order.status === 'cancelled'}
                    onClick={() => setInvoiceOpen(true)}
                    leftIcon={<FileText className="size-3.5" aria-hidden />}
                  >
                    {t('orders.generateInvoice')}
                  </Button>
                </>
              )}
            </div>
          </Card>

          {isOwner && (
            <Card className="p-5">
              <Button
                variant="outline"
                size="sm"
                fullWidth
                className="border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
                onClick={() => setDeleteOpen(true)}
                leftIcon={<Trash2 className="size-3.5" aria-hidden />}
              >
                {t('orders.delete')}
              </Button>
            </Card>
          )}
        </div>
      </div>

      <RecordPaymentModal
        businessId={business.id}
        orders={data?.orders ?? []}
        preselectedOrderId={order.id}
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        onSaved={reload}
      />

      <Modal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        title={t('invoices.createTitle')}
        description={t('invoices.createSubtitle')}
        busy={invoiceBusy}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setInvoiceOpen(false)} disabled={invoiceBusy}>
              {t('common.cancel')}
            </Button>
            <Button size="sm" onClick={() => void handleCreateInvoice()} isLoading={invoiceBusy}>
              {t('invoices.create')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3.5 text-sm dark:bg-slate-950">
            <p className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">{order.orderNumber}</span>
              <span className="font-semibold text-slate-900 dark:text-white">{formatINR(order.total)}</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400">{order.customerName}</p>
          </div>
          <Field label={t('invoices.dueDate')} htmlFor="invoice-due" hint={t('common.optional')}>
            <Input
              id="invoice-due"
              type="date"
              min={todayISO()}
              value={invoiceDueDate}
              onChange={(event) => setInvoiceDueDate(event.target.value)}
            />
          </Field>
          <Field label={t('invoices.notes')} htmlFor="invoice-notes">
            <Textarea
              id="invoice-notes"
              rows={2}
              value={invoiceNotes}
              onChange={(event) => setInvoiceNotes(event.target.value)}
            />
          </Field>
          {invoiceError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
              {invoiceError}
            </p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
        title={t('orders.deleteTitle')}
        description={t('orders.deleteDesc')}
        confirmLabel={t('common.delete')}
        loading={deleting}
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

      {membership?.role === 'staff' && (
        <p className="text-center text-[11px] text-slate-400">{t('payments.staffNote')}</p>
      )}
    </div>
  )
}
