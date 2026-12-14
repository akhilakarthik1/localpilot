import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, CheckCircle2, KeyRound, Mail, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { authService } from '@/data/authService'
import { dataRepo, isDemoMode } from '@/data'
import { forgotPasswordSchema, resetPasswordSchema } from '@/lib/validators'
import { useDocumentTitle } from '@/hooks'
import { Button, Card, Field, Input, Spinner } from '@/components/ui'
import { getErrorMessage } from '@/lib/utils'

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.forgotTitle'))
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await authService.sendPasswordReset(values.email)
      setSent(true)
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  })

  if (isDemoMode) {
    return (
      <div>
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
          <ShieldAlert className="size-5" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{t('auth.forgotTitle')}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {t('auth.resetUnavailableDemo')}
        </p>
        <Link to="/login" className="mt-6 inline-block">
          <Button variant="outline">{t('auth.backToLogin')}</Button>
        </Link>
      </div>
    )
  }

  if (sent) {
    return (
      <div className="text-center">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <Mail className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{t('auth.checkEmailTitle')}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{t('auth.resetSent')}</p>
        <Link to="/login" className="mt-6 inline-block">
          <Button variant="outline">{t('auth.backToLogin')}</Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        <KeyRound className="size-5" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{t('auth.forgotTitle')}</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('auth.forgotSubtitle')}</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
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
        {formError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {formError}
          </p>
        )}
        <Button type="submit" fullWidth isLoading={isSubmitting}>
          {isSubmitting ? t('auth.sending') : t('auth.sendReset')}
        </Button>
      </form>
      <Link to="/login" className="mt-4 block text-center text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
        {t('auth.backToLogin')}
      </Link>
    </div>
  )
}

export function ResetPasswordPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.resetTitle'))
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string; confirmPassword: string }>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await authService.updatePassword(values.password)
      toast.success(t('auth.passwordUpdated'))
      navigate('/login', { replace: true })
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  })

  if (isDemoMode) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('auth.resetTitle')}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {t('auth.resetUnavailableDemo')}
        </p>
        <Link to="/login" className="mt-6 inline-block">
          <Button variant="outline">{t('auth.backToLogin')}</Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        <KeyRound className="size-5" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{t('auth.resetTitle')}</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <Field label={t('auth.password')} htmlFor="password" error={errors.password?.message} hint={t('auth.passwordHint')} required>
          <Input id="password" type="password" autoComplete="new-password" aria-invalid={Boolean(errors.password)} {...register('password')} />
        </Field>
        <Field label={t('auth.confirmPassword')} htmlFor="confirmPassword" error={errors.confirmPassword?.message} required>
          <Input id="confirmPassword" type="password" autoComplete="new-password" aria-invalid={Boolean(errors.confirmPassword)} {...register('confirmPassword')} />
        </Field>
        {formError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {formError}
          </p>
        )}
        <Button type="submit" fullWidth isLoading={isSubmitting}>
          {t('auth.updatePassword')}
        </Button>
      </form>
    </div>
  )
}

export function AuthCallbackPage() {
  const { t } = useTranslation()
  const { status } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (status === 'authenticated') {
      navigate('/app', { replace: true })
      return
    }
    if (status === 'unauthenticated') {
      const timer = window.setTimeout(() => navigate('/login', { replace: true }), 1200)
      return () => window.clearTimeout(timer)
    }
  }, [status, navigate])

  return (
    <div className="py-10 text-center">
      <Spinner className="mx-auto size-8" />
      <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">{t('auth.callbackTitle')}</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('auth.callbackBody')}</p>
    </div>
  )
}

export function JoinPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.joinTitle'))
  const { token } = useParams<{ token: string }>()
  const { status, profile, business, refresh } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [joined, setJoined] = useState(false)

  const join = async () => {
    if (!token) return
    setJoining(true)
    setError(null)
    try {
      await dataRepo.acceptInvite(token)
      await refresh()
      setJoined(true)
      toast.success(t('toast.inviteAccepted'))
      window.setTimeout(() => navigate('/app', { replace: true }), 600)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setJoining(false)
    }
  }

  if (joined) {
    return (
      <div className="text-center">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <CheckCircle2 className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{t('toast.inviteAccepted')}</h1>
        <Link to="/app" className="mt-5 inline-block">
          <Button>{t('nav.dashboard')}</Button>
        </Link>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div className="py-12 text-center">
        <Spinner className="mx-auto size-8" />
      </div>
    )
  }

  if (status !== 'authenticated') {
    const next = encodeURIComponent(location.pathname)
    return (
      <Card className="p-6 text-center">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
          <Users className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{t('auth.joinTitle')}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{t('auth.joinNeedLogin')}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Link to={`/register?next=${next}`}>
            <Button fullWidth rightIcon={<ArrowRight className="size-4" aria-hidden />}>
              {t('auth.createAccount')}
            </Button>
          </Link>
          <Link to={`/login?next=${next}`}>
            <Button variant="outline" fullWidth>
              {t('auth.signIn')}
            </Button>
          </Link>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="size-3.5" aria-hidden />
          {t('landing.footerSecurity')}
        </p>
      </Card>
    )
  }

  if (business) {
    return (
      <Card className="p-6 text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t('errors.alreadyMember')}</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {profile?.email} · {business.name}
        </p>
        <Link to="/app" className="mt-5 inline-block">
          <Button>{t('nav.dashboard')}</Button>
        </Link>
      </Card>
    )
  }

  return (
    <Card className="p-6 text-center">
      <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        <Users className="size-7" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{t('auth.joinTitle')}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{t('auth.joinSubtitle')}</p>
      <p className="mt-1 text-xs text-slate-400">{profile?.email}</p>
      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
          {error}
        </p>
      )}
      <Button fullWidth className="mt-5" onClick={join} isLoading={joining}>
        {joining ? t('auth.joining') : t('auth.joinCta')}
      </Button>
      <Link to="/app" className="mt-3 block text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200">
        {t('common.cancel')}
      </Link>
    </Card>
  )
}
