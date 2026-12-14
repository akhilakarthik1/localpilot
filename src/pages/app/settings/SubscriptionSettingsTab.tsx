import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  CalendarClock,
  Check,
  Clock4,
  CreditCard,
  IndianRupee,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { SUPPORT_UPI_ID } from '@/config/constants'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { subscriptionRequestSchema, type SubscriptionRequestValues } from '@/lib/validators'
import { formatDate, formatINR, getErrorMessage } from '@/lib/utils'
import type { Business, Plan, PlanId } from '@/types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Modal,
  PageSkeleton,
  ProgressBar,
  RequestStatusBadge,
  TableShell,
  Textarea,
  tdClass,
  thClass,
} from '@/components/ui'

export function SubscriptionSettingsTab({
  business,
  plan,
}: {
  business: Business
  plan: Plan | null
}) {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('settings.subscriptionTitle'))
  const { refresh } = useAuth()
  const [requestPlan, setRequestPlan] = useState<Plan | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [plans, requests, customers, products, members] = await Promise.all([
      dataRepo.getPlans(),
      dataRepo.listRequests(business.id),
      dataRepo.listCustomers(business.id),
      dataRepo.listProducts(business.id),
      dataRepo.listMembers(business.id),
    ])
    return { plans, requests, customers, products, members }
  }, [business.id])

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SubscriptionRequestValues>({
    resolver: zodResolver(subscriptionRequestSchema),
    defaultValues: { planId: '', paymentReference: '', note: '' },
  })

  const plans = useMemo(
    () => (data?.plans ?? []).filter((entry) => entry.isActive).sort((a, b) => a.priceInr - b.priceInr),
    [data?.plans],
  )
  const requests = data?.requests ?? []
  const pendingRequest = requests.find((request) => request.status === 'pending')
  const planName = (planId: PlanId) =>
    data?.plans.find((entry) => entry.id === planId)?.name ?? planId

  const usage = [
    {
      label: t('settings.usageCustomers'),
      used: data?.customers.length ?? 0,
      max: plan?.maxCustomers ?? 0,
    },
    {
      label: t('settings.usageProducts'),
      used: data?.products.length ?? 0,
      max: plan?.maxProducts ?? 0,
    },
    {
      label: t('settings.usageStaff'),
      used: (data?.members ?? []).filter((member) => member.role === 'staff').length,
      max: plan?.maxStaff ?? 0,
    },
  ]

  const upgradePlans = plans.filter(
    (entry) => entry.priceInr > 0 && entry.id !== business.planId,
  )

  useEffect(() => {
    if (!requestPlan) return
    setFormError(null)
    reset({ planId: requestPlan.id, paymentReference: '', note: '' })
    setValue('planId', requestPlan.id)
  }, [requestPlan, reset, setValue])

  const onSubmit = handleSubmit(async (values) => {
    if (!requestPlan) return
    setFormError(null)
    try {
      await dataRepo.createRequest(business.id, {
        planId: requestPlan.id,
        paymentReference: values.paymentReference,
        note: values.note,
      })
      toast.success(t('settings.requestSubmitted'))
      setRequestPlan(null)
      await reload()
      await refresh()
    } catch (err) {
      setFormError(getErrorMessage(err))
    }
  })

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const expiresAt = business.subscriptionEndsAt
  const expired = business.subscriptionStatus === 'past_due'

  return (
    <div className="space-y-6">
      {expired && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('settings.planInactive')}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHeader
            title={t('settings.currentPlan')}
            description={t('settings.subscriptionDesc')}
            action={<CreditCard className="size-4 text-slate-400" aria-hidden />}
          />
          <div className="p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {plan?.name ?? t('common.plan')}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {plan && plan.priceInr > 0
                    ? `${formatINR(plan.priceInr)} / ${t('common.month')}`
                    : t('settings.planNoExpiry')}
                </p>
              </div>
              <Badge tone={business.subscriptionStatus === 'active' ? 'emerald' : 'amber'}>
                {business.subscriptionStatus === 'active'
                  ? t('status.active')
                  : business.subscriptionStatus === 'past_due'
                    ? t('status.past_due')
                    : t('status.canceled')}
              </Badge>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Clock4 className="size-3.5" aria-hidden />
              {expiresAt
                ? t('settings.planActiveUntil', { date: formatDate(expiresAt, i18n.language) })
                : t('settings.planNoExpiry')}
            </p>

            <div className="mt-5 space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              {usage.map((entry) => {
                const pct = entry.max > 0 ? Math.round((entry.used / entry.max) * 100) : 0
                return (
                  <div key={entry.label}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {entry.label}
                      </span>
                      <span className={pct >= 100 ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-400'}>
                        {entry.used.toLocaleString('en-IN')} / {entry.max.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <ProgressBar
                      value={entry.used}
                      max={entry.max}
                      tone={pct >= 100 ? 'rose' : pct >= 80 ? 'amber' : 'brand'}
                    />
                  </div>
                )
              })}
            </div>

            {plan && plan.features.length > 0 && (
              <ul className="mt-5 grid gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-2 dark:border-slate-800 dark:text-slate-300">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-1.5">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-500" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t('settings.upgradeTitle')}
            description={t('settings.upgradeDesc')}
            action={<Sparkles className="size-4 text-amber-500" aria-hidden />}
          />
          <div className="space-y-3 p-5">
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-3.5 dark:border-slate-700 dark:bg-slate-950/40">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Wallet className="size-3.5" aria-hidden />
                {t('settings.payTo')}
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                {SUPPORT_UPI_ID}
              </p>
              <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                {t('settings.manualNote')}
              </p>
            </div>

            {pendingRequest ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  <Clock4 className="size-3.5" aria-hidden />
                  {t('settings.requestPending')}
                </p>
                <p className="mt-1 text-[11px] text-amber-700/80 dark:text-amber-300/80">
                  {planName(pendingRequest.planId)} · {formatINR(pendingRequest.amountInr)} ·{' '}
                  {pendingRequest.paymentReference}
                </p>
              </div>
            ) : upgradePlans.length === 0 ? (
              <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                {t('landing.planCtaCurrent')} — {plan?.name ?? t('common.plan')}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {upgradePlans.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                        {entry.name}
                        {entry.expensesEnabled && entry.maxStaff > 0 && (
                          <Badge tone="brand">{t('landing.mostPopular')}</Badge>
                        )}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {entry.tagline}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {formatINR(entry.priceInr)}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRequestPlan(entry)}
                        leftIcon={<ArrowUpRight className="size-3.5" aria-hidden />}
                      >
                        {t('settings.planRequest')}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={t('settings.planHistory')}
          description={t('settings.myRequests')}
          action={<IndianRupee className="size-4 text-slate-400" aria-hidden />}
        />
        {requests.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="size-6" aria-hidden />}
            title={t('settings.noRequests')}
            description={t('settings.subscriptionDesc')}
            className="py-10"
          />
        ) : (
          <TableShell>
            <thead>
              <tr>
                <th className={thClass}>{t('common.date')}</th>
                <th className={thClass}>{t('common.plan')}</th>
                <th className={thClass}>{t('admin.reference')}</th>
                <th className={`${thClass} text-right`}>{t('common.amount')}</th>
                <th className={thClass}>{t('common.status')}</th>
                <th className={thClass}>{t('admin.reviewNote')}</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td className={tdClass}>
                    <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(request.createdAt, i18n.language)}
                    </span>
                  </td>
                  <td className={tdClass}>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {planName(request.planId)}
                    </span>
                  </td>
                  <td className={tdClass}>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {request.paymentReference}
                    </span>
                  </td>
                  <td className={`${tdClass} text-right font-semibold text-slate-900 dark:text-white`}>
                    {formatINR(request.amountInr)}
                  </td>
                  <td className={tdClass}>
                    <RequestStatusBadge status={request.status} />
                  </td>
                  <td className={tdClass}>
                    <span className="block max-w-[200px] truncate text-[11px] text-slate-400">
                      {request.adminNote || request.note || '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Card>

      <Modal
        open={Boolean(requestPlan)}
        onClose={() => setRequestPlan(null)}
        title={t('settings.planRequestTitle')}
        description={t('settings.upgradeDesc')}
        busy={isSubmitting}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRequestPlan(null)} disabled={isSubmitting}>
              {t('common.cancel')}
            </Button>
            <Button size="sm" onClick={() => void onSubmit()} isLoading={isSubmitting}>
              {t('settings.submitRequest')}
            </Button>
          </>
        }
      >
        {requestPlan && (
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <input type="hidden" {...register('planId')} />
            <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-950">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-slate-900 dark:text-white">{requestPlan.name}</span>
                <span className="font-bold text-brand-600 dark:text-brand-400">
                  {formatINR(requestPlan.priceInr)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{requestPlan.tagline}</p>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 dark:border-slate-700">
                <span className="text-[11px] text-slate-400">{t('settings.payTo')}</span>
                <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                  {SUPPORT_UPI_ID}
                </span>
              </div>
            </div>
            <Field
              label={t('settings.paymentReference')}
              htmlFor="request-reference"
              error={errors.paymentReference?.message}
              hint={t('settings.paymentReferencePlaceholder')}
              required
            >
              <Input
                id="request-reference"
                placeholder={t('settings.paymentReferencePlaceholder')}
                aria-invalid={Boolean(errors.paymentReference)}
                {...register('paymentReference')}
              />
            </Field>
            <Field label={t('settings.requestNote')} htmlFor="request-note" error={errors.note?.message}>
              <Textarea id="request-note" rows={2} {...register('note')} />
            </Field>
            {formError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
                {formError}
              </p>
            )}
          </form>
        )}
      </Modal>
    </div>
  )
}
