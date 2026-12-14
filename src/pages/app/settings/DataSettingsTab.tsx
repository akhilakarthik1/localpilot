import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  HardDriveDownload,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { dataRepo, isDemoMode } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { downloadCSV, downloadJSON, getErrorMessage } from '@/lib/utils'
import type { Business, Plan } from '@/types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  ErrorState,
  Skeleton,
} from '@/components/ui'

export function DataSettingsTab({ business, plan }: { business: Business; plan: Plan | null }) {
  const { t } = useTranslation()
  useDocumentTitle(t('settings.dataTitle'))
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const [busy, setBusy] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetBusy, setResetBusy] = useState(false)

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [customers, products, orders, payments, invoices, expenses] = await Promise.all([
      dataRepo.listCustomers(business.id),
      dataRepo.listProducts(business.id),
      dataRepo.listOrders(business.id),
      dataRepo.listPayments(business.id),
      dataRepo.listInvoices(business.id),
      plan?.expensesEnabled ? dataRepo.listExpenses(business.id) : Promise.resolve([]),
    ])
    return { customers, products, orders, payments, invoices, expenses }
  }, [business.id, plan?.expensesEnabled])

  const guard = async (key: string, action: () => Promise<void> | void) => {
    setBusy(key)
    try {
      await action()
      toast.success(t('settings.exported'))
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const exportJson = () =>
    guard('json', async () => {
      const payload = await dataRepo.exportBusinessData(business.id)
      downloadJSON(`localpilot-${business.slug}-export.json`, payload)
    })

  const exportCustomers = () =>
    guard('customers', () => {
      downloadCSV(
        'localpilot-customers.csv',
        ['Name', 'Phone', 'Email', 'Address', 'GSTIN', 'Notes', 'Created'],
        (data?.customers ?? []).map((customer) => [
          customer.name,
          customer.phone,
          customer.email,
          customer.address,
          customer.gstin,
          customer.notes,
          customer.createdAt,
        ]),
      )
    })

  const exportOrders = () =>
    guard('orders', () => {
      downloadCSV(
        'localpilot-orders.csv',
        ['Order', 'Customer', 'Status', 'Payment status', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid', 'Created'],
        (data?.orders ?? []).map((order) => [
          order.orderNumber,
          order.customerName,
          order.status,
          order.paymentStatus,
          order.subtotal,
          order.discount,
          order.taxAmount,
          order.total,
          order.paidAmount,
          order.createdAt,
        ]),
      )
    })

  const exportInvoices = () =>
    guard('invoices', () => {
      downloadCSV(
        'localpilot-invoices.csv',
        ['Invoice', 'Order', 'Customer', 'Status', 'Total', 'Issued'],
        (data?.invoices ?? []).map((invoice) => [
          invoice.invoiceNumber,
          invoice.orderId,
          invoice.customerName,
          invoice.status,
          invoice.total,
          invoice.issueDate,
        ]),
      )
    })

  const exportPayments = () =>
    guard('payments', () => {
      downloadCSV(
        'localpilot-payments.csv',
        ['Date', 'Amount', 'Method', 'Reference', 'Notes'],
        (data?.payments ?? []).map((payment) => [
          payment.paidOn,
          payment.amount,
          payment.method,
          payment.reference,
          payment.notes,
        ]),
      )
    })

  const exportExpenses = () =>
    guard('expenses', () => {
      downloadCSV(
        'localpilot-expenses.csv',
        ['Date', 'Category', 'Description', 'Vendor', 'Method', 'Amount'],
        (data?.expenses ?? []).map((expense) => [
          expense.paidOn,
          expense.category,
          expense.description,
          expense.vendor,
          expense.method,
          expense.amount,
        ]),
      )
    })

  const resetDemo = async () => {
    if (!dataRepo.resetDemoData) return
    setResetBusy(true)
    try {
      await dataRepo.resetDemoData()
      toast.success(t('settings.resetDemoDone'))
      try {
        await signOut()
      } catch {
        // the demo session was cleared with the store
      }
      navigate('/login', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setResetBusy(false)
    }
  }

  if (error) return <ErrorState message={error} onRetry={reload} />

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={t('settings.dataTitle')}
          description={t('settings.dataDesc')}
          action={<Database className="size-4 text-slate-400" aria-hidden />}
        />
        <div className="p-5">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: t('common.customers'), value: data?.customers.length ?? 0 },
                { label: t('common.products'), value: data?.products.length ?? 0 },
                { label: t('common.orders'), value: data?.orders.length ?? 0 },
                { label: t('common.payments'), value: data?.payments.length ?? 0 },
                { label: t('common.invoices'), value: data?.invoices.length ?? 0 },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400">{stat.label}</p>
                  <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t('settings.exportJson')}
          description={t('settings.exportJsonDesc')}
          action={<FileJson className="size-4 text-slate-400" aria-hidden />}
        />
        <div className="p-5">
          <Button
            onClick={() => void exportJson()}
            isLoading={busy === 'json'}
            leftIcon={<HardDriveDownload className="size-4" aria-hidden />}
          >
            {t('settings.exportJson')}
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t('common.export')}
          description={t('settings.dataDesc')}
          action={<FileSpreadsheet className="size-4 text-slate-400" aria-hidden />}
        />
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          {[
            { key: 'customers', label: t('settings.exportCustomers'), action: exportCustomers },
            { key: 'orders', label: t('settings.exportOrders'), action: exportOrders },
            { key: 'payments', label: t('settings.exportPayments'), action: exportPayments },
            { key: 'invoices', label: t('settings.exportInvoices'), action: exportInvoices },
            { key: 'expenses', label: t('settings.exportExpenses'), action: exportExpenses },
          ].map((entry) => {
            const disabled =
              loading ||
              (entry.key === 'expenses' && !plan?.expensesEnabled) ||
              (entry.key === 'customers' && (data?.customers.length ?? 0) === 0) ||
              (entry.key === 'orders' && (data?.orders.length ?? 0) === 0) ||
              (entry.key === 'payments' && (data?.payments.length ?? 0) === 0) ||
              (entry.key === 'invoices' && (data?.invoices.length ?? 0) === 0) ||
              (entry.key === 'expenses' && (data?.expenses.length ?? 0) === 0)
            return (
              <div
                key={entry.key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
              >
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {entry.label}
                  {entry.key === 'expenses' && !plan?.expensesEnabled && (
                    <span className="ml-2 text-[10px] text-amber-600 dark:text-amber-400">
                      {t('common.upgrade')}
                    </span>
                  )}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void entry.action()}
                  disabled={disabled}
                  isLoading={busy === entry.key}
                  leftIcon={<Download className="size-3.5" aria-hidden />}
                >
                  {t('common.download')}
                </Button>
              </div>
            )
          })}
        </div>
      </Card>

      <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[11px] leading-5 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t('landing.faq4A')}
      </div>

      {isDemoMode && (
        <Card className="border-amber-200 dark:border-amber-500/30">
          <CardHeader
            title={t('settings.dangerZone')}
            description={t('settings.resetDemoDesc')}
            action={<TriangleAlert className="size-4 text-amber-500" aria-hidden />}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                {t('settings.resetDemo')} <Badge tone="amber">{t('common.demoMode')}</Badge>
              </p>
              <p className="mt-1 max-w-lg text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                {t('settings.resetDemoConfirm')}
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setResetOpen(true)}
              leftIcon={<RotateCcw className="size-3.5" aria-hidden />}
            >
              {t('settings.resetDemo')}
            </Button>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => void resetDemo()}
        title={t('settings.resetDemoTitle')}
        description={t('settings.resetDemoConfirm')}
        confirmLabel={t('settings.resetDemo')}
        loading={resetBusy}
      />
    </div>
  )
}
