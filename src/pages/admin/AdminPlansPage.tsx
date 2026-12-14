import { useMemo, useState } from 'react'
import {
  Building2,
  Check,
  CreditCard,
  Pencil,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dataRepo } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { formatINR } from '@/lib/utils'
import type { Plan } from '@/types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  PageHeader,
  PageSkeleton,
} from '@/components/ui'
import { PlanEditorModal } from './PlanEditorModal'

export default function AdminPlansPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('admin.plansTitle'))
  const [editing, setEditing] = useState<Plan | null>(null)

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [plans, businesses] = await Promise.all([
      dataRepo.getPlans(),
      dataRepo.adminListBusinesses(),
    ])
    return { plans, businesses }
  }, [])

  const report = useMemo(() => {
    if (!data) return null
    const plans = [...data.plans].sort((a, b) => a.sortOrder - b.sortOrder)
    const counts = new Map<string, number>()
    for (const row of data.businesses) {
      counts.set(row.business.planId, (counts.get(row.business.planId) ?? 0) + 1)
    }
    return { plans, counts }
  }, [data])

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!report) return null

  const featureFlags = (plan: Plan) => [
    { label: t('admin.featureExpenses'), enabled: plan.expensesEnabled },
    { label: t('admin.featureCatalogue'), enabled: plan.catalogueEnabled },
    { label: t('admin.featureBranding'), enabled: plan.customBranding },
    { label: t('admin.featureSupport'), enabled: plan.prioritySupport },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.plansTitle')}
        description={t('admin.plansDesc')}
        action={<Badge tone="brand">{report.plans.length}</Badge>}
      />

      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <CreditCard className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden />
        {t('admin.planEditorDesc')}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {report.plans.map((plan) => {
          const businessCount = report.counts.get(plan.id) ?? 0
          const highlight = plan.priceInr > 0 && plan.expensesEnabled && plan.maxStaff > 0
          return (
            <Card
              key={plan.id}
              className={highlight ? 'ring-2 ring-brand-500/40 dark:ring-brand-500/30' : undefined}
            >
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    {plan.name}
                    {highlight && (
                      <Badge tone="brand">
                        <Sparkles className="size-3" aria-hidden />
                        {t('landing.mostPopular')}
                      </Badge>
                    )}
                    {!plan.isActive && <Badge tone="slate">{t('status.inactive')}</Badge>}
                  </span>
                }
                description={plan.tagline || '—'}
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing(plan)}
                    leftIcon={<Pencil className="size-3.5" aria-hidden />}
                  >
                    {t('common.edit')}
                  </Button>
                }
              />

              <div className="space-y-4 p-5">
                <div>
                  <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    {formatINR(plan.priceInr)}
                    <span className="ml-1 text-xs font-medium text-slate-400">/ {t('common.month')}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Building2 className="size-3.5" aria-hidden />
                    {businessCount} {t('admin.totalBusinesses').toLowerCase()}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 border-y border-slate-100 py-3 text-center dark:border-slate-800">
                  <div>
                    <p className="text-[10px] text-slate-400">{t('settings.usageCustomers')}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {plan.maxCustomers.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">{t('settings.usageProducts')}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {plan.maxProducts.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">{t('settings.usageStaff')}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{plan.maxStaff}</p>
                  </div>
                </div>

                <ul className="space-y-2">
                  {featureFlags(plan).map((feature) => (
                    <li
                      key={feature.label}
                      className={
                        feature.enabled
                          ? 'flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300'
                          : 'flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500'
                      }
                    >
                      {feature.enabled ? (
                        <Check className="size-3.5 shrink-0 text-emerald-500" aria-hidden />
                      ) : (
                        <X className="size-3.5 shrink-0 text-slate-300 dark:text-slate-600" aria-hidden />
                      )}
                      {feature.label}
                    </li>
                  ))}
                </ul>

                <p className="flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[10px] text-slate-400 dark:border-slate-800">
                  <Users className="size-3" aria-hidden />
                  {t('admin.activeToggle')}: {plan.isActive ? t('common.yes') : t('common.no')}
                </p>
              </div>
            </Card>
          )
        })}
      </div>

      <PlanEditorModal
        plan={editing}
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        onSaved={reload}
      />
    </div>
  )
}
