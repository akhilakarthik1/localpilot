import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, KeyRound, Mail, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data/demoDb'
import { isDemoMode } from '@/data'
import { loginSchema, registerSchema, type LoginValues } from '@/lib/validators'
import { useDocumentTitle } from '@/hooks'
import { Button, Field, Input } from '@/components/ui'
import { getErrorMessage } from '@/lib/utils'

function PasswordField({
  id,
  label,
  error,
  registration,
  autoComplete,
  hint,
}: {
  id: string
  label: string
  error?: string
  registration: UseFormRegisterReturn
  autoComplete: string
  hint?: string
}) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint} required>
      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          className="pr-11"
          aria-invalid={Boolean(error)}
          {...registration}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </Field>
  )
}

export function LoginPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.signIn'))
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
  const nextParam = new URLSearchParams(location.search).get('next')
  const next = nextParam?.startsWith('/') ? nextParam : from

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await signIn(values.email, values.password)
      toast.success(t('auth.welcomeBack', { name: values.email.split('@')[0] }))
      navigate(next ?? '/app', { replace: true })
    } catch (error) {
      const message = getErrorMessage(error)
      setFormError(
        message.toLowerCase().includes('password') ? t('auth.signInError') : message,
      )
    }
  })

  const fillDemo = (email: string) => {
    setValue('email', email, { shouldValidate: true })
    setValue('password', DEMO_PASSWORD, { shouldValidate: true })
  }

  return (
    <div>
      <div className="mb-7">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('auth.loginTitle')}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('auth.loginSubtitle')}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label={t('auth.email')} htmlFor="email" error={errors.email?.message} required>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="pl-10"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
          </div>
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
              {t('auth.password')}
            </label>
            <Link to="/forgot-password" className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
              {t('auth.forgot')}
            </Link>
          </div>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className="pl-10"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
            />
          </div>
          {errors.password?.message && (
            <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
              {errors.password.message}
            </p>
          )}
        </div>

        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {formError}
          </div>
        )}

        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
          {isSubmitting ? t('auth.signingIn') : t('auth.signIn')}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
          {t('auth.createAccount')}
        </Link>
      </p>

      {isDemoMode && (
        <div className="mt-7 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
            <ShieldCheck className="size-3.5" aria-hidden />
            {t('auth.demoTitle')}
          </p>
          <p className="mt-1 text-[11px] leading-5 text-amber-800/80 dark:text-amber-200/70">
            {t('auth.demoSubtitle')}
          </p>
          <div className="mt-2.5 grid gap-1.5">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemo(account.email)}
                className="flex items-center justify-between gap-3 rounded-lg border border-amber-200/80 bg-white px-2.5 py-2 text-left transition-colors hover:border-amber-400 hover:bg-amber-50 dark:border-amber-500/20 dark:bg-slate-900 dark:hover:bg-amber-500/10"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                    {t(account.labelKey)}
                  </span>
                  <span className="block truncate text-[10px] text-slate-500 dark:text-slate-400">
                    {account.email}
                  </span>
                </span>
                <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  {t('auth.fill')}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-amber-800/70 dark:text-amber-200/60">
            {t('auth.password')}: <span className="font-mono font-semibold">{DEMO_PASSWORD}</span>
          </p>
        </div>
      )}
    </div>
  )
}

export function RegisterPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.createAccount'))
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const nextParam = new URLSearchParams(location.search).get('next')
  const next = nextParam?.startsWith('/') ? nextParam : '/onboarding'
  const [formError, setFormError] = useState<string | null>(null)
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{
    fullName: string
    email: string
    phone: string
    password: string
    confirmPassword: string
  }>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '', confirmPassword: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const result = await signUp(values)
      if (result.needsEmailConfirmation) {
        setVerifyEmail(values.email)
        return
      }
      toast.success(t('auth.accountCreated'))
      navigate(next, { replace: true })
    } catch (error) {
      const message = getErrorMessage(error)
      setFormError(
        /already|exists|registered/i.test(message) ? t('auth.emailTaken') : message || t('auth.signUpError'),
      )
    }
  })

  if (verifyEmail) {
    return (
      <div className="text-center">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <Mail className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{t('auth.checkEmailTitle')}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {t('auth.checkEmailBody', { email: verifyEmail })}
        </p>
        <Link to="/login" className="mt-6 inline-block">
          <Button variant="outline">{t('auth.backToLogin')}</Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
          <UserRound className="size-5" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('auth.registerTitle')}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('auth.registerSubtitle')}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
        <Field label={t('auth.fullName')} htmlFor="fullName" error={errors.fullName?.message} required>
          <Input
            id="fullName"
            autoComplete="name"
            placeholder="Ravi Kumar"
            aria-invalid={Boolean(errors.fullName)}
            {...register('fullName')}
          />
        </Field>
        <Field label={t('auth.email')} htmlFor="email" error={errors.email?.message} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </Field>
        <Field label={t('auth.phone')} htmlFor="phone" error={errors.phone?.message}>
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            aria-invalid={Boolean(errors.phone)}
            {...register('phone')}
          />
        </Field>
        <PasswordField
          id="password"
          label={t('auth.password')}
          error={errors.password?.message}
          registration={register('password')}
          autoComplete="new-password"
          hint={t('auth.passwordHint')}
        />
        <PasswordField
          id="confirmPassword"
          label={t('auth.confirmPassword')}
          error={errors.confirmPassword?.message}
          registration={register('confirmPassword')}
          autoComplete="new-password"
        />

        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {formError}
          </div>
        )}

        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
          {isSubmitting ? t('auth.creating') : t('auth.createAccountCta')}
        </Button>
        <p className="text-center text-[11px] leading-5 text-slate-400 dark:text-slate-500">
          {t('auth.termsNote')}
        </p>
      </form>

      <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
          {t('auth.signInLink')}
        </Link>
      </p>
    </div>
  )
}
