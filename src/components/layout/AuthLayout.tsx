import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { ArrowLeft, BarChart3, CheckCircle2, ReceiptIndianRupee, ShieldCheck, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Logo } from './Logo'
import { LanguageToggle, ThemeToggle } from './Preferences'
import { isDemoMode } from '@/data'

const highlights = [
  { key: 'landing.feature3Title', icon: ReceiptIndianRupee },
  { key: 'landing.feature2Title', icon: Users },
  { key: 'landing.feature6Title', icon: BarChart3 },
] as const

export function AuthLayout({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-dvh bg-white dark:bg-slate-950">
      <aside className="relative hidden w-[44%] max-w-xl overflow-hidden bg-slate-950 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.35),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(139,92,246,0.28),transparent_45%)]" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
          <Logo to="/" className="[&_span]:text-white" />
          <div>
            <h2 className="max-w-md text-3xl font-bold leading-tight text-white xl:text-4xl">
              {t('landing.heroTitleA')}{' '}
              <span className="bg-gradient-to-r from-brand-300 to-violet-300 bg-clip-text text-transparent">
                {t('landing.heroTitleB')}
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">{t('landing.heroSubtitle')}</p>
            <ul className="mt-8 space-y-4">
              {highlights.map(({ key, icon: Icon }) => (
                <li key={key} className="flex items-center gap-3 text-sm text-slate-200">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                    <Icon className="size-4 text-brand-300" aria-hidden />
                  </span>
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <p className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="size-4" aria-hidden />
              {t('landing.footerSecurity')}
            </p>
            <p className="mt-1.5 text-xs leading-5 text-slate-400">
              {t('landing.faq4A')}
            </p>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {isDemoMode && (
          <div className="bg-amber-500/15 px-4 py-2 text-center text-[11px] font-medium text-amber-900 dark:text-amber-200">
            {t('common.demoNotice')}
          </div>
        )}
        <header className="flex items-center justify-between px-4 py-4 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 pt-2 sm:px-8">
          <div className="w-full max-w-md">{children ?? <Outlet />}</div>
        </div>
        <footer className="flex items-center justify-between px-4 py-5 text-xs text-slate-400 sm:px-8">
          <Link to="/" className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-300">
            <ArrowLeft className="size-3.5" aria-hidden />
            {t('nav.home')}
          </Link>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="size-3.5 text-emerald-500" aria-hidden />
            {t('landing.noCard')}
          </span>
        </footer>
      </div>
    </div>
  )
}
