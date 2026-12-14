import { Link } from 'react-router-dom'
import { ArrowLeft, Compass, LayoutDashboard } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/contexts/AuthContext'
import { useDocumentTitle } from '@/hooks'
import { Button, Card } from '@/components/ui'
import { Logo } from '@/components/layout/Logo'

export default function NotFoundPage() {
  const { t } = useTranslation()
  const { status, business, isSuperAdmin } = useAuth()
  useDocumentTitle(t('common.notFound'))

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <Logo size="lg" />
      <Card className="w-full max-w-lg p-8 text-center">
        <span className="mx-auto inline-flex size-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
          <Compass className="size-8" aria-hidden />
        </span>
        <p className="mt-5 font-display text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
          404
        </p>
        <h1 className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
          {t('common.notFound')}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
          {t('errors.notFound')}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to="/">
            <Button variant="outline" leftIcon={<ArrowLeft className="size-4" aria-hidden />}>
              {t('catalogue.backHome')}
            </Button>
          </Link>
          {status === 'authenticated' && (
            <Link to={business ? '/app' : isSuperAdmin ? '/admin' : '/onboarding'}>
              <Button leftIcon={<LayoutDashboard className="size-4" aria-hidden />}>
                {t('nav.dashboard')}
              </Button>
            </Link>
          )}
        </div>
      </Card>
    </div>
  )
}
