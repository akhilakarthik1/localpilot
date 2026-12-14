import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronRight,
  Download,
  FileText,
  Plus,
  Receipt,
  TriangleAlert,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDebounce, useDocumentTitle } from '@/hooks'
import { downloadInvoicePdf } from '@/lib/pdf'
import { formatDate, formatINR, getErrorMessage, todayISO } from '@/lib/utils'
import type { Invoice, InvoiceStatus } from '@/types'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  InvoiceStatusBadge,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  TableShell,
  TableSkeleton,
  Textarea,
  tdClass,
  thClass,
} from '@/components/ui'

const PAGE_SIZE = 10

function effectiveStatus(invoice: Invoice): InvoiceStatus {
  if (
    invoice.status !== 'paid' &&
    invoice.status !== 'cancelled' &&
    invoice.dueDate &&
    invoice.dueDate < todayISO()
  ) {
    return 'overdue'
  }
  return invoice.status
}

export default function InvoicesPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('nav.invoices'))
  const { business } = useBusiness()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | InvoiceStatus>('all')
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)
  const [createBusy, setCreateBusy] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [orderId, setOrderId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')

  const debounced = useDebounce(search, 250)
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [invoices, orders, customers] = await Promise.all([
      dataRepo.listInvoices(business.id),
      dataRepo.listOrders(business.id),
      dataRepo.listCustomers(business.id),
    ])
    return { invoices, orders, customers }
  }, [business.id])

  const invoices = data?.invoices ?? []
  const orders = data?.orders ?? []
  const customers = data?.customers ?? []

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    return invoices.filter((invoice) => {
      if (status !== 'all' && effectiveStatus(invoice) !== status) return false
      if (!query) return true
      return [invoice.invoiceNumber, invoice.customerName, invoice.notes]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    })
  }, [invoices, debounced, status])

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const totalInvoiced = invoices
    .filter((invoice) => invoice.status !== 'cancelled')
    .reduce((sum, invoice) => sum + invoice.total, 0)
  const totalCollected = invoices
    .filter((invoice) => invoice.status !== 'cancelled')
    .reduce((sum, invoice) => sum + invoice.paidAmount, 0)
  const overdueCount = invoices.filter((invoice) => effectiveStatus(invoice) === 'overdue').length

  const eligibleOrders = orders.filter(
    (order) =>
      order.status !== 'cancelled' &&
      !invoices.some((invoice) => invoice.orderId === order.id),
  )

  const openCreate = () => {
    setCreateError(null)
    setOrderId(eligibleOrders[0]?.id ?? '')
    setDueDate('')
    setNotes('')
    setCreateOpen(true)
  }

  const handleDownload = (invoice: Invoice) => {
    const order = orders.find((entry) => entry.id === invoice.orderId)
    if (!order) {
      toast.error(t('invoices.downloadError'))
      return
    }
    const customer = customers.find((entry) => entry.id === invoice.customerId) ?? null
    try {
      downloadInvoicePdf({ invoice, order, business, customer })
    } catch {
      toast.error(t('invoices.downloadError'))
    }
  }

  const handleCreate = async () => {
    if (!orderId) return
    setCreateBusy(true)
    setCreateError(null)
    try {
      const invoice = await dataRepo.createInvoice(business.id, orderId, dueDate, notes)
      toast.success(t('invoices.created'))
      setCreateOpen(false)
      await reload()
      setPage(1)
      setSearch(invoice.invoiceNumber)
    } catch (err) {
      setCreateError(getErrorMessage(err))
    } finally {
      setCreateBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('invoices.title')}
        description={t('invoices.subtitle')}
        action={
          <Button onClick={openCreate} disabled={eligibleOrders.length === 0} leftIcon={<Plus className="size-4" aria-hidden />}>
            {t('invoices.create')}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <Receipt className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('invoices.title')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{formatINR(totalInvoiced, { compact: true })}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Wallet className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('invoices.amountPaid')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{formatINR(totalCollected, { compact: true })}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            <TriangleAlert className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('status.overdue')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{overdueCount}</p>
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
            placeholder={t('invoices.searchPlaceholder')}
            className="max-w-sm"
          />
          <div className="flex items-center gap-2">
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as 'all' | InvoiceStatus)
                setPage(1)
              }}
              className="w-auto min-w-[140px]"
              aria-label={t('invoices.allStatuses')}
            >
              <option value="all">{t('invoices.allStatuses')}</option>
              <option value="sent">{t('status.sent')}</option>
              <option value="paid">{t('status.paid')}</option>
              <option value="overdue">{t('status.overdue')}</option>
              <option value="cancelled">{t('status.cancelled')}</option>
            </Select>
            <p className="text-xs text-slate-400">{filtered.length} {t('common.invoices').toLowerCase()}</p>
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileText className="size-6" aria-hidden />}
            title={invoices.length === 0 ? t('invoices.emptyTitle') : t('invoices.noMatchTitle')}
            description={invoices.length === 0 ? t('invoices.emptyDesc') : t('customers.noMatchDesc')}
            action={
              invoices.length === 0 && eligibleOrders.length > 0 ? (
                <Button onClick={openCreate} leftIcon={<Plus className="size-4" aria-hidden />}>
                  {t('invoices.create')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.invoice')}</th>
                  <th className={thClass}>{t('common.customer')}</th>
                  <th className={thClass}>{t('common.issueDate')}</th>
                  <th className={`${thClass} text-right`}>{t('common.total')}</th>
                  <th className={`${thClass} text-right`}>{t('invoices.balanceDue')}</th>
                  <th className={thClass}>{t('common.status')}</th>
                  <th className={`${thClass} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((invoice) => {
                  const balance = Math.max(invoice.total - invoice.paidAmount, 0)
                  const order = orders.find((entry) => entry.id === invoice.orderId)
                  return (
                    <tr key={invoice.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className={tdClass}>
                        <Link
                          to={`/app/invoices/${invoice.id}`}
                          className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                        >
                          {invoice.invoiceNumber}
                        </Link>
                        <p className="text-[11px] text-slate-400">{order?.orderNumber ?? '—'}</p>
                      </td>
                      <td className={tdClass}>
                        <span className="block max-w-[180px] truncate font-medium text-slate-800 dark:text-slate-200">
                          {invoice.customerName}
                        </span>
                      </td>
                      <td className={tdClass}>
                        <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(invoice.issueDate, i18n.language)}
                        </span>
                      </td>
                      <td className={`${tdClass} text-right font-semibold text-slate-900 dark:text-white`}>
                        {formatINR(invoice.total)}
                      </td>
                      <td className={`${tdClass} text-right`}>
                        {balance > 0 ? (
                          <span className="font-medium text-amber-600 dark:text-amber-400">{formatINR(balance)}</span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400">{formatINR(0)}</span>
                        )}
                      </td>
                      <td className={tdClass}>
                        <InvoiceStatusBadge status={effectiveStatus(invoice)} />
                      </td>
                      <td className={`${tdClass} text-right`}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleDownload(invoice)}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                            aria-label={t('invoices.downloadPdf')}
                          >
                            <Download className="size-3.5" aria-hidden />
                          </button>
                          <Link
                            to={`/app/invoices/${invoice.id}`}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                            aria-label={t('common.view')}
                          >
                            <ChevronRight className="size-4" aria-hidden />
                          </Link>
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

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t('invoices.createTitle')}
        description={t('invoices.createSubtitle')}
        busy={createBusy}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)} disabled={createBusy}>
              {t('common.cancel')}
            </Button>
            <Button size="sm" onClick={() => void handleCreate()} isLoading={createBusy} disabled={!orderId}>
              {t('invoices.create')}
            </Button>
          </>
        }
      >
        {eligibleOrders.length === 0 ? (
          <EmptyState
            icon={<FileText className="size-6" aria-hidden />}
            title={t('invoices.noOrdersTitle')}
            description={t('invoices.noOrdersDesc')}
            className="py-8"
          />
        ) : (
          <div className="space-y-4">
            <Field label={t('invoices.selectOrder')} htmlFor="invoice-order" required>
              <Select id="invoice-order" value={orderId} onChange={(event) => setOrderId(event.target.value)}>
                {eligibleOrders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.orderNumber} · {order.customerName} · {formatINR(order.total)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('invoices.dueDate')} htmlFor="invoice-due-list" hint={t('common.optional')}>
              <Input
                id="invoice-due-list"
                type="date"
                min={todayISO()}
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </Field>
            <Field label={t('invoices.notes')} htmlFor="invoice-notes-list">
              <Textarea
                id="invoice-notes-list"
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </Field>
            {createError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
                {createError}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
