import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDebounce, useDocumentTitle } from '@/hooks'
import { customerStats } from '@/lib/analytics'
import { formatDate, formatINR, getErrorMessage } from '@/lib/utils'
import type { Customer } from '@/types'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  SearchInput,
  TableShell,
  TableSkeleton,
  tdClass,
  thClass,
} from '@/components/ui'
import { CustomerFormModal } from './CustomerFormModal'

const PAGE_SIZE = 10

export default function CustomersPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('nav.customers'))
  const { business, plan, isOwner } = useBusiness()
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search, 250)
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [deleting, setDeleting] = useState<Customer | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [customers, orders] = await Promise.all([
      dataRepo.listCustomers(business.id),
      dataRepo.listOrders(business.id),
    ])
    return { customers, orders }
  }, [business.id])

  const customers = data?.customers ?? []
  const orders = data?.orders ?? []
  const limitReached = plan ? customers.length >= plan.maxCustomers : false

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    if (!query) return customers
    return customers.filter((customer) =>
      [customer.name, customer.phone, customer.email, customer.address]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query)),
    )
  }, [customers, debounced])

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const openAdd = () => {
    if (limitReached) {
      toast.error(t('customers.limitReached'))
      return
    }
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (customer: Customer) => {
    setEditing(customer)
    setFormOpen(true)
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      await dataRepo.deleteCustomer(deleting.id, business.id)
      toast.success(t('customers.deleted'))
      setDeleting(null)
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('customers.title')}
        description={t('customers.subtitle')}
        action={
          <Button
            onClick={openAdd}
            leftIcon={<Plus className="size-4" aria-hidden />}
            disabled={limitReached}
          >
            {t('customers.add')}
          </Button>
        }
      />

      {plan && (
        <Card className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('customers.limit', {
              used: customers.length,
              limit: plan.maxCustomers.toLocaleString('en-IN'),
            })}
          </p>
          <div className="flex items-center gap-2">
            <Badge tone={limitReached ? 'rose' : 'brand'}>
              {limitReached ? t('customers.limitReached') : `${Math.round((customers.length / plan.maxCustomers) * 100)}%`}
            </Badge>
            {limitReached && (
              <Link to="/app/settings?tab=subscription">
                <Button size="sm" variant="outline">{t('common.upgrade')}</Button>
              </Link>
            )}
          </div>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 dark:border-slate-800">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={t('customers.searchPlaceholder')}
            className="max-w-sm"
          />
          <p className="text-xs text-slate-400">
            {filtered.length} {t('common.customers').toLowerCase()}
          </p>
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="size-6" aria-hidden />}
            title={customers.length === 0 ? t('customers.emptyTitle') : t('customers.noMatchTitle')}
            description={customers.length === 0 ? t('customers.emptyDesc') : t('customers.noMatchDesc')}
            action={
              customers.length === 0 ? (
                <Button onClick={openAdd} leftIcon={<UserPlus className="size-4" aria-hidden />}>
                  {t('customers.add')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.customer')}</th>
                  <th className={thClass}>{t('common.phone')}</th>
                  <th className={`${thClass} text-center`}>{t('common.orders')}</th>
                  <th className={`${thClass} text-right`}>{t('customers.outstanding')}</th>
                  <th className={thClass}>{t('common.joined')}</th>
                  <th className={`${thClass} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((customer) => {
                  const stats = customerStats(orders, customer.id)
                  return (
                    <tr key={customer.id} className="group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className={tdClass}>
                        <Link to={`/app/customers/${customer.id}`} className="flex items-center gap-3">
                          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                            {customer.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-[190px] truncate font-semibold text-slate-900 dark:text-white">
                              {customer.name}
                            </span>
                            <span className="block max-w-[190px] truncate text-[11px] text-slate-400">
                              {customer.email || customer.address || '—'}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className={tdClass}>
                        <span className="whitespace-nowrap text-xs">{customer.phone || '—'}</span>
                      </td>
                      <td className={`${tdClass} text-center`}>
                        <Badge tone={stats.orderCount > 0 ? 'brand' : 'slate'}>{stats.orderCount}</Badge>
                      </td>
                      <td className={`${tdClass} text-right`}>
                        <span className={stats.outstanding > 0 ? 'font-semibold text-amber-600 dark:text-amber-400' : 'text-slate-400'}>
                          {formatINR(stats.outstanding)}
                        </span>
                      </td>
                      <td className={tdClass}>
                        <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(customer.createdAt, i18n.language)}
                        </span>
                      </td>
                      <td className={`${tdClass} text-right`}>
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/app/customers/${customer.id}`}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                            aria-label={t('common.view')}
                          >
                            <ChevronRight className="size-4" aria-hidden />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEdit(customer)}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                            aria-label={t('common.edit')}
                          >
                            <Pencil className="size-3.5" aria-hidden />
                          </button>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => setDeleting(customer)}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                              aria-label={t('common.delete')}
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </TableShell>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <CustomerFormModal
        businessId={business.id}
        customer={editing}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void reload()}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
        title={t('customers.deleteTitle')}
        description={t('customers.deleteDesc', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        loading={deleteLoading}
      />
    </div>
  )
}
