import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Check,
  ChevronDown,
  FileText,
  Globe2,
  Languages,
  LayoutDashboard,
  MessageCircle,
  Package,
  PiggyBank,
  ReceiptIndianRupee,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  Wallet,
  Zap,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { Badge, Button, Card } from '@/components/ui'
import { FALLBACK_PLANS } from '@/config/plans'
import { SUPPORT_EMAIL, WHATSAPP_SUPPORT_NUMBER } from '@/config/constants'
import { dataRepo } from '@/data'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { cn, formatINR, whatsappLink } from '@/lib/utils'
import type { Plan } from '@/types'

const features = [
  { title: 'landing.feature1Title', desc: 'landing.feature1Desc', icon: LayoutDashboard, tone: 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400' },
  { title: 'landing.feature2Title', desc: 'landing.feature2Desc', icon: Users, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400' },
  { title: 'landing.feature3Title', desc: 'landing.feature3Desc', icon: ShoppingBag, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400' },
  { title: 'landing.feature4Title', desc: 'landing.feature4Desc', icon: FileText, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400' },
  { title: 'landing.feature5Title', desc: 'landing.feature5Desc', icon: Wallet, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' },
  { title: 'landing.feature6Title', desc: 'landing.feature6Desc', icon: PiggyBank, tone: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400' },
  { title: 'landing.feature7Title', desc: 'landing.feature7Desc', icon: MessageCircle, tone: 'bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400' },
  { title: 'landing.feature8Title', desc: 'landing.feature8Desc', icon: Globe2, tone: 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400' },
] as const

function useLandingPlans(): Plan[] {
  const { data } = useAsyncData(() => dataRepo.getPlans(), [])
  return data?.length ? data : FALLBACK_PLANS
}

function HeroPreview() {
  const { t } = useTranslation()
  const bars = [42, 66, 51, 78, 62, 88, 74, 96, 82, 91, 86, 100]
  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-r from-brand-500/15 via-violet-500/10 to-amber-400/10 blur-2xl" aria-hidden />
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-950/10 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <span className="size-2.5 rounded-full bg-rose-400" />
          <span className="size-2.5 rounded-full bg-amber-400" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 flex-1 rounded-md bg-slate-100 px-3 py-1 text-[10px] text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            app.localpilot.in/app
          </span>
          <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline dark:bg-emerald-500/10 dark:text-emerald-300">
            {t('common.demoBadge')}
          </span>
        </div>
        <div className="grid gap-3 p-3 sm:grid-cols-[150px_1fr] sm:p-4">
          <div className="hidden rounded-xl bg-slate-50 p-3 sm:block dark:bg-slate-950">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Store className="size-3.5" />
              </span>
              <span className="text-[10px] font-bold text-slate-900 dark:text-white">LocalPilot</span>
            </div>
            <div className="mt-4 space-y-1.5">
              {[LayoutDashboard, Users, ShoppingBag, FileText, Wallet].map((Icon, index) => (
                <div
                  key={index}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-2 py-1.5 text-[9px] font-medium',
                    index === 0
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                      : 'text-slate-400',
                  )}
                >
                  <Icon className="size-3" />
                  {['Dashboard', 'Customers', 'Orders', 'Invoices', 'Payments'][index]}
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-medium text-slate-400">Sri Lakshmi Sweets</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{t('dashboard.revenueMonth')}</p>
              </div>
              <span className="rounded-md bg-brand-600 px-2 py-1 text-[9px] font-semibold text-white">
                + {t('dashboard.newOrder')}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: t('dashboard.revenueMonth'), value: '₹1,24,850', tone: 'text-emerald-600' },
                { label: t('dashboard.ordersMonth'), value: '86', tone: 'text-brand-600' },
                { label: t('dashboard.outstandingTotal'), value: '₹18,400', tone: 'text-amber-600' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-slate-100 p-2 dark:border-slate-800">
                  <p className="text-[8px] text-slate-400">{stat.label}</p>
                  <p className={cn('mt-0.5 text-[11px] font-bold', stat.tone)}>{stat.value}</p>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
              <div className="flex items-end justify-between">
                <p className="text-[9px] font-semibold text-slate-500 dark:text-slate-400">
                  {t('dashboard.revenueExpenses')}
                </p>
                <p className="text-[8px] text-slate-400">{t('dashboard.last6Months')}</p>
              </div>
              <div className="mt-3 flex h-24 items-end gap-1.5">
                {bars.map((height, index) => (
                  <div key={index} className="flex flex-1 items-end gap-0.5">
                    <div
                      className="w-1/2 rounded-sm bg-brand-500/80"
                      style={{ height: `${height * 0.7}%` }}
                    />
                    <div
                      className="w-1/2 rounded-sm bg-rose-300/70 dark:bg-rose-500/30"
                      style={{ height: `${((height * 37) % 55) + 12}%` }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden grid-cols-2 gap-2 sm:grid">
              {[0, 1].map((item) => (
                <div key={item} className="rounded-lg border border-slate-100 p-2.5 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[8px] font-semibold text-slate-400">ORD-00{18 + item}</span>
                    <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[7px] font-bold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                      Paid
                    </span>
                  </div>
                  <p className="mt-1 text-[9px] font-semibold text-slate-700 dark:text-slate-200">
                    {['Sai Events & Caterers', 'Ramesh Gupta'][item]}
                  </p>
                  <p className="text-[8px] text-slate-400">₹{[24_500, 4_180][item].toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PlanCard({ plan, featured }: { plan: Plan; featured: boolean }) {
  const { t } = useTranslation()
  const rows = [
    { label: t('settings.usageCustomers'), value: plan.maxCustomers.toLocaleString('en-IN') },
    { label: t('settings.usageProducts'), value: plan.maxProducts.toLocaleString('en-IN') },
    { label: t('settings.usageStaff'), value: plan.maxStaff === 0 ? '—' : String(plan.maxStaff) },
    { label: t('nav.expenses'), value: plan.expensesEnabled },
    { label: t('settings.publicCatalogue'), value: plan.catalogueEnabled },
    { label: t('settings.branding'), value: plan.customBranding },
    { label: t('admin.featureSupport'), value: plan.prioritySupport },
  ]
  return (
    <Card
      className={cn(
        'relative flex flex-col p-6',
        featured && 'border-brand-300 shadow-lg shadow-brand-600/10 ring-1 ring-brand-300 dark:border-brand-500/40 dark:ring-brand-500/40',
      )}
    >
      {featured && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
          {t('landing.mostPopular')}
        </span>
      )}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{plan.name}</h3>
        {plan.id === 'free' && <Badge tone="emerald">{t('common.free')}</Badge>}
      </div>
      <p className="mt-1 min-h-8 text-xs text-slate-500 dark:text-slate-400">{plan.tagline}</p>
      <p className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        {plan.priceInr === 0 ? t('common.free') : formatINR(plan.priceInr)}
        {plan.priceInr > 0 && (
          <span className="text-sm font-medium text-slate-400">{t('common.perMonth')}</span>
        )}
      </p>
      <ul className="mt-5 flex-1 space-y-2.5 border-t border-slate-100 pt-5 text-[13px] dark:border-slate-800">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3">
            <span className="text-slate-600 dark:text-slate-400">{row.label}</span>
            {typeof row.value === 'boolean' ? (
              row.value ? (
                <Check className="size-4 text-emerald-500" aria-hidden />
              ) : (
                <span className="text-slate-300 dark:text-slate-600">—</span>
              )
            ) : (
              <span className="font-semibold text-slate-900 dark:text-white">{row.value}</span>
            )}
          </li>
        ))}
      </ul>
      <Link to="/register" className="mt-6">
        <Button
          fullWidth
          variant={featured ? 'primary' : 'outline'}
          rightIcon={<ArrowRight className="size-4" aria-hidden />}
        >
          {plan.priceInr === 0 ? t('landing.planCtaFree') : t('landing.planCtaPaid')}
        </Button>
      </Link>
    </Card>
  )
}

export default function LandingPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('landing.heroTitleA') + ' ' + t('landing.heroTitleB'))
  const plans = useLandingPlans()
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const faqs = Array.from({ length: 6 }, (_, index) => ({
    question: t(`landing.faq${index + 1}Q`),
    answer: t(`landing.faq${index + 1}A`),
  }))

  return (
    <PublicLayout>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_-10%,rgba(99,102,241,0.18),transparent_55%)] dark:bg-[radial-gradient(circle_at_50%_-10%,rgba(99,102,241,0.22),transparent_50%)]" />
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-[11px] font-semibold text-brand-700 shadow-sm dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
              <Sparkles className="size-3.5" aria-hidden />
              {t('landing.heroBadge')}
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              {t('landing.heroTitleA')}{' '}
              <span className="relative whitespace-nowrap">
                <span className="text-gradient">{t('landing.heroTitleB')}</span>
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
              {t('landing.heroSubtitle')}
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register" className="w-full sm:w-auto">
                <Button size="lg" fullWidth rightIcon={<ArrowRight className="size-4" aria-hidden />}>
                  {t('landing.ctaStart')}
                </Button>
              </Link>
              <Link to="/#pricing" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" fullWidth>
                  {t('landing.ctaPricing')}
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">{t('landing.noCard')}</p>
          </div>

          <div className="mt-12 sm:mt-16">
            <HeroPreview />
          </div>

          <div className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-4 sm:mt-14 sm:grid-cols-4">
            {[
              { value: '8+', label: t('landing.statModules') },
              { value: '2', label: t('landing.statLanguages') },
              { value: '₹0', label: t('landing.statPrice') },
              { value: '1', label: t('landing.feature8Title') },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-slate-100 bg-slate-50/60 py-20 dark:border-slate-800 dark:bg-slate-900/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="brand">{t('landing.featuresTitle')}</Badge>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {t('landing.featuresTitle')}
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              {t('landing.featuresSubtitle')}
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ title, desc, icon: Icon, tone }) => (
              <Card key={title} className="group p-5 transition-shadow hover:shadow-md">
                <span className={cn('inline-flex size-11 items-center justify-center rounded-xl', tone)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold text-slate-900 dark:text-white">{t(title)}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{t(desc)}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="violet">{t('landing.howTitle')}</Badge>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {t('landing.howTitle')}
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">{t('landing.howSubtitle')}</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { title: t('landing.how1Title'), desc: t('landing.how1Desc'), icon: Store },
              { title: t('landing.how2Title'), desc: t('landing.how2Desc'), icon: Package },
              { title: t('landing.how3Title'), desc: t('landing.how3Desc'), icon: MessageCircle },
            ].map((step, index) => (
              <div key={step.title} className="relative rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <span className="absolute right-5 top-5 font-display text-4xl font-bold text-slate-100 dark:text-slate-800">
                  0{index + 1}
                </span>
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="border-y border-slate-100 bg-slate-50/60 py-20 dark:border-slate-800 dark:bg-slate-900/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="emerald">{t('landing.pricingTitle')}</Badge>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {t('landing.pricingTitle')}
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">{t('landing.pricingSubtitle')}</p>
          </div>
          <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} featured={plan.id === 'growth'} />
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500">{t('landing.pricingNote')}</p>
        </div>
      </section>

      <section id="faq" className="py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {t('landing.faqTitle')}
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">{t('landing.faqSubtitle')}</p>
          </div>
          <div className="mt-10 space-y-2">
            {faqs.map((faq, index) => (
              <div key={faq.question} className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  aria-expanded={openFaq === index}
                >
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{faq.question}</span>
                  <ChevronDown
                    className={cn('size-4 shrink-0 text-slate-400 transition-transform', openFaq === index && 'rotate-180')}
                    aria-hidden
                  />
                </button>
                {openFaq === index && (
                  <p className="border-t border-slate-100 px-5 py-4 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    {faq.answer}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-12 text-center sm:px-12">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.4),transparent_40%),radial-gradient(circle_at_80%_80%,rgba(245,158,11,0.18),transparent_40%)]" aria-hidden />
            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white ring-1 ring-white/15">
                <BadgeCheck className="size-3.5" aria-hidden />
                {t('landing.contactHours')}
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {t('landing.contactTitle')}
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">{t('landing.contactSubtitle')}</p>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a
                  href={whatsappLink(WHATSAPP_SUPPORT_NUMBER, 'Hi LocalPilot! I would like to know more.')}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button variant="accent" size="lg" leftIcon={<MessageCircle className="size-4" aria-hidden />}>
                    {t('landing.contactWhatsapp')}
                  </Button>
                </a>
                <a href={`mailto:${SUPPORT_EMAIL}`}>
                  <Button size="lg" className="bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15" leftIcon={<ReceiptIndianRupee className="size-4" aria-hidden />}>
                    {t('landing.contactEmail')}
                  </Button>
                </a>
              </div>
              <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="size-3.5" aria-hidden />
                {t('landing.footerSecurity')}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100 py-14 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 text-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Languages className="size-4" aria-hidden />
            {t('landing.faq3Q')}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-400">
            <span className="inline-flex items-center gap-1.5"><BarChart3 className="size-3.5" aria-hidden /> Reports</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5" aria-hidden /> RLS</span>
            <span className="inline-flex items-center gap-1.5"><Zap className="size-3.5" aria-hidden /> {t('landing.howTitle')}</span>
          </div>
          <Link to="/register">
            <Button rightIcon={<ArrowRight className="size-4" aria-hidden />}>{t('landing.ctaStart')}</Button>
          </Link>
        </div>
      </section>
    </PublicLayout>
  )
}
