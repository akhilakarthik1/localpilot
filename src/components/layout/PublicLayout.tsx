import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, MessageCircle, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Logo } from './Logo'
import { LanguageToggle, ThemeToggle } from './Preferences'
import { Button } from '@/components/ui'
import { isDemoMode } from '@/data'
import { SUPPORT_EMAIL, WHATSAPP_SUPPORT_NUMBER } from '@/config/constants'
import { whatsappLink, cn } from '@/lib/utils'

function useHashScroll() {
  const location = useLocation()
  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      return
    }
    const id = location.hash.replace('#', '')
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [location.pathname, location.hash])
}

function DemoStrip() {
  const { t } = useTranslation()
  if (!isDemoMode) return null
  return (
    <div className="bg-amber-500/15 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center text-[11px] font-medium sm:text-xs">
        <span className="inline-flex size-1.5 rounded-full bg-amber-500" aria-hidden />
        {t('common.demoNotice')}
      </div>
    </div>
  )
}

export function PublicLayout({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  useHashScroll()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.hash])

  const navLinks = [
    { href: '/#features', label: t('landing.featuresTitle') },
    { href: '/#how-it-works', label: t('landing.howTitle') },
    { href: '/#pricing', label: t('landing.pricingTitle') },
    { href: '/#faq', label: t('landing.faqTitle') },
  ]

  return (
    <div className="flex min-h-dvh flex-col bg-white dark:bg-slate-950">
      <DemoStrip />
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-1.5 lg:flex">
            <LanguageToggle />
            <ThemeToggle />
            <Link to="/login">
              <Button variant="ghost" size="sm">
                {t('auth.signIn')}
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm" rightIcon={<span aria-hidden>→</span>}>
                {t('landing.ctaStart')}
              </Button>
            </Link>
          </div>
          <div className="flex items-center gap-1 lg:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={menuOpen ? t('a11y.closeMenu') : t('a11y.openMenu')}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden dark:border-slate-800 dark:bg-slate-950">
            <nav className="space-y-1" aria-label="Mobile">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-4 flex gap-2">
              <Link to="/login" className="flex-1">
                <Button variant="outline" fullWidth>
                  {t('auth.signIn')}
                </Button>
              </Link>
              <Link to="/register" className="flex-1">
                <Button fullWidth>{t('landing.ctaStart')}</Button>
              </Link>
            </div>
          </div>
        )}
      </header>
      <main className="flex-1">{children ?? <Outlet />}</main>
      <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.3fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm leading-6 text-slate-500 dark:text-slate-400">
              {t('landing.footerTagline')}
            </p>
            <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
              {t('landing.footerSecurity')}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('landing.footerProduct')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/#features" className="text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400">
                  {t('landing.featuresTitle')}
                </Link>
              </li>
              <li>
                <Link to="/#pricing" className="text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400">
                  {t('landing.pricingTitle')}
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400">
                  {t('landing.faqTitle')}
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400">
                  {t('landing.ctaStart')}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('landing.footerCompany')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/#how-it-works" className="text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400">
                  {t('landing.howTitle')}
                </Link>
              </li>
              <li>
                <Link to="/#contact" className="text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400">
                  {t('landing.contactTitle')}
                </Link>
              </li>
              <li className="text-slate-500 dark:text-slate-400">{t('landing.contactHours')}</li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('landing.footerContact')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a
                  href={whatsappLink(WHATSAPP_SUPPORT_NUMBER, 'Hi LocalPilot! I have a question.')}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-600 hover:text-emerald-600 dark:text-slate-300 dark:hover:text-emerald-400"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  WhatsApp
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="text-slate-600 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400"
                >
                  {SUPPORT_EMAIL}
                </a>
              </li>
            </ul>
            <div className="mt-4">
              <LanguageToggle className={cn('-ml-2.5')} />
            </div>
          </div>
        </div>
        <div className="border-t border-slate-200 py-5 dark:border-slate-800">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-500">
            <p>{t('landing.footerRights', { year: new Date().getFullYear() })}</p>
            <p className="flex items-center gap-3">
              <NavLink to="/login" className="hover:text-slate-700 dark:hover:text-slate-300">
                {t('auth.signIn')}
              </NavLink>
              <span aria-hidden>·</span>
              <span>₹ INR</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
