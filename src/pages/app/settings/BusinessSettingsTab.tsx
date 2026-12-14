import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import {
  Check,
  Copy,
  ExternalLink,
  Globe2,
  Lock,
  Palette,
  Save,
  Store,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { BRAND_COLORS, BUSINESS_CATEGORIES, INDIAN_STATES } from '@/config/constants'
import { businessSettingsSchema, type BusinessSettingsValues } from '@/lib/validators'
import { catalogueUrl } from '@/lib/whatsapp'
import { cn, getErrorMessage } from '@/lib/utils'
import type { Business, Plan } from '@/types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Select,
  Switch,
  Textarea,
} from '@/components/ui'
import { useCopyToClipboard } from '@/hooks'

export function BusinessSettingsTab({ business, plan }: { business: Business; plan: Plan | null }) {
  const { t } = useTranslation()
  const { refresh } = useAuth()
  const { copied, copy } = useCopyToClipboard()
  const [formError, setFormError] = useState<string | null>(null)
  const catalogueAllowed = plan?.catalogueEnabled ?? false
  const brandingAllowed = plan?.customBranding ?? false

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BusinessSettingsValues>({
    resolver: zodResolver(businessSettingsSchema),
    defaultValues: business,
    mode: 'onTouched',
  })

  useEffect(() => {
    reset({
      name: business.name,
      category: business.category,
      description: business.description,
      phone: business.phone,
      email: business.email,
      address: business.address,
      city: business.city,
      state: business.state,
      pincode: business.pincode,
      gstin: business.gstin,
      upiId: business.upiId,
      brandColor: business.brandColor,
      defaultLanguage: business.defaultLanguage,
      catalogueEnabled: business.catalogueEnabled,
      logoUrl: business.logoUrl,
      orderPrefix: business.orderPrefix,
      invoicePrefix: business.invoicePrefix,
    })
  }, [business, reset])

  const values = watch()

  const onSubmit = handleSubmit(async (form) => {
    setFormError(null)
    try {
      await dataRepo.updateBusiness(business.id, {
        ...form,
        catalogueEnabled: catalogueAllowed && form.catalogueEnabled,
        brandColor: brandingAllowed ? form.brandColor : business.brandColor,
        orderPrefix: form.orderPrefix.toUpperCase(),
        invoicePrefix: form.invoicePrefix.toUpperCase(),
      })
      await refresh()
      toast.success(t('settings.saved'))
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card>
        <CardHeader
          title={t('settings.businessTitle')}
          description={t('settings.businessDesc')}
          action={<Store className="size-4 text-slate-400" aria-hidden />}
        />
        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('onboarding.businessName')} htmlFor="settings-name" error={errors.name?.message} required>
              <Input id="settings-name" aria-invalid={Boolean(errors.name)} {...register('name')} />
            </Field>
            <Field label={t('common.category')} htmlFor="settings-category" error={errors.category?.message} required>
              <Select id="settings-category" {...register('category')}>
                <option value="">{t('onboarding.categoryPlaceholder')}</option>
                {BUSINESS_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label={t('onboarding.description')} htmlFor="settings-description" error={errors.description?.message}>
            <Textarea id="settings-description" rows={2} {...register('description')} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('common.phone')} htmlFor="settings-phone" error={errors.phone?.message} required>
              <Input id="settings-phone" type="tel" aria-invalid={Boolean(errors.phone)} {...register('phone')} />
            </Field>
            <Field label={t('common.email')} htmlFor="settings-email" error={errors.email?.message} hint={t('common.optional')}>
              <Input id="settings-email" type="email" {...register('email')} />
            </Field>
          </div>

          <Field label={t('onboarding.location')} htmlFor="settings-address" error={errors.address?.message} required>
            <Input id="settings-address" {...register('address')} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t('common.city')} htmlFor="settings-city" error={errors.city?.message} required>
              <Input id="settings-city" {...register('city')} />
            </Field>
            <Field label={t('common.state')} htmlFor="settings-state" error={errors.state?.message} required>
              <Select id="settings-state" {...register('state')}>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('common.pincode')} htmlFor="settings-pincode" error={errors.pincode?.message} required>
              <Input id="settings-pincode" inputMode="numeric" maxLength={6} {...register('pincode')} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('common.gstin')} htmlFor="settings-gstin" error={errors.gstin?.message} hint={t('onboarding.gstinHint')}>
              <Input id="settings-gstin" className="uppercase" maxLength={15} {...register('gstin')} />
            </Field>
            <Field label={t('common.upiId')} htmlFor="settings-upi" error={errors.upiId?.message} hint={t('onboarding.upiHint')}>
              <Input id="settings-upi" {...register('upiId')} />
            </Field>
          </div>

          <Field label={t('settings.slug')} htmlFor="settings-slug" hint={t('settings.slugHint')}>
            <Input id="settings-slug" value={business.slug} readOnly disabled />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t('settings.branding')}
          description={t('onboarding.brandingSubtitle')}
          action={
            brandingAllowed ? (
              <Palette className="size-4 text-slate-400" aria-hidden />
            ) : (
              <Badge tone="amber"><Lock className="size-3" aria-hidden /> {t('common.upgrade')}</Badge>
            )
          }
        />
        <div className="space-y-5 p-5">
          <Field label={t('settings.brandColor')} error={errors.brandColor?.message} hint={!brandingAllowed ? t('settings.brandingLocked') : undefined}>
            <div className="flex flex-wrap items-center gap-2">
              {BRAND_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  disabled={!brandingAllowed}
                  onClick={() => setValue('brandColor', color, { shouldValidate: true })}
                  className={cn(
                    'inline-flex size-9 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-white transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 dark:ring-offset-slate-900',
                    values.brandColor === color ? 'ring-slate-900 dark:ring-white' : 'ring-transparent',
                  )}
                  style={{ backgroundColor: color }}
                  aria-label={color}
                  aria-pressed={values.brandColor === color}
                >
                  {values.brandColor === color && <Check className="size-4 text-white" aria-hidden />}
                </button>
              ))}
              <input
                type="color"
                disabled={!brandingAllowed}
                value={values.brandColor}
                onChange={(event) => setValue('brandColor', event.target.value, { shouldValidate: true })}
                className="ml-1 h-9 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
                aria-label={t('settings.brandColor')}
              />
            </div>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('settings.logoUrl')} htmlFor="settings-logo" error={errors.logoUrl?.message} hint={t('settings.logoUrlHint')}>
              <Input id="settings-logo" placeholder="https://…" {...register('logoUrl')} />
            </Field>
            <Field label={t('onboarding.language')} htmlFor="settings-language">
              <Select id="settings-language" {...register('defaultLanguage')}>
                <option value="en">English</option>
                <option value="te">తెలుగు</option>
              </Select>
            </Field>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <Switch
              checked={catalogueAllowed && values.catalogueEnabled}
              onChange={(checked) => setValue('catalogueEnabled', checked)}
              disabled={!catalogueAllowed}
              label={t('settings.publicCatalogue')}
              description={catalogueAllowed ? t('settings.publicCatalogueDesc') : t('settings.catalogueLocked')}
            />
            {catalogueAllowed && values.catalogueEnabled && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
                <Globe2 className="size-4 shrink-0 text-slate-400" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {catalogueUrl(business.slug)}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void copy(catalogueUrl(business.slug)).then((ok) =>
                      toast[ok ? 'success' : 'error'](t(ok ? 'toast.linkCopied' : 'toast.copyFailed')),
                    )
                  }}
                  leftIcon={copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                >
                  {copied ? t('common.copied') : t('settings.copyLink')}
                </Button>
                <Link to={`/b/${business.slug}`} target="_blank">
                  <Button type="button" size="sm" variant="ghost" leftIcon={<ExternalLink className="size-3.5" aria-hidden />}>
                    {t('settings.openCatalogue')}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title={t('settings.invoiceSettings')} description={t('settings.prefixHint')} />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label={t('settings.orderPrefix')} htmlFor="settings-order-prefix" error={errors.orderPrefix?.message} hint={t('settings.prefixHint')}>
            <Input id="settings-order-prefix" className="uppercase" maxLength={6} {...register('orderPrefix')} />
          </Field>
          <Field label={t('settings.invoicePrefix')} htmlFor="settings-invoice-prefix" error={errors.invoicePrefix?.message} hint={t('settings.prefixHint')}>
            <Input id="settings-invoice-prefix" className="uppercase" maxLength={6} {...register('invoicePrefix')} />
          </Field>
        </div>
      </Card>

      {formError && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
          {formError}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" isLoading={isSubmitting} leftIcon={<Save className="size-4" aria-hidden />}>
          {isSubmitting ? t('common.saving') : t('common.save')}
        </Button>
      </div>
    </form>
  )
}
