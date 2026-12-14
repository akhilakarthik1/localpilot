import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Download,
  IndianRupee,
  Lock,
  PiggyBank,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import {
  activeOrders,
  expenseBreakdown,
  monthlySeries,
  outstandingTotal,
  salesTotal,
  topCustomers,
  topProducts,
  totalReceived,
} from '@/lib/analytics'
import { downloadCSV, formatINR, monthKey, recentMonthBuckets, round2, sumBy } from '@/lib/utils'
import { ExpenseBreakdownChart, ProfitTrendChart, RevenueExpenseChart } from '@/components/charts'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  PageHeader,
  PageSkeleton,
  StatCard,
  TableShell,
  Tabs,
  tdClass,
  thClass,
} from '@/components/ui'

const periods = [
  { months: 3, labelKey: 'reports.last3' },
  { months: 6, labelKey: 'reports.last6' },
  { months: 12, labelKey: 'reports.last12' },
] as const

export default function ReportsPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('nav.reports'))
  const { business, plan, isOwner } = useBusiness()
  const [months, setMonths] = useState<3 | 6 | 12>(6)
  const locked = !plan?.expensesEnabled
  const allowed = isOwner && !locked

  const { data, loading, error, reload } = useAsyncData(async () => {
    if (!allowed) return { orders: [], expenses: [], customers: [] }
    const [orders, expenses, customers] = await Promise.all([
      dataRepo.listOrders(business.id),
      dataRepo.listExpenses(business.id),
      dataRepo.listCustomers(business.id),
    ])
    return { orders, expenses, customers }
  }, [business.id, allowed])

  const report = useMemo(() => {
    if (!data) return null
    const { orders, expenses, customers } = data
    const buckets = recentMonthBuckets(months, i18n.language)
    const startKey = buckets[0]?.key ?? ''
    const periodOrders = activeOrders(orders).filter(
      (order) => monthKey(order.createdAt) >= startKey,
    )
    const periodExpenses = expenses.filter((expense) => monthKey(expense.paidOn) >= startKey)
    const revenue = salesTotal(periodOrders)
    const expenseTotal = round2(sumBy(periodExpenses, (expense) => expense.amount))
    const profit = round2(revenue - expenseTotal)
    const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0
    const collected = totalReceived(periodOrders)
    const uncollected = outstandingTotal(periodOrders)
    const avgOrder = periodOrders.length > 0 ? revenue / periodOrders.length : 0
    const monthly = monthlySeries(orders, expenses, months, i18n.language)
    return {
      orders,
      expenses,
      customers,
      buckets,
      periodOrders,
      periodExpenses,
      revenue,
      expenseTotal,
      profit,
      margin,
      collected,
      uncollected,
      avgOrder,
      monthly,
      customersTop: topCustomers(periodOrders, customers, 5),
      productsTop: topProducts(periodOrders, 6),
      breakdown: expenseBreakdown(periodExpenses),
    }
  }, [data, months, i18n.language])

  if (!isOwner) {
    return (
      <Card>
        <EmptyState
          icon={<Lock className="size-6" aria-hidden />}
          title={t('errors.unauthorized')}
          description={t('reports.ownerOnly')}
          action={
            <Link to="/app">
              <Button variant="outline">{t('nav.dashboard')}</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  if (locked) {
    return (
      <Card>
        <EmptyState
          icon={<Lock className="size-6" aria-hidden />}
          title={t('reports.lockedTitle')}
          description={t('reports.lockedDesc')}
          action={
            <Link to="/app/settings?tab=subscription">
              <Button>{t('common.upgrade')}</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!report) return null

  const empty = report.revenue === 0 && report.expenseTotal === 0

  const exportCsv = () => {
    downloadCSV(
      `localpilot-report-${months}m.csv`,
      ['Month', 'Revenue (INR)', 'Expenses (INR)', 'Net profit (INR)', 'Orders'],
      report.monthly.map((point) => [point.label, point.revenue, point.expenses, point.profit, point.orders]),
    )
    toast.success(t('settings.exported'))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('reports.title')}
        description={t('reports.subtitle')}
        action={
          <>
            <Button variant="outline" onClick={exportCsv} leftIcon={<Download className="size-4" aria-hidden />}>
              {t('reports.exportCsv')}
            </Button>
            <Tabs
              value={String(months)}
              onChange={(key) => setMonths(Number(key) as 3 | 6 | 12)}
              items={periods.map((period) => ({ key: String(period.months), label: t(period.labelKey) }))}
            />
          </>
        }
      />

      {empty ? (
        <Card>
          <EmptyState
            icon={<TrendingUp className="size-6" aria-hidden />}
            title={t('reports.emptyTitle')}
            description={t('reports.emptyDesc')}
            action={
              <Link to="/app/orders/new">
                <Button>{t('dashboard.newOrder')}</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t('reports.revenue')}
              value={formatINR(report.revenue, { compact: report.revenue >= 100000 })}
              hint={`${report.periodOrders.length} ${t('common.orders').toLowerCase()}`}
              icon={<IndianRupee className="size-5" aria-hidden />}
            />
            <StatCard
              label={t('reports.expenses')}
              value={formatINR(report.expenseTotal, { compact: report.expenseTotal >= 100000 })}
              hint={`${report.periodExpenses.length} ${t('common.expenses').toLowerCase()}`}
              icon={<Receipt className="size-5" aria-hidden />}
              tone="rose"
            />
            <StatCard
              label={t('reports.profit')}
              value={formatINR(report.profit, { compact: Math.abs(report.profit) >= 100000 })}
              hint={`${t('reports.margin')}: ${report.margin}%`}
              icon={<PiggyBank className="size-5" aria-hidden />}
              tone={report.profit >= 0 ? 'emerald' : 'rose'}
            />
            <StatCard
              label={t('reports.avgOrder')}
              value={formatINR(report.avgOrder)}
              hint={t('reports.thisPeriod')}
              icon={<TrendingUp className="size-5" aria-hidden />}
              tone="violet"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader
                title={t('reports.revenueExpenses')}
                description={t('reports.thisPeriod')}
                action={
                  <div className="flex gap-3 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('reports.paidRevenue')}: <strong className="text-emerald-600 dark:text-emerald-400">{formatINR(report.collected, { compact: true })}</strong>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('reports.unpaidRevenue')}: <strong className="text-amber-600 dark:text-amber-400">{formatINR(report.uncollected, { compact: true })}</strong>
                    </span>
                  </div>
                }
              />
              <div className="px-3 py-4">
                <RevenueExpenseChart data={report.monthly} />
              </div>
            </Card>

            <Card>
              <CardHeader title={t('reports.expenseBreakdown')} description={t('reports.thisPeriod')} />
              <div className="px-2 py-4">
                {report.breakdown.length === 0 ? (
                  <EmptyState
                    icon={<Receipt className="size-6" aria-hidden />}
                    title={t('reports.noExpenses')}
                    className="py-10"
                  />
                ) : (
                  <ExpenseBreakdownChart data={report.breakdown} height={250} />
                )}
              </div>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title={t('reports.profitTrend')} description={t('reports.profit')} />
              <div className="px-3 py-4">
                <ProfitTrendChart data={report.monthly} />
              </div>
            </Card>

            <Card>
              <CardHeader title={t('reports.topCustomers')} />
              {report.customersTop.length === 0 ? (
                <EmptyState title={t('reports.noSales')} className="py-10" />
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.customersTop.map((customer, index) => (
                    <li key={customer.name} className="flex items-center gap-3 px-5 py-3">
                      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-slate-800 dark:text-slate-200">{customer.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {customer.orders} {t('common.orders').toLowerCase()}
                          {customer.outstanding > 0 ? (
                            <span className="text-amber-500"> · {t('customers.outstanding')}</span>
                          ) : null}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">{formatINR(customer.revenue, { compact: true })}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader title={t('reports.topProducts')} />
              {report.productsTop.length === 0 ? (
                <EmptyState title={t('reports.noSales')} className="py-10" />
              ) : (
                <TableShell>
                  <thead>
                    <tr>
                      <th className={thClass}>{t('common.product')}</th>
                      <th className={`${thClass} text-right`}>{t('common.qty')}</th>
                      <th className={`${thClass} text-right`}>{t('reports.revenue')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.productsTop.map((product) => (
                      <tr key={product.name}>
                        <td className={tdClass}>{product.name}</td>
                        <td className={`${tdClass} text-right`}>{product.quantity}</td>
                        <td className={`${tdClass} text-right font-semibold text-slate-900 dark:text-white`}>
                          {formatINR(product.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </TableShell>
              )}
            </Card>

            <Card>
              <CardHeader title={t('reports.period')} description={t('reports.thisPeriod')} />
              <TableShell>
                <thead>
                  <tr>
                    <th className={thClass}>{t('common.month')}</th>
                    <th className={`${thClass} text-right`}>{t('reports.revenue')}</th>
                    <th className={`${thClass} text-right`}>{t('reports.expenses')}</th>
                    <th className={`${thClass} text-right`}>{t('reports.profit')}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.monthly.map((point) => (
                    <tr key={point.key}>
                      <td className={tdClass}>
                        <span className="flex items-center gap-2">
                          {point.label}
                          <Badge tone="slate">{point.orders}</Badge>
                        </span>
                      </td>
                      <td className={`${tdClass} text-right`}>{formatINR(point.revenue)}</td>
                      <td className={`${tdClass} text-right text-rose-600 dark:text-rose-400`}>{formatINR(point.expenses)}</td>
                      <td className={`${tdClass} text-right font-semibold ${point.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {formatINR(point.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableShell>
            </Card>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <Wallet className="size-3.5" aria-hidden />
            {t('reports.unpaidRevenue')}: {formatINR(report.uncollected)} · {t('reports.revenue')}: {formatINR(report.revenue)}
          </p>
        </>
      )}
    </div>
  )
}
