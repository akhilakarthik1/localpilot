import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Download,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { downloadInvoicePdf } from '@/lib/pdf'
import { formatDate, formatINR, formatQty, getErrorMessage, todayISO } from '@/lib/utils'
import { invoiceShareMessage, openWhatsApp } from '@/lib/whatsapp'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  InvoiceStatusBadge,
  PageSkeleton,
  TableShell,
  tdClass,
  thClass,
} from '@/components/ui'

export default function InvoiceDetailPage() {
  const { t, i18n } = useTranslation()
  const { invoiceId } = useParams<{ invoiceId: string }>()
  const { business } = useBusiness()
  const [busy, setBusy] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  useDocumentTitle(t('common.invoice'))

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [invoices, orders, customers] = await Promise.all([
      dataRepo.listInvoices(business.id),
      dataRepo.listOrders(business.id),
      dataRepo.listCustomers(business.id),
    ])
    const invoice = invoices.find((entry) => entry.id === invoiceId) ?? null
    return {
      invoice,
      order: invoice ? orders.find((entry) => entry.id === invoice.orderId) ?? null : null,
      customer: invoice
        ? customers.find((entry) => entry.id === invoice.customerId) ?? null
        : null,
    }
  }, [business.id, invoiceId])

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const invoice = data?.invoice
  const order = data?.order
  const customer = data?.customer

  if (!invoice) {
    return (
      <Card>
        <EmptyState
          icon={<FileText className="size-6" aria-hidden />}
          title={t('invoices.notFound')}
          description={t('errors.notFound')}
          action={
            <Link to="/app/invoices">
              <Button variant="outline" leftIcon={<ArrowLeft className="size-4" aria-hidden />}>
                {t('nav.invoices')}
              </Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const balance = Math.max(invoice.total - invoice.paidAmount, 0)
  const overdue =
    invoice.status !== 'paid' && invoice.status !== 'cancelled' && Boolean(invoice.dueDate) && invoice.dueDate! < todayISO()

  const download = () => {
    if (!order) {
      toast.error(t('invoices.downloadError'))
      return
    }
    try {
      downloadInvoicePdf({ invoice, order, business, customer })
    } catch {
      toast.error(t('invoices.downloadError'))
    }
  }

  const share = () => {
    if (!order) {
      toast.error(t('invoices.downloadError'))
      return
    }
    if (!customer?.phone) {
      toast.error(t('customers.phonePlaceholder'))
      return
    }
    openWhatsApp(customer.phone, invoiceShareMessage(invoice, order, business))
  }

  const updateStatus = async (status: 'sent' | 'cancelled') => {
    setBusy(true)
    try {
      await dataRepo.updateInvoiceStatus(invoice.id, business.id, status)
      toast.success(status === 'sent' ? t('toast.invoiceMarkedSent') : t('toast.invoiceCancelled'))
      setCancelOpen(false)
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const addressLine = [business.address, business.city, business.state, business.pincode]
    .filter(Boolean)
    .join(', ')

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/invoices"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          {t('nav.invoices')}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {invoice.status === 'draft' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void updateStatus('sent')}
              isLoading={busy}
              leftIcon={<Send className="size-3.5" aria-hidden />}
            >
              {t('invoices.markSent')}
            </Button>
          )}
          {invoice.status !== 'cancelled' && invoice.status !== 'paid' && (
            <Button
              variant="outline"
              size="sm"
              className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              onClick={() => setCancelOpen(true)}
              leftIcon={<Ban className="size-3.5" aria-hidden />}
            >
              {t('invoices.markCancelled')}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={share} leftIcon={<MessageCircle className="size-3.5" aria-hidden />}>
            {t('invoices.shareWhatsapp')}
          </Button>
          <Button size="sm" onClick={download} leftIcon={<Download className="size-3.5" aria-hidden />}>
            {t('invoices.downloadPdf')}
          </Button>
        </div>
      </div>

      {overdue && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <ShieldCheck className="size-4 shrink-0" aria-hidden />
          {t('invoices.overdueNote')}
        </div>
      )}

      <Card className="mx-auto w-full max-w-3xl overflow-hidden">
        <div className="p-6 text-white sm:p-8" style={{ backgroundColor: business.brandColor || '#4f46e5' }}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {business.logoUrl ? (
                <img
                  src={business.logoUrl}
                  alt={business.name}
                  className="size-12 rounded-xl bg-white/20 object-cover"
                />
              ) : (
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/20 text-lg font-bold backdrop-blur">
                  {business.name.charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold">{business.name}</p>
                <p className="truncate text-[11px] opacity-80">{business.category}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] opacity-70">Tax Invoice</p>
              <p className="font-mono text-sm font-bold">{invoice.invoiceNumber}</p>
              <div className="mt-1 flex justify-end">
                <Badge tone={invoice.status === 'paid' ? 'emerald' : invoice.status === 'cancelled' ? 'slate' : overdue ? 'rose' : 'sky'}>
                  {t(`status.${overdue ? 'overdue' : invoice.status}`)}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 border-b border-slate-100 p-6 sm:grid-cols-2 sm:p-8 dark:border-slate-800">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t('invoices.from')}</p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">{business.name}</p>
            <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {addressLine || business.city}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Phone className="size-3.5" aria-hidden /> {business.phone}
            </p>
            {business.email && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Mail className="size-3.5" aria-hidden /> {business.email}
              </p>
            )}
            {business.gstin && (
              <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {t('invoices.gstin')}: {business.gstin}
              </p>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t('invoices.billTo')}</p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">{invoice.customerName}</p>
            {customer?.phone && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{customer.phone}</p>}
            {customer?.address && <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{customer.address}</p>}
            {customer?.gstin && (
              <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">GSTIN: {customer.gstin}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs sm:justify-end">
              <p>
                <span className="text-slate-400">{t('invoices.issuedOn')}: </span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{formatDate(invoice.issueDate, i18n.language)}</span>
              </p>
              <p>
                <span className="text-slate-400">{t('invoices.dueOn')}: </span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{invoice.dueDate ? formatDate(invoice.dueDate, i18n.language) : '—'}</span>
              </p>
            </div>
            {order && (
              <p className="mt-2 text-[11px] text-slate-400">
                {t('invoices.invoiceFor', { number: order.orderNumber })}
              </p>
            )}
          </div>
        </div>

        {order && (
          <TableShell className="max-w-full">
            <thead>
              <tr>
                <th className={thClass}>#</th>
                <th className={thClass}>{t('common.description')}</th>
                <th className={`${thClass} text-right`}>{t('common.qty')}</th>
                <th className={`${thClass} text-right`}>{t('common.price')}</th>
                <th className={`${thClass} text-right`}>{t('common.total')}</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={item.id}>
                  <td className={`${tdClass} text-xs text-slate-400`}>{index + 1}</td>
                  <td className={tdClass}>
                    <span className="font-medium text-slate-900 dark:text-white">{item.name}</span>
                  </td>
                  <td className={`${tdClass} text-right`}>{formatQty(item.quantity)}</td>
                  <td className={`${tdClass} text-right`}>{formatINR(item.unitPrice)}</td>
                  <td className={`${tdClass} text-right font-medium text-slate-900 dark:text-white`}>
                    {formatINR(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}

        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:justify-between sm:p-8">
          <div className="max-w-xs space-y-3">
            {business.upiId && balance > 0 && (
              <div className="rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-950">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t('invoices.payViaUpi')}</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{business.upiId}</p>
              </div>
            )}
            {invoice.notes && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t('invoices.notes')}</p>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{invoice.notes}</p>
              </div>
            )}
            {balance <= 0 && (
              <p className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                <CheckCircle2 className="size-4" aria-hidden /> {t('invoices.thankYou')}
              </p>
            )}
          </div>
          <dl className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('common.subtotal')}</dt>
              <dd className="font-medium text-slate-900 dark:text-white">{formatINR(invoice.subtotal)}</dd>
            </div>
            {invoice.discount > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">{t('common.discount')}</dt>
                <dd className="text-rose-600 dark:text-rose-400">− {formatINR(invoice.discount)}</dd>
              </div>
            )}
            {invoice.taxAmount > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">
                  {t('common.tax')} ({invoice.taxRate}%)
                </dt>
                <dd className="font-medium text-slate-900 dark:text-white">{formatINR(invoice.taxAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3 border-t border-slate-100 pt-2 dark:border-slate-800">
              <dt className="font-semibold text-slate-900 dark:text-white">{t('common.total')}</dt>
              <dd className="font-display text-lg font-bold text-slate-900 dark:text-white">{formatINR(invoice.total)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t('invoices.amountPaid')}</dt>
              <dd className="font-medium text-emerald-600 dark:text-emerald-400">{formatINR(invoice.paidAmount)}</dd>
            </div>
            <div className="flex justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-950">
              <dt className="font-semibold text-slate-900 dark:text-white">{t('invoices.balanceDue')}</dt>
              <dd className={balance > 0 ? 'font-bold text-rose-600 dark:text-rose-400' : 'font-bold text-emerald-600 dark:text-emerald-400'}>
                {formatINR(balance)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3 text-[10px] text-slate-400 sm:px-8 dark:border-slate-800 dark:bg-slate-950/40">
          <span>{t('invoices.thankYou')}</span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="size-3" aria-hidden /> LocalPilot · INR
          </span>
        </div>
      </Card>

      <div className="flex justify-center">
        <InvoiceStatusBadge status={invoice.status} />
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => void updateStatus('cancelled')}
        title={t('invoices.cancelTitle')}
        description={t('invoices.cancelDesc')}
        confirmLabel={t('invoices.markCancelled')}
        loading={busy}
      />
    </div>
  )
}
