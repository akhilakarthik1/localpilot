import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe2,
  Loader2,
  LogOut,
  MapPin,
  Palette,
  Sparkles,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { BUSINESS_CATEGORIES, BRAND_COLORS, INDIAN_STATES } from '@/config/constants'
import { businessSettingsSchema, type BusinessSettingsValues } from '@/lib/validators'
import { useDocumentTitle } from '@/hooks'
import { cn, getErrorMessage, randomSuffix, slugify } from '@/lib/utils'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Preferences'
import { Badge, Button, Card, Field, Input, Select, Switch, Textarea } from '@/components/ui'
import { isDemoMode } from '@/data'

const steps = [
  { key: 'business', labelKey: 'onboarding.stepBusiness', icon: Building2 },
  { key: 'location', labelKey: 'onboarding.stepLocation', icon: MapPin },
  { key: 'branding', labelKey: 'onboarding.stepBranding', icon: Palette },
] as const

export default function OnboardingPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('onboarding.title'))
  const { refresh, signOut, plan } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BusinessSettingsValues>({
    resolver: zodResolver(businessSettingsSchema),
    defaultValues: {
      name: '',
      category: '',
      description: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      state: 'Telangana',
      pincode: '',
      gstin: '',
      upiId: '',
      brandColor: BRAND_COLORS[0],
      defaultLanguage: 'en',
      catalogueEnabled: false,
      logoUrl: '',
      orderPrefix: 'ORD',
      invoicePrefix: 'INV',
    },
    mode: 'onTouched',
  })

  const values = watch()
  const planCatalogue = plan?.catalogueEnabled ?? false

  const next = async () => {
    const fields =
      step === 0
        ? (['name', 'category', 'description', 'phone', 'email'] as const)
        : step === 1
          ? (['address', 'city', 'state', 'pincode', 'gstin', 'upiId'] as const)
          : ([] as const)
    if (fields.length) {
      const valid = await trigger([...fields])
      if (!valid) return
    }
    setStep((value) => Math.min(value + 1, steps.length - 1))
  }

  const onSubmit = handleSubmit(async (form) => {
    setSubmitError(null)
    try {
      const base = slugify(form.name)
      const fallback = base.length >= 3 ? base : `shop-${randomSuffix(6)}`
      await dataRepo.createBusiness({
        ...form,
        slug: fallback,
        catalogueEnabled: planCatalogue && form.catalogueEnabled,
      })
      await refresh()
      toast.success(t('onboarding.success'))
      navigate('/app', { replace: true })
    } catch (error) {
      const message = getErrorMessage(error)
      // A duplicate slug can happen in Supabase mode; retry once with a suffix.
      if (/slug|duplicate|unique/i.test(message)) {
        try {
          const base = slugify(form.name)
          await dataRepo.createBusiness({
            ...form,
            slug: `${(base || 'shop').slice(0, 40)}-${randomSuffix(4)}`,
            catalogueEnabled: planCatalogue && form.catalogueEnabled,
          })
          await refresh()
          toast.success(t('onboarding.success'))
          navigate('/app', { replace: true })
          return
        } catch (retryError) {
          setSubmitError(getErrorMessage(retryError))
          return
        }
      }
      setSubmitError(message)
    }
  })

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-950">
      {isDemoMode && (
        <div className="bg-amber-500/15 px-4 py-1.5 text-center text-[11px] font-medium text-amber-900 dark:text-amber-200">
          {t('common.demoNotice')}
        </div>
      )}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
            <button
              type="button"
              onClick={handleSignOut}
              className="ml-1 inline-flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
              aria-label={t('common.logout')}
              title={t('common.logout')}
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="text-center">
          <Badge tone="brand">
            <Sparkles className="size-3" aria-hidden />
            {t('onboarding.stepOf', { step: step + 1, total: steps.length })}
          </Badge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {t('onboarding.title')}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{t('onboarding.subtitle')}</p>
        </div>

        <div className="mx-auto mt-6 flex max-w-xl items-center justify-between gap-2">
          {steps.map((item, index) => {
            const Icon = item.icon
            const complete = index < step
            const active = index === step
            return (
              <div key={item.key} className="flex flex-1 items-center gap-2 last:flex-none">
                <span
                  className={cn(
                    'inline-flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
                    active
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : complete
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-300 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900',
                  )}
                  aria-current={active ? 'step' : undefined}
                >
                  {complete ? <Check className="size-4" aria-hidden /> : <Icon className="size-4" aria-hidden />}
                </span>
                <span
                  className={cn(
                    'hidden text-xs font-medium sm:block',
                    active ? 'text-slate-900 dark:text-white' : 'text-slate-400',
                  )}
                >
                  {t(item.labelKey)}
                </span>
                {index < steps.length - 1 && (
                  <span
                    className={cn(
                      'mx-1 h-px flex-1',
                      index < step ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700',
                    )}
                    aria-hidden
                  />
                )}
              </div>
            )
          })}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <Card className="p-5 sm:p-6">
            <form onSubmit={onSubmit} noValidate>
              {step === 0 && (
                <div className="animate-fade-in space-y-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {t('onboarding.detailsTitle')}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      {t('onboarding.detailsSubtitle')}
                    </p>
                  </div>
                  <Field label={t('onboarding.businessName')} htmlFor="name" error={errors.name?.message} hint={t('onboarding.businessNameHint')} required>
                    <Input id="name" autoFocus placeholder={t('onboarding.businessNameHint')} aria-invalid={Boolean(errors.name)} {...register('name')} />
                  </Field>
                  <Field label={t('common.category')} htmlFor="category" error={errors.category?.message} required>
                    <Select id="category" aria-invalid={Boolean(errors.category)} {...register('category')}>
                      <option value="">{t('onboarding.categoryPlaceholder')}</option>
                      {BUSINESS_CATEGORIES.map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t('onboarding.description')} htmlFor="description" error={errors.description?.message} hint={t('onboarding.descriptionHint')}>
                    <Textarea id="description" rows={3} placeholder="Traditional sweets, savouries and gift hampers made fresh every morning…" {...register('description')} />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('common.phone')} htmlFor="phone" error={errors.phone?.message} required>
                      <Input id="phone" type="tel" placeholder="98765 43210" aria-invalid={Boolean(errors.phone)} {...register('phone')} />
                    </Field>
                    <Field label={t('common.email')} htmlFor="email" error={errors.email?.message} hint={t('common.optional')}>
                      <Input id="email" type="email" placeholder="hello@business.in" aria-invalid={Boolean(errors.email)} {...register('email')} />
                    </Field>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="animate-fade-in space-y-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {t('onboarding.addressTitle')}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      {t('onboarding.addressSubtitle')}
                    </p>
                  </div>
                  <Field label={t('onboarding.location')} htmlFor="address" error={errors.address?.message} required>
                    <Input id="address" placeholder="Shop no, street, landmark" aria-invalid={Boolean(errors.address)} {...register('address')} />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('common.city')} htmlFor="city" error={errors.city?.message} required>
                      <Input id="city" placeholder="Hyderabad" aria-invalid={Boolean(errors.city)} {...register('city')} />
                    </Field>
                    <Field label={t('common.state')} htmlFor="state" error={errors.state?.message} required>
                      <Select id="state" aria-invalid={Boolean(errors.state)} {...register('state')}>
                        {INDIAN_STATES.map((state) => (
                          <option key={state} value={state}>{state}</option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('common.pincode')} htmlFor="pincode" error={errors.pincode?.message} required>
                      <Input id="pincode" inputMode="numeric" maxLength={6} placeholder="500016" aria-invalid={Boolean(errors.pincode)} {...register('pincode')} />
                    </Field>
                    <Field label={t('common.gstin')} htmlFor="gstin" error={errors.gstin?.message} hint={t('onboarding.gstinHint')}>
                      <Input id="gstin" className="uppercase" maxLength={15} placeholder="36ABCDE1234F1Z5" {...register('gstin')} />
                    </Field>
                  </div>
                  <Field label={t('common.upiId')} htmlFor="upiId" error={errors.upiId?.message} hint={t('onboarding.upiHint')}>
                    <Input id="upiId" placeholder="business@okicici" {...register('upiId')} />
                  </Field>
                </div>
              )}

              {step === 2 && (
                <div className="animate-fade-in space-y-5">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {t('onboarding.brandingTitle')}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      {t('onboarding.brandingSubtitle')}
                    </p>
                  </div>

                  <Field label={t('onboarding.brandColor')} error={errors.brandColor?.message}>
                    <div className="flex flex-wrap items-center gap-2">
                      {BRAND_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setValue('brandColor', color, { shouldValidate: true })}
                          className={cn(
                            'inline-flex size-9 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-white transition-transform hover:scale-105 dark:ring-offset-slate-900',
                            values.brandColor === color ? 'ring-slate-900 dark:ring-white' : 'ring-transparent',
                          )}
                          style={{ backgroundColor: color }}
                          aria-label={color}
                          aria-pressed={values.brandColor === color}
                        >
                          {values.brandColor === color && <Check className="size-4 text-white" aria-hidden />}
                        </button>
                      ))}
                      <label className="ml-1 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-2.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                        <input type="color" className="size-5 cursor-pointer border-0 bg-transparent p-0" {...register('brandColor')} />
                        {t('common.edit')}
                      </label>
                    </div>
                  </Field>

                  <Field label={t('onboarding.language')} htmlFor="defaultLanguage">
                    <Select id="defaultLanguage" {...register('defaultLanguage')}>
                      <option value="en">English</option>
                      <option value="te">తెలుగు</option>
                    </Select>
                  </Field>

                  <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <Switch
                      checked={planCatalogue && values.catalogueEnabled}
                      onChange={(checked) => setValue('catalogueEnabled', checked)}
                      disabled={!planCatalogue}
                      label={t('onboarding.publicCatalogue')}
                      description={planCatalogue ? t('onboarding.publicCatalogueHint') : t('onboarding.cataloguePlanHint')}
                    />
                    {!planCatalogue && (
                      <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-3 py-2 dark:bg-amber-500/10">
                        <p className="text-[11px] font-medium text-amber-800 dark:text-amber-200">
                          {t('onboarding.cataloguePlanHint')}
                        </p>
                        <Badge tone="amber">{t('common.upgrade')}</Badge>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('settings.orderPrefix')} htmlFor="orderPrefix" error={errors.orderPrefix?.message} hint={t('settings.prefixHint')}>
                      <Input id="orderPrefix" className="uppercase" maxLength={6} {...register('orderPrefix')} />
                    </Field>
                    <Field label={t('settings.invoicePrefix')} htmlFor="invoicePrefix" error={errors.invoicePrefix?.message} hint={t('settings.prefixHint')}>
                      <Input id="invoicePrefix" className="uppercase" maxLength={6} {...register('invoicePrefix')} />
                    </Field>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                    {t('onboarding.previewNote')}
                  </div>
                </div>
              )}

              {submitError && (
                <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
                  {submitError}
                </p>
              )}

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep((value) => Math.max(0, value - 1))}
                  disabled={step === 0 || isSubmitting}
                  leftIcon={<ArrowLeft className="size-4" aria-hidden />}
                >
                  {t('common.back')}
                </Button>
                {step < steps.length - 1 ? (
                  <Button type="button" onClick={next} rightIcon={<ArrowRight className="size-4" aria-hidden />}>
                    {t('common.continue')}
                  </Button>
                ) : (
                  <Button type="submit" isLoading={isSubmitting} rightIcon={!isSubmitting ? <Check className="size-4" aria-hidden /> : undefined}>
                    {isSubmitting ? t('onboarding.creating') : t('onboarding.createBusiness')}
                  </Button>
                )}
              </div>
            </form>
          </Card>

          <div className="space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t('onboarding.preview')}
            </p>
            <Card className="overflow-hidden">
              <div className="p-5 text-white" style={{ backgroundColor: values.brandColor || '#4f46e5' }}>
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-white/20 text-lg font-bold backdrop-blur">
                    {(values.name || 'B').charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{values.name || t('onboarding.businessName')}</p>
                    <p className="truncate text-[11px] opacity-80">
                      {values.category || t('onboarding.categoryPlaceholder')}
                    </p>
                  </div>
                </div>
                <p className="mt-4 border-t border-white/20 pt-3 text-[10px] font-semibold uppercase tracking-widest opacity-70">
                  Tax Invoice
                </p>
                <p className="mt-1 font-mono text-sm font-bold">{values.invoicePrefix || 'INV'}-0001</p>
              </div>
              <div className="space-y-2.5 p-4 text-[11px]">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">{t('common.city')}</span>
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">{values.city || '—'}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">{t('common.phone')}</span>
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">{values.phone || '—'}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">{t('common.gstin')}</span>
                  <span className="truncate font-mono text-[10px] font-medium text-slate-700 dark:text-slate-200">
                    {values.gstin || '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">{t('common.upiId')}</span>
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">{values.upiId || '—'}</span>
                </div>
                <div className="flex justify-between gap-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Globe2 className="size-3" aria-hidden />
                    {t('settings.publicCatalogue')}
                  </span>
                  <span className={cn('font-semibold', values.catalogueEnabled && planCatalogue ? 'text-emerald-600' : 'text-slate-400')}>
                    {values.catalogueEnabled && planCatalogue ? 'ON' : 'OFF'}
                  </span>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">{t('common.plan')}</p>
                <Badge tone="brand">{plan?.name ?? 'Free'}</Badge>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                {t('landing.pricingNote')}
              </p>
              <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400">
                <Sparkles className="size-3" aria-hidden />
                {isDemoMode ? t('common.demoMode') : t('settings.manualNote')}
              </div>
            </Card>
            {isSubmitting && (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                {t('onboarding.creating')}
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
