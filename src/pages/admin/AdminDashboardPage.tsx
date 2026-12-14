import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  CreditCard,
  IndianRupee,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dataRepo } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { formatDate, formatINR } from '@/lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  PageHeader,
  PageSkeleton,
  ProgressBar,
  RequestStatusBadge,
  StatCard,
  TableShell,
  tdClass,
  thClass,
} from '@/components/ui'

export default function AdminDashboardPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('admin.title'))

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [businesses, requests, plans] = await Promise.all([
      dataRepo.adminListBusinesses(),
      dataRepo.listRequests(),
      dataRepo.getPlans(),
    ])
    return { businesses, requests, plans }
  }, [])

  const report = useMemo(() => {
    if (!data) return null
    const { businesses, requests, plans } = data
    const planOf = (id: string) => plans.find((plan) => plan.id === id)
    const paidBusinesses = businesses.filter((row) => {
      const plan = planOf(row.business.planId)
      return Boolean(plan && plan.priceInr > 0 && row.business.subscriptionStatus === 'active')
    })
    const mrr = paidBusinesses.reduce(
      (sum, row) => sum + (planOf(row.business.planId)?.priceInr ?? 0),
      0,
    )
    const pending = requests.filter((request) => request.status === 'pending')
    const distribution = plans
      .map((plan) => ({
        plan,
        count: businesses.filter((row) => row.business.planId === plan.id).length,
      }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count)
    return {
      businesses,
      requests,
      plans,
      paidBusinesses,
      mrr,
      pending,
      distribution,
      totalOrders: businesses.reduce((sum, row) => sum + row.orderCount, 0),
      totalCustomers: businesses.reduce((sum, row) => sum + row.customerCount, 0),
      recentBusinesses: [...businesses]
        .sort((a, b) => b.business.createdAt.localeCompare(a.business.createdAt))
        .slice(0, 5),
      recentRequests: [...requests]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
      planName: (id: string) => planOf(id)?.name ?? id,
    }
  }, [data])

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!report) return null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('nav.platform')}
        title={t('admin.title')}
        description={t('admin.subtitle')}
        action={
          <>
            <Link to="/admin/requests">
              <Button variant="outline" leftIcon={<ClipboardCheck className="size-4" aria-hidden />}>
                {t('admin.requestsTitle')}
                {report.pending.length > 0 && (
                  <Badge tone="amber" className="ml-1">{report.pending.length}</Badge>
                )}
              </Button>
            </Link>
            <Link to="/admin/plans">
              <Button leftIcon={<CreditCard className="size-4" aria-hidden />}>
                {t('admin.plansTitle')}
              </Button>
            </Link>
          </>
        }
      />

      {report.pending.length > 0 && (
        <Link
          to="/admin/requests"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <ClipboardCheck className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">
            {report.pending.length} {t('admin.actionsRequired')} · {t('admin.requestsDesc')}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold">
            {t('admin.viewAllRequests')} <ArrowRight className="size-3.5" aria-hidden />
          </span>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('admin.totalBusinesses')}
          value={report.businesses.length}
          hint={`${report.paidBusinesses.length} ${t('admin.paidBusinesses').toLowerCase()}`}
          icon={<Building2 className="size-5" aria-hidden />}
        />
        <StatCard
          label={t('admin.mrr')}
          value={formatINR(report.mrr, { compact: true })}
          hint={t('settings.planActiveUntil', { date: t('common.month') })}
          icon={<IndianRupee className="size-5" aria-hidden />}
          tone="emerald"
        />
        <StatCard
          label={t('admin.pendingRequests')}
          value={report.pending.length}
          hint={t('admin.requestsDesc')}
          icon={<ClipboardCheck className="size-5" aria-hidden />}
          tone="amber"
        />
        <StatCard
          label={t('admin.totalOrders')}
          value={report.totalOrders.toLocaleString('en-IN')}
          hint={`${report.totalCustomers.toLocaleString('en-IN')} ${t('admin.totalCustomers').toLowerCase()}`}
          icon={<ShoppingBag className="size-5" aria-hidden />}
          tone="violet"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={t('admin.recentRequests')}
            description={t('admin.requestsDesc')}
            action={
              <Link to="/admin/requests" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                {t('admin.viewAllRequests')}
              </Link>
            }
          />
          {report.recentRequests.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="size-6" aria-hidden />}
              title={t('admin.noRequests')}
              description={t('admin.subtitle')}
              className="py-10"
            />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {report.recentRequests.map((request) => (
                <li key={request.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <Wallet className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-slate-900 dark:text-white">
                      {t('admin.requestFor', {
                        business: request.businessName ?? request.businessId,
                        plan: report.planName(request.planId),
                      })}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {formatDate(request.createdAt, i18n.language)} · {request.paymentReference}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {formatINR(request.amountInr)}
                  </span>
                  <RequestStatusBadge status={request.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title={t('admin.planUsage')} description={t('admin.plansDesc')} />
          <div className="space-y-4 p-5">
            {report.distribution.length === 0 ? (
              <p className="text-xs text-slate-400">—</p>
            ) : (
              report.distribution.map((entry) => (
                <div key={entry.plan.id}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {entry.plan.name}
                    </span>
                    <span className="text-slate-400">
                      {entry.count} · {formatINR(entry.plan.priceInr)}
                    </span>
                  </div>
                  <ProgressBar
                    value={entry.count}
                    max={report.businesses.length}
                    tone={entry.plan.priceInr > 0 ? 'emerald' : 'brand'}
                  />
                </div>
              ))
            )}
            <div className="border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
              <p className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">{t('admin.totalCustomers')}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {report.totalCustomers.toLocaleString('en-IN')}
                </span>
              </p>
              <p className="mt-2 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">{t('admin.paidBusinesses')}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {report.paidBusinesses.length}
                </span>
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={t('admin.recentBusinesses')}
          description={t('admin.businessesDesc')}
          action={
            <Link to="/admin/businesses" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
              {t('admin.viewAllBusinesses')}
            </Link>
          }
        />
        {report.recentBusinesses.length === 0 ? (
          <EmptyState
            icon={<Building2 className="size-6" aria-hidden />}
            title={t('admin.noBusinesses')}
            className="py-10"
          />
        ) : (
          <TableShell>
            <thead>
              <tr>
                <th className={thClass}>{t('common.business')}</th>
                <th className={thClass}>{t('admin.owner')}</th>
                <th className={thClass}>{t('common.plan')}</th>
                <th className={`${thClass} text-right`}>{t('admin.members')}</th>
                <th className={`${thClass} text-right`}>{t('admin.ordersCount')}</th>
                <th className={thClass}>{t('admin.joinedOn')}</th>
              </tr>
            </thead>
            <tbody>
              {report.recentBusinesses.map((row) => (
                <tr key={row.business.id}>
                  <td className={tdClass}>
                    <p className="font-semibold text-slate-900 dark:text-white">{row.business.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {row.business.city}, {row.business.state}
                    </p>
                  </td>
                  <td className={tdClass}>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{row.ownerName}</p>
                    <p className="text-[11px] text-slate-400">{row.ownerEmail}</p>
                  </td>
                  <td className={tdClass}>
                    <Badge tone={row.planName === 'Free' ? 'slate' : 'brand'}>{row.planName}</Badge>
                  </td>
                  <td className={`${tdClass} text-right`}>{row.memberCount}</td>
                  <td className={`${tdClass} text-right`}>{row.orderCount}</td>
                  <td className={tdClass}>
                    <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(row.business.createdAt, i18n.language)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Card>

      <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <Users className="size-3.5" aria-hidden />
        {t('admin.platformHealth')} · {t('admin.subtitle')}
      </p>
    </div>
  )
}
