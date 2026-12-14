import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  ExternalLink,
  Eye,
  MapPin,
  SearchX,
  Store,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dataRepo } from '@/data'
import { useAsyncData, useDebounce, useDocumentTitle } from '@/hooks'
import { formatDate, formatINR } from '@/lib/utils'
import type { AdminBusinessRow } from '@/types'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SubscriptionStatusBadge,
  TableShell,
  TableSkeleton,
  tdClass,
  thClass,
} from '@/components/ui'

const PAGE_SIZE = 10

export default function AdminBusinessesPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('admin.businessesTitle'))
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<AdminBusinessRow | null>(null)

  const debounced = useDebounce(search, 250)
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [businesses, plans] = await Promise.all([
      dataRepo.adminListBusinesses(),
      dataRepo.getPlans(),
    ])
    return { businesses, plans }
  }, [])

  const businesses = data?.businesses ?? []
  const plans = data?.plans ?? []

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    return businesses.filter((row) => {
      if (planFilter !== 'all' && row.business.planId !== planFilter) return false
      if (statusFilter !== 'all' && row.business.subscriptionStatus !== statusFilter) return false
      if (!query) return true
      return [
        row.business.name,
        row.business.slug,
        row.ownerName,
        row.ownerEmail,
        row.business.city,
        row.business.state,
        row.business.phone,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    })
  }, [businesses, debounced, planFilter, statusFilter])

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const paid = businesses.filter((row) => {
    const plan = plans.find((entry) => entry.id === row.business.planId)
    return Boolean(plan && plan.priceInr > 0 && row.business.subscriptionStatus === 'active')
  }).length

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.businessesTitle')}
        description={t('admin.businessesDesc')}
        action={
          <Badge tone="brand">
            {businesses.length} {t('admin.totalBusinesses').toLowerCase()}
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <Building2 className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('admin.totalBusinesses')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{businesses.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Store className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('admin.paidBusinesses')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{paid}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
            <Users className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('admin.totalCustomers')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">
              {businesses.reduce((sum, row) => sum + row.customerCount, 0).toLocaleString('en-IN')}
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={t('admin.searchBusinesses')}
            className="max-w-md"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={planFilter}
              onChange={(event) => {
                setPlanFilter(event.target.value)
                setPage(1)
              }}
              className="w-auto min-w-[130px]"
              aria-label={t('common.plan')}
            >
              <option value="all">{t('common.all')} · {t('common.plan')}</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>{plan.name}</option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value)
                setPage(1)
              }}
              className="w-auto min-w-[140px]"
              aria-label={t('admin.statusLabel')}
            >
              <option value="all">{t('common.all')} · {t('common.status')}</option>
              <option value="active">{t('status.active')}</option>
              <option value="past_due">{t('status.past_due')}</option>
              <option value="canceled">{t('status.canceled')}</option>
            </Select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={businesses.length === 0 ? <Building2 className="size-6" aria-hidden /> : <SearchX className="size-6" aria-hidden />}
            title={businesses.length === 0 ? t('admin.noBusinesses') : t('common.noResults')}
            description={businesses.length === 0 ? t('admin.businessesDesc') : t('admin.searchBusinesses')}
          />
        ) : (
          <>
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.business')}</th>
                  <th className={thClass}>{t('admin.owner')}</th>
                  <th className={thClass}>{t('common.plan')}</th>
                  <th className={thClass}>{t('admin.statusLabel')}</th>
                  <th className={`${thClass} text-right`}>{t('admin.members')}</th>
                  <th className={`${thClass} text-right`}>{t('admin.ordersCount')}</th>
                  <th className={`${thClass} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.business.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className={tdClass}>
                      <p className="font-semibold text-slate-900 dark:text-white">{row.business.name}</p>
                      <p className="text-[11px] text-slate-400">
                        /b/{row.business.slug} · {row.business.city}
                      </p>
                    </td>
                    <td className={tdClass}>
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{row.ownerName}</p>
                      <p className="text-[11px] text-slate-400">{row.ownerEmail}</p>
                    </td>
                    <td className={tdClass}>
                      <Badge tone={row.planName === 'Free' ? 'slate' : 'brand'}>{row.planName}</Badge>
                    </td>
                    <td className={tdClass}>
                      <SubscriptionStatusBadge status={row.business.subscriptionStatus} />
                    </td>
                    <td className={`${tdClass} text-right`}>{row.memberCount}</td>
                    <td className={`${tdClass} text-right`}>{row.orderCount}</td>
                    <td className={`${tdClass} text-right`}>
                      <button
                        type="button"
                        onClick={() => setSelected(row)}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                        aria-label={t('admin.businessDetails')}
                      >
                        <Eye className="size-4" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
            <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.business.name ?? t('admin.businessDetails')}
        description={selected ? t('admin.joinedOn') + ' ' + formatDate(selected.business.createdAt, i18n.language) : undefined}
        size="lg"
        footer={
          <Button variant="outline" size="sm" onClick={() => setSelected(null)}>
            {t('common.close')}
          </Button>
        }
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{selected.planName}</Badge>
              <SubscriptionStatusBadge status={selected.business.subscriptionStatus} />
              {selected.business.catalogueEnabled && (
                <Link to={`/b/${selected.business.slug}`} target="_blank">
                  <Badge tone="emerald">
                    <ExternalLink className="size-3" aria-hidden />
                    {t('settings.openCatalogue')}
                  </Badge>
                </Link>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{t('admin.businessDetails')}</p>
                <p className="mt-2 font-semibold text-slate-900 dark:text-white">{selected.business.name}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{selected.business.category}</p>
                <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {[selected.business.address, selected.business.city, selected.business.state, selected.business.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{t('admin.contact')}</p>
                <p className="mt-2 text-xs font-medium text-slate-900 dark:text-white">{selected.ownerName}</p>
                <p className="break-all text-[11px] text-slate-500 dark:text-slate-400">{selected.ownerEmail}</p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{selected.business.phone}</p>
                {selected.business.gstin && (
                  <p className="mt-1 font-mono text-[10px] uppercase text-slate-400">GSTIN {selected.business.gstin}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: t('admin.members'), value: selected.memberCount },
                { label: t('admin.ordersCount'), value: selected.orderCount },
                { label: t('admin.customersCount'), value: selected.customerCount },
                {
                  label: t('admin.planLabel'),
                  value: selected.business.subscriptionEndsAt
                    ? formatDate(selected.business.subscriptionEndsAt, i18n.language)
                    : t('settings.planNoExpiry'),
                },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                  <p className="text-[10px] text-slate-400">{stat.label}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-950">
              <span className="text-slate-500 dark:text-slate-400">
                {t('settings.planPrice')}: {formatINR(plans.find((plan) => plan.id === selected.business.planId)?.priceInr ?? 0)}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {t('admin.joinedOn')}: {formatDate(selected.business.createdAt, i18n.language)}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
