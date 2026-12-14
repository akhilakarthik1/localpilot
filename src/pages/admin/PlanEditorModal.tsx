import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { dataRepo } from '@/data'
import { planEditorSchema, type PlanEditorValues } from '@/lib/validators'
import { getErrorMessage } from '@/lib/utils'
import type { Plan } from '@/types'
import { Button, Field, Input, Modal, Switch } from '@/components/ui'

const asNumber = (value: unknown, fallback = 0) => {
  if (value === '' || value === null || value === undefined) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function PlanEditorModal({
  plan,
  open,
  onClose,
  onSaved,
}: {
  plan: Plan | null
  open: boolean
  onClose: () => void
  onSaved: () => Promise<void> | void
}) {
  const { t } = useTranslation()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PlanEditorValues>({
    resolver: zodResolver(planEditorSchema),
    defaultValues: {
      name: '',
      tagline: '',
      priceInr: 0,
      maxCustomers: 50,
      maxProducts: 15,
      maxStaff: 0,
      expensesEnabled: false,
      catalogueEnabled: false,
      customBranding: false,
      prioritySupport: false,
      isActive: true,
    },
  })

  const values = watch()

  useEffect(() => {
    if (!open || !plan) return
    setFormError(null)
    reset({
      name: plan.name,
      tagline: plan.tagline,
      priceInr: plan.priceInr,
      maxCustomers: plan.maxCustomers,
      maxProducts: plan.maxProducts,
      maxStaff: plan.maxStaff,
      expensesEnabled: plan.expensesEnabled,
      catalogueEnabled: plan.catalogueEnabled,
      customBranding: plan.customBranding,
      prioritySupport: plan.prioritySupport,
      isActive: plan.isActive,
    })
  }, [open, plan, reset])

  const onSubmit = handleSubmit(async (form) => {
    if (!plan) return
    setFormError(null)
    try {
      await dataRepo.updatePlan(plan.id, form)
      toast.success(t('admin.planSaved'))
      await onSaved()
      onClose()
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  })

  const switches = [
    { key: 'expensesEnabled' as const, label: t('admin.featureExpenses') },
    { key: 'catalogueEnabled' as const, label: t('admin.featureCatalogue') },
    { key: 'customBranding' as const, label: t('admin.featureBranding') },
    { key: 'prioritySupport' as const, label: t('admin.featureSupport') },
    { key: 'isActive' as const, label: t('admin.activeToggle') },
  ]

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${t('admin.editPlan')} · ${plan?.name ?? ''}`}
      description={t('admin.planEditorDesc')}
      size="lg"
      busy={isSubmitting}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={() => void onSubmit()} isLoading={isSubmitting}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.name')} htmlFor="plan-name" error={errors.name?.message} required>
            <Input id="plan-name" aria-invalid={Boolean(errors.name)} {...register('name')} />
          </Field>
          <Field label={t('settings.planPrice')} htmlFor="plan-price" error={errors.priceInr?.message} required>
            <Input
              id="plan-price"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              aria-invalid={Boolean(errors.priceInr)}
              {...register('priceInr', { setValueAs: (value) => asNumber(value, 0) })}
            />
          </Field>
        </div>

        <Field label={t('admin.planTagline')} htmlFor="plan-tagline" error={errors.tagline?.message}>
          <Input id="plan-tagline" {...register('tagline')} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t('settings.usageCustomers')} htmlFor="plan-customers" error={errors.maxCustomers?.message} required>
            <Input
              id="plan-customers"
              type="number"
              min="1"
              step="1"
              {...register('maxCustomers', { setValueAs: (value) => asNumber(value, 1) })}
            />
          </Field>
          <Field label={t('settings.usageProducts')} htmlFor="plan-products" error={errors.maxProducts?.message} required>
            <Input
              id="plan-products"
              type="number"
              min="1"
              step="1"
              {...register('maxProducts', { setValueAs: (value) => asNumber(value, 1) })}
            />
          </Field>
          <Field label={t('settings.usageStaff')} htmlFor="plan-staff" error={errors.maxStaff?.message} required>
            <Input
              id="plan-staff"
              type="number"
              min="0"
              step="1"
              {...register('maxStaff', { setValueAs: (value) => asNumber(value, 0) })}
            />
          </Field>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          {switches.map((entry) => (
            <Switch
              key={entry.key}
              checked={Boolean(values[entry.key])}
              onChange={(checked) => setValue(entry.key, checked, { shouldValidate: true })}
              label={entry.label}
            />
          ))}
        </div>

        {formError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {formError}
          </p>
        )}
      </form>
    </Modal>
  )
}
