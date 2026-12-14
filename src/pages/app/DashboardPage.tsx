import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  IndianRupee,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import {
  activeOrders,
  deltaPercent,
  lowStockProducts,
  monthlySeries,
  ordersInMonth,
  outstandingTotal,
  salesTotal,
  topProducts,
} from '@/lib/analytics'
import { formatDate, formatINR, formatQty } from '@/lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  OrderStatusBadge,
  PageHeader,
  PageSkeleton,
  PaymentStatusBadge,
  StatCard,
  TableShell,
  tdClass,
  thClass,
} from '@/components/ui'
import { PaymentMixChart, RevenueExpenseChart } from '@/components/charts'

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('nav.dashboard'))
  const { profile, business, plan, isOwner } = useBusiness()

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [orders, customers, products, expenses] = await Promise.all([
      dataRepo.listOrders(business.id),
      dataRepo.listCustomers(business.id),
      dataRepo.listProducts(business.id),
      isOwner && plan?.expensesEnabled ? dataRepo.listExpenses(business.id) : Promise.resolve([]),
    ])
    return { orders, customers, products, expenses }
  }, [business.id])

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data) return null

  const { orders, customers, products, expenses } = data
  const now = new Date()
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const previousDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const previousKey = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`

  const currentOrders = ordersInMonth(orders, currentKey)
  const previousOrders = ordersInMonth(orders, previousKey)
  const revenue = salesTotal(currentOrders)
  const previousRevenue = salesTotal(previousOrders)
  const outstanding = outstandingTotal(orders)
  const monthly = monthlySeries(orders, expenses, 6, i18n.language)
  const recentOrders = activeOrders(orders).slice(0, 6)
  const lowStock = lowStockProducts(products)
  const top = topProducts(orders, 5)
  const paymentMix = ['paid', 'partial', 'unpaid']
    .map((status, index) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: currentOrders
        .filter((order) => order.paymentStatus === status)
        .reduce((sum, order) => sum + order.total, 0),
      color: ['#10b981', '#f59e0b', '#f43f5e'][index],
    }))
    .filter((entry) => entry.value > 0)

  const firstName = profile?.fullName?.split(' ')[0] ?? ''
  const hasFinancials = monthly.some((point) => point.revenue > 0 || point.expenses > 0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={business.name}
        title={t('dashboard.welcome', { name: firstName })}
        description={isOwner ? t('dashboard.subtitle') : t('dashboard.staffWelcome', { business: business.name })}
        action={
          <>
            <Link to="/app/customers">
              <Button variant="outline" leftIcon={<Users className="size-4" aria-hidden />}>
                {t('dashboard.addCustomer')}
              </Button>
            </Link>
            <Link to="/app/orders/new">
              <Button leftIcon={<Plus className="size-4" aria-hidden />}>{t('dashboard.newOrder')}</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isOwner ? (
          <StatCard
            label={t('dashboard.revenueMonth')}
            value={formatINR(revenue, { compact: revenue >= 100000 })}
            delta={deltaPercent(revenue, previousRevenue)}
            hint={t('dashboard.vsLastMonth')}
            icon={<IndianRupee className="size-5" aria-hidden />}
          />
        ) : (
          <StatCard
            label={t('dashboard.ordersMonth')}
            value={currentOrders.length}
            delta={deltaPercent(currentOrders.length, previousOrders.length)}
            hint={t('dashboard.vsLastMonth')}
            icon={<ShoppingBag className="size-5" aria-hidden />}
          />
        )}
        <StatCard
          label={t('dashboard.outstandingTotal')}
          value={formatINR(outstanding, { compact: outstanding >= 100000 })}
          hint={`${activeOrders(orders).filter((order) => order.paymentStatus !== 'paid').length} ${t('common.orders')}`}
          icon={<Wallet className="size-5" aria-hidden />}
          tone="amber"
        />
        <StatCard
          label={t('dashboard.ordersMonth')}
          value={currentOrders.length}
          delta={deltaPercent(currentOrders.length, previousOrders.length)}
          hint={t('dashboard.vsLastMonth')}
          icon={<ShoppingBag className="size-5" aria-hidden />}
          tone="violet"
        />
        <StatCard
          label={t('dashboard.totalCustomers')}
          value={customers.length}
          hint={`${products.length} ${t('common.products').toLowerCase()}`}
          icon={<Users className="size-5" aria-hidden />}
          tone="emerald"
        />
      </div>

      {!isOwner && (
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-800 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-200">
          <TrendingUp className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('dashboard.staffNote')}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={t('dashboard.revenueExpenses')}
            description={t('dashboard.last6Months')}
            action={
              isOwner ? (
                <Link to="/app/reports" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                  {t('dashboard.viewReports')}
                </Link>
              ) : undefined
            }
          />
          <div className="px-3 py-4">
            {hasFinancials ? (
              <RevenueExpenseChart data={monthly} />
            ) : (
              <EmptyState
                icon={<TrendingUp className="size-6" aria-hidden />}
                title={t('dashboard.noFinancials')}
                description={t('dashboard.noFinancialsDesc')}
                action={
                  <Link to="/app/orders/new">
                    <Button size="sm">{t('dashboard.newOrder')}</Button>
                  </Link>
                }
              />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={t('dashboard.paymentMix')} description={t('dashboard.thisMonth')} />
          <div className="px-4 py-3">
            {paymentMix.length ? (
              <PaymentMixChart data={paymentMix} />
            ) : (
              <EmptyState
                icon={<Wallet className="size-6" aria-hidden />}
                title={t('dashboard.noFinancials')}
                description={t('dashboard.noFinancialsDesc')}
                className="py-8"
              />
            )}
          </div>
          {isOwner && (
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <p className="text-[11px] text-slate-400">{t('dashboard.monthExpenses')}</p>
                <p className="mt-0.5 text-sm font-bold text-rose-600 dark:text-rose-400">
                  {formatINR(expenses.filter((expense) => expense.paidOn.startsWith(currentKey)).reduce((sum, expense) => sum + expense.amount, 0), { compact: true })}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">{t('dashboard.profit')}</p>
                <p className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {formatINR(
                    revenue -
                      expenses
                        .filter((expense) => expense.paidOn.startsWith(currentKey))
                        .reduce((sum, expense) => sum + expense.amount, 0),
                    { compact: true },
                  )}
                </p>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={t('dashboard.recentOrders')}
            description={t('dashboard.recentOrdersDesc')}
            action={
              <Link to="/app/orders" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                {t('common.viewAll')}
              </Link>
            }
          />
          {recentOrders.length ? (
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.order')}</th>
                  <th className={thClass}>{t('common.customer')}</th>
                  <th className={thClass}>{t('common.date')}</th>
                  <th className={`${thClass} text-right`}>{t('common.total')}</th>
                  <th className={thClass}>{t('common.status')}</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className={tdClass}>
                      <Link to={`/app/orders/${order.id}`} className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className={tdClass}>
                      <p className="max-w-[160px] truncate font-medium">{order.customerName}</p>
                      <p className="text-[11px] text-slate-400">{order.items.length} {t('common.items').toLowerCase()}</p>
                    </td>
                    <td className={tdClass}>
                      <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(order.createdAt, i18n.language)}
                      </span>
                    </td>
                    <td className={`${tdClass} text-right font-semibold text-slate-900 dark:text-white`}>
                      {formatINR(order.total)}
                    </td>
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
          ) : (
            <EmptyState
              icon={<ShoppingBag className="size-6" aria-hidden />}
              title={t('dashboard.noOrders')}
              description={t('dashboard.noOrdersDesc')}
              action={
                <Link to="/app/orders/new">
                  <Button size="sm" leftIcon={<Plus className="size-4" aria-hidden />}>
                    {t('dashboard.newOrder')}
                  </Button>
                </Link>
              }
            />
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title={t('dashboard.quickActions')} />
            <div className="grid grid-cols-2 gap-2 p-4">
              {[
                { to: '/app/orders/new', label: t('dashboard.newOrder'), icon: ShoppingBag },
                { to: '/app/customers', label: t('dashboard.addCustomer'), icon: Users },
                { to: '/app/products', label: t('dashboard.addProduct'), icon: Package },
                { to: '/app/reports', label: t('dashboard.viewReports'), icon: TrendingUp },
              ]
                .filter((item) => isOwner || item.to !== '/app/reports')
                .map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className="group flex flex-col items-start gap-2 rounded-xl border border-slate-200 p-3 text-xs font-medium text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50/50 dark:border-slate-800 dark:text-slate-300 dark:hover:border-brand-500/40 dark:hover:bg-brand-500/5"
                  >
                    <span className="inline-flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 group-hover:bg-brand-100 group-hover:text-brand-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-brand-500/15 dark:group-hover:text-brand-300">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    {label}
                  </Link>
                ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t('dashboard.lowStock')}
              description={t('dashboard.lowStockDesc')}
              action={<AlertTriangle className="size-4 text-amber-500" aria-hidden />}
            />
            {lowStock.length ? (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {lowStock.map((product) => (
                  <li key={product.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-slate-800 dark:text-slate-200">{product.name}</p>
                      <p className="text-[11px] text-slate-400">{product.sku || product.unit}</p>
                    </div>
                    <Badge tone={(product.stock ?? 0) <= 0 ? 'rose' : 'amber'}>
                      {product.stock === 0 ? t('products.outOfStock') : t('products.stockLeft', { count: formatQty(product.stock ?? 0) })}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-center text-xs text-slate-400">{t('dashboard.noLowStock')}</p>
            )}
          </Card>

          {isOwner && top.length > 0 && (
            <Card>
              <CardHeader title={t('dashboard.topProducts')} />
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {top.slice(0, 4).map((product, index) => (
                  <li key={product.name} className="flex items-center gap-3 px-5 py-3">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-slate-800 dark:text-slate-200">{product.name}</p>
                      <p className="text-[11px] text-slate-400">{formatQty(product.quantity)} sold</p>
                    </div>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">{formatINR(product.revenue, { compact: true })}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/app/reports"
                className="flex items-center justify-center gap-1 border-t border-slate-100 px-5 py-2.5 text-[11px] font-semibold text-brand-600 hover:bg-brand-50/50 dark:border-slate-800 dark:text-brand-400 dark:hover:bg-brand-500/5"
              >
                {t('common.viewAll')} <ArrowRight className="size-3" aria-hidden />
              </Link>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
