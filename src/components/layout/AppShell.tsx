import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { isDemoMode } from '@/data'
import { cn, formatDate, whatsappLink } from '@/lib/utils'
import { WHATSAPP_SUPPORT_NUMBER } from '@/config/constants'
import { Avatar, Badge, Button } from '@/components/ui'
import { Logo } from './Logo'
import { LanguageToggle, ThemeToggle } from './Preferences'

const SIDEBAR_KEY = 'localpilot_sidebar_collapsed'

interface NavItem {
  to: string
  labelKey: string
  icon: LucideIcon
  end?: boolean
  ownerOnly?: boolean
  locked?: boolean
}

function useClickOutside(onOutside: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onOutside()
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOutside()
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', key)
    }
  }, [onOutside])
  return ref
}

export function AppShell() {
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const { profile, business, membership, plan, isOwner, isSuperAdmin, signOut } = useAuth()
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === '1'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const userMenuRef = useClickOutside(() => setUserMenu(false))

  const isAdminArea = location.pathname.startsWith('/admin')
  const hideFinancials = membership?.role === 'staff'

  useEffect(() => {
    setMobileOpen(false)
    setUserMenu(false)
  }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, value ? '0' : '1')
      } catch {
        // ignore
      }
      return !value
    })
  }

  const businessNav: NavItem[] = [
    { to: '/app', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
    { to: '/app/customers', labelKey: 'nav.customers', icon: Users },
    { to: '/app/orders', labelKey: 'nav.orders', icon: ShoppingBag },
    { to: '/app/products', labelKey: 'nav.products', icon: Package },
    { to: '/app/invoices', labelKey: 'nav.invoices', icon: FileText },
    { to: '/app/payments', labelKey: 'nav.payments', icon: Wallet },
    ...(!hideFinancials
      ? [
          {
            to: '/app/expenses',
            labelKey: 'nav.expenses',
            icon: Receipt,
            ownerOnly: true,
            locked: !plan?.expensesEnabled,
          } satisfies NavItem,
          {
            to: '/app/reports',
            labelKey: 'nav.reports',
            icon: BarChart3,
            ownerOnly: true,
            locked: !plan?.expensesEnabled,
          } satisfies NavItem,
        ]
      : []),
    { to: '/app/settings', labelKey: 'nav.settings', icon: Settings },
  ]

  const adminNav: NavItem[] = [
    { to: '/admin', labelKey: 'admin.title', icon: LayoutDashboard, end: true },
    { to: '/admin/businesses', labelKey: 'nav.businesses', icon: Building2 },
    { to: '/admin/requests', labelKey: 'nav.requests', icon: ClipboardCheck },
    { to: '/admin/plans', labelKey: 'nav.plans', icon: CreditCard },
  ]

  const items = isAdminArea ? adminNav : businessNav

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
      toast.success(t('auth.loggedOut'))
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.somethingWrong'))
    } finally {
      setSigningOut(false)
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-16 items-center border-b border-slate-200 px-4 dark:border-slate-800', collapsed && 'lg:justify-center lg:px-2')}>
        <Logo showText={!collapsed} className={cn(collapsed && 'lg:[&>span:first-child]:size-9')} />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          aria-label={t('a11y.closeMenu')}
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {!isAdminArea && business && (
          <div className={cn('rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/60', collapsed && 'lg:flex lg:justify-center lg:border-0 lg:bg-transparent lg:p-0 dark:lg:bg-transparent')}>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-600/10 text-sm font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                {business.name.charAt(0).toUpperCase()}
              </span>
              <div className={cn('min-w-0', collapsed && 'lg:hidden')}>
                <p className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                  {business.name}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {plan?.name} · {membership?.role === 'owner' ? t('role.owner') : t('role.staff')}
                </p>
              </div>
            </div>
          </div>
        )}

        {isAdminArea && (
          <div className={cn('rounded-xl border border-brand-200 bg-brand-50/60 p-3 dark:border-brand-500/20 dark:bg-brand-500/5', collapsed && 'lg:hidden')}>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">
              <ShieldCheck className="size-3.5" aria-hidden />
              {t('nav.platform')}
            </p>
            <p className="mt-1 text-xs text-brand-800/80 dark:text-brand-200/80">{t('admin.subtitle')}</p>
          </div>
        )}

        <nav aria-label={isAdminArea ? 'Admin' : 'Workspace'}>
          {!collapsed && (
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
              {isAdminArea ? t('nav.platform') : t('nav.workspace')}
            </p>
          )}
          <ul className="space-y-0.5">
            {items.map((item) => {
              const hide = item.ownerOnly && !isOwner
              if (hide) return null
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    title={collapsed ? t(item.labelKey) : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors',
                        collapsed && 'lg:justify-center lg:px-2',
                        isActive
                          ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
                      )
                    }
                  >
                    <Icon className="size-[18px] shrink-0" aria-hidden />
                    <span className={cn('truncate', collapsed && 'lg:hidden')}>{t(item.labelKey)}</span>
                    {item.locked && !collapsed && (
                      <Lock className="ml-auto size-3.5 text-slate-400" aria-label={t('common.locked')} />
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        {!isAdminArea && business && plan && !collapsed && (
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                {t('common.plan')}: {plan.name}
              </p>
              <Link
                to="/app/settings?tab=subscription"
                className="text-[11px] font-semibold text-brand-600 hover:underline dark:text-brand-400"
              >
                {plan.priceInr > 0 ? t('common.upgrade') : t('common.view')}
              </Link>
            </div>
            <div className="mt-2 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <p className="flex justify-between">
                <span>{t('settings.usageCustomers')}</span>
                <span>{plan.maxCustomers.toLocaleString('en-IN')}</span>
              </p>
              <p className="flex justify-between">
                <span>{t('settings.usageProducts')}</span>
                <span>{plan.maxProducts.toLocaleString('en-IN')}</span>
              </p>
              <p className="flex justify-between">
                <span>{t('settings.usageStaff')}</span>
                <span>{plan.maxStaff}</span>
              </p>
            </div>
            <Link to="/app/settings?tab=subscription">
              <Button size="sm" variant="outline" fullWidth className="mt-3">
                {t('common.subscription')}
              </Button>
            </Link>
          </div>
        )}

        {isSuperAdmin && !isAdminArea && (
          <Link
            to="/admin"
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-medium text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-500/10',
              collapsed && 'lg:justify-center lg:px-2',
            )}
            title={collapsed ? t('nav.admin') : undefined}
          >
            <ShieldCheck className="size-[18px] shrink-0" aria-hidden />
            <span className={cn(collapsed && 'lg:hidden')}>{t('nav.admin')}</span>
          </Link>
        )}
        {isSuperAdmin && isAdminArea && business && (
          <Link
            to="/app"
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800',
              collapsed && 'lg:justify-center lg:px-2',
            )}
            title={collapsed ? t('nav.workspace') : undefined}
          >
            <LayoutDashboard className="size-[18px] shrink-0" aria-hidden />
            <span className={cn(collapsed && 'lg:hidden')}>{t('nav.workspace')}</span>
          </Link>
        )}
      </div>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <a
          href={whatsappLink(WHATSAPP_SUPPORT_NUMBER, 'Hi LocalPilot! I need help.')}
          target="_blank"
          rel="noreferrer"
          className={cn(
            'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
            collapsed && 'lg:justify-center lg:px-2',
          )}
          title={collapsed ? t('landing.contactWhatsapp') : undefined}
        >
          <HelpCircle className="size-4 shrink-0" aria-hidden />
          <span className={cn(collapsed && 'lg:hidden')}>{t('landing.contactWhatsapp')}</span>
        </a>
        <button
          type="button"
          onClick={toggleCollapsed}
          className="mt-1 hidden w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[12px] font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:flex dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label={collapsed ? t('a11y.expandSidebar') : t('a11y.collapseSidebar')}
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          <span className={cn(collapsed && 'lg:hidden')}>{t('a11y.collapseSidebar')}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-950">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[264px] border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-950',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'lg:w-20 lg:translate-x-0' : 'lg:w-[264px] lg:translate-x-0',
        )}
        aria-label="Sidebar"
      >
        {sidebarContent}
      </aside>

      <div className={cn('flex min-h-dvh flex-col transition-[padding]', collapsed ? 'lg:pl-20' : 'lg:pl-[264px]')}>
        {isDemoMode && (
          <div className="border-b border-amber-200/70 bg-amber-50 px-4 py-1.5 text-center text-[11px] font-medium text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/5 dark:text-amber-200">
            <span className="mr-1.5 inline-block size-1.5 rounded-full bg-amber-500 align-middle" aria-hidden />
            {t('common.demoNotice')}
          </div>
        )}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/90">
          <div className="flex h-16 items-center gap-2 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={t('a11y.openMenu')}
            >
              <Menu className="size-5" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {isAdminArea ? t('admin.title') : business?.name ?? t('nav.workspace')}
              </p>
              <p className="hidden truncate text-[11px] text-slate-500 sm:block dark:text-slate-400">
                {isAdminArea
                  ? t('admin.subtitle')
                  : isDemoMode
                    ? t('common.demoMode')
                    : plan
                      ? `${plan.name} · ${business?.city ?? ''}`
                      : ''}
              </p>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1">
              {!isAdminArea && business && (
                <Link to="/app/orders/new" className="mr-1 hidden sm:block">
                  <Button size="sm" leftIcon={<Plus className="size-4" aria-hidden />}>
                    {t('dashboard.newOrder')}
                  </Button>
                </Link>
              )}
              {isAdminArea && (
                <Link to="/admin/requests" className="mr-1 hidden sm:block">
                  <Button size="sm" variant="outline" leftIcon={<ClipboardCheck className="size-4" aria-hidden />}>
                    {t('nav.requests')}
                  </Button>
                </Link>
              )}
              <LanguageToggle className="hidden sm:inline-flex" />
              <ThemeToggle />

              <div className="relative ml-1" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenu((open) => !open)}
                  className="flex items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={t('a11y.userMenu')}
                  aria-expanded={userMenu}
                >
                  <Avatar name={profile?.fullName ?? ''} src={profile?.avatarUrl} size="sm" />
                </button>
                {userMenu && (
                  <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {profile?.fullName}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {profile?.email}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {profile?.isSuperAdmin && <Badge tone="violet">{t('role.super_admin')}</Badge>}
                        {membership && (
                          <Badge tone={membership.role === 'owner' ? 'brand' : 'slate'}>
                            {t(membership.role === 'owner' ? 'role.owner' : 'role.staff')}
                          </Badge>
                        )}
                        {isDemoMode && <Badge tone="amber">{t('common.demoMode')}</Badge>}
                      </div>
                    </div>
                    <div className="p-1.5">
                      <Link
                        to="/app/settings?tab=profile"
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Users className="size-4" aria-hidden />
                        {t('nav.profile')}
                      </Link>
                      <Link
                        to="/app/settings?tab=subscription"
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <CreditCard className="size-4" aria-hidden />
                        {t('nav.subscription')}
                      </Link>
                      {profile?.isSuperAdmin && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <ShieldCheck className="size-4" aria-hidden />
                          {t('nav.admin')}
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      >
                        <LogOut className="size-4" aria-hidden />
                        {t('common.logout')}
                      </button>
                    </div>
                    {business?.subscriptionEndsAt && (
                      <p className="border-t border-slate-100 px-4 py-2 text-[10px] text-slate-400 dark:border-slate-800">
                        {t('settings.planActiveUntil', {
                          date: formatDate(business.subscriptionEndsAt, i18n.language),
                        })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
