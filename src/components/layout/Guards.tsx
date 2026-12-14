import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/contexts/AuthContext'
import { Button, Spinner } from '@/components/ui'
import { Logo } from './Logo'

export function FullPageLoader({ label }: { label?: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 dark:bg-slate-950">
      <Logo />
      <Spinner className="size-6" />
      <p className="text-xs text-slate-500 dark:text-slate-400">{label ?? t('common.loading')}</p>
    </div>
  )
}

function WorkspaceError() {
  const { t } = useTranslation()
  const { refresh } = useAuth()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
        <ShieldAlert className="size-7" aria-hidden />
      </span>
      <h1 className="text-lg font-semibold text-slate-900 dark:text-white">{t('common.somethingWrong')}</h1>
      <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{t('errors.loadFailed')}</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => void refresh()}>
          {t('common.retry')}
        </Button>
        <Link to="/login">
          <Button>{t('auth.signIn')}</Button>
        </Link>
      </div>
    </div>
  )
}

export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader />
  if (status === 'error') return <WorkspaceError />
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return <Outlet />
}

export function RequireBusiness() {
  const { status, business, membership, isSuperAdmin } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader />
  if (status === 'error') return <WorkspaceError />
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (!business || !membership) {
    return <Navigate to={isSuperAdmin ? '/admin' : '/onboarding'} replace />
  }
  return <Outlet />
}

export function RequireAdmin() {
  const { status, isSuperAdmin, business } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader />
  if (status === 'error') return <WorkspaceError />
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (!isSuperAdmin) {
    return <Navigate to={business ? '/app' : '/onboarding'} replace />
  }
  return <Outlet />
}

export function RequireOnboarding() {
  const { status, business, isSuperAdmin } = useAuth()
  if (status === 'loading') return <FullPageLoader />
  if (status === 'error') return <WorkspaceError />
  if (status === 'unauthenticated') return <Navigate to="/login" replace />
  if (business) return <Navigate to={isSuperAdmin ? '/admin' : '/app'} replace />
  return <Outlet />
}

export function PublicOnly() {
  const { status, business, isSuperAdmin } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader />
  if (status === 'authenticated') {
    const next = new URLSearchParams(location.search).get('next')
    if (next?.startsWith('/')) return <Navigate to={next} replace />
    return <Navigate to={business ? '/app' : isSuperAdmin ? '/admin' : '/onboarding'} replace />
  }
  return <Outlet />
}
