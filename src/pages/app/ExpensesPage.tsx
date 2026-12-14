import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Download,
  Lock,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  TrendingDown,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDebounce, useDocumentTitle } from '@/hooks'
import { expenseBreakdown } from '@/lib/analytics'
import { downloadCSV, formatDate, formatINR, getErrorMessage, monthKey } from '@/lib/utils'
import type { Expense } from '@/types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  TableShell,
  TableSkeleton,
  tdClass,
  thClass,
} from '@/components/ui'
import { ExpenseFormModal } from './ExpenseFormModal'

const PAGE_SIZE = 10

export default function ExpensesPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('nav.expenses'))
  const { business, plan, isOwner } = useBusiness()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [deleting, setDeleting] = useState<Expense | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const locked = !plan?.expensesEnabled
  const allowed = isOwner && !locked

  const debounced = useDebounce(search, 250)
  const { data, loading, error, reload } = useAsyncData(
    () => (allowed ? dataRepo.listExpenses(business.id) : Promise.resolve([])),
    [business.id, allowed],
  )

  const expenses = data ?? []
  const categories = useMemo(
    () => [...new Set(expenses.map((expense) => expense.category))].sort(),
    [expenses],
  )

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    return expenses.filter((expense) => {
      if (category !== 'all' && expense.category !== category) return false
      if (!query) return true
      return [expense.description, expense.vendor, expense.category]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    })
  }, [expenses, debounced, category])

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const nowKey = monthKey(new Date())
  const monthTotal = expenses
    .filter((expense) => monthKey(expense.paidOn) === nowKey)
    .reduce((sum, expense) => sum + expense.amount, 0)
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const breakdown = expenseBreakdown(expenses).slice(0, 4)

  const exportCsv = () => {
    downloadCSV(
      'localpilot-expenses.csv',
      ['Date', 'Category', 'Description', 'Vendor', 'Method', 'Amount (INR)'],
      expenses.map((expense) => [
        expense.paidOn,
        expense.category,
        expense.description,
        expense.vendor,
        expense.method,
        expense.amount,
      ]),
    )
    toast.success(t('settings.exported'))
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await dataRepo.deleteExpense(deleting.id, business.id)
      toast.success(t('expenses.deleted'))
      setDeleting(null)
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleteBusy(false)
    }
  }

  if (!isOwner) {
    return (
      <Card>
        <EmptyState
          icon={<Lock className="size-6" aria-hidden />}
          title={t('errors.unauthorized')}
          description={t('expenses.ownerOnly')}
          action={
            <Link to="/app">
              <Button variant="outline">{t('nav.dashboard')}</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  if (locked) {
    return (
      <Card>
        <EmptyState
          icon={<Lock className="size-6" aria-hidden />}
          title={t('expenses.lockedTitle')}
          description={t('expenses.lockedDesc')}
          action={
            <Link to="/app/settings?tab=subscription">
              <Button>{t('common.upgrade')}</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('expenses.title')}
        description={t('expenses.subtitle')}
        action={
          <>
            <Button
              variant="outline"
              onClick={exportCsv}
              disabled={expenses.length === 0}
              leftIcon={<Download className="size-4" aria-hidden />}
            >
              {t('common.export')}
            </Button>
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
              leftIcon={<Plus className="size-4" aria-hidden />}
            >
              {t('expenses.add')}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            <TrendingDown className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('expenses.thisMonth')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{formatINR(monthTotal, { compact: true })}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
            <Receipt className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('common.total')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{formatINR(total, { compact: true })}</p>
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-slate-400">{t('expenses.byCategory')}</p>
          <div className="mt-1.5 space-y-1">
            {breakdown.length === 0 ? (
              <p className="text-xs text-slate-400">—</p>
            ) : (
              breakdown.slice(0, 2).map((entry) => (
                <p key={entry.name} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-slate-500 dark:text-slate-400">{entry.name}</span>
                  <span className="shrink-0 font-semibold text-slate-900 dark:text-white">{formatINR(entry.value, { compact: true })}</span>
                </p>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={t('expenses.title')}
          description={`${filtered.length} ${t('common.expenses').toLowerCase()}`}
        />
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={t('expenses.searchPlaceholder')}
            className="max-w-sm"
          />
          <Select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value)
              setPage(1)
            }}
            className="w-auto min-w-[160px]"
            aria-label={t('common.category')}
          >
            <option value="all">{t('common.all')}</option>
            {categories.map((entry) => (
              <option key={entry} value={entry}>{entry}</option>
            ))}
          </Select>
        </div>

        {loading ? (
          <TableSkeleton cols={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Receipt className="size-6" aria-hidden />}
            title={expenses.length === 0 ? t('expenses.emptyTitle') : t('common.noResults')}
            description={expenses.length === 0 ? t('expenses.emptyDesc') : t('customers.noMatchDesc')}
            action={
              expenses.length === 0 ? (
                <Button
                  onClick={() => {
                    setEditing(null)
                    setFormOpen(true)
                  }}
                  leftIcon={<Plus className="size-4" aria-hidden />}
                >
                  {t('expenses.addFirst')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.date')}</th>
                  <th className={thClass}>{t('common.description')}</th>
                  <th className={thClass}>{t('common.category')}</th>
                  <th className={thClass}>{t('common.vendor')}</th>
                  <th className={thClass}>{t('payments.method')}</th>
                  <th className={`${thClass} text-right`}>{t('common.amount')}</th>
                  <th className={`${thClass} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((expense) => (
                  <tr key={expense.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className={tdClass}>
                      <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(expense.paidOn, i18n.language)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <span className="block max-w-[220px] truncate font-medium text-slate-900 dark:text-white">
                        {expense.description}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <Badge tone="slate">{expense.category}</Badge>
                    </td>
                    <td className={tdClass}>
                      <span className="block max-w-[140px] truncate text-xs text-slate-500 dark:text-slate-400">
                        {expense.vendor || '—'}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <span className="text-xs">{t(`method.${expense.method}`)}</span>
                    </td>
                    <td className={`${tdClass} text-right font-semibold text-rose-600 dark:text-rose-400`}>
                      {formatINR(expense.amount)}
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(expense)
                            setFormOpen(true)
                          }}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                          aria-label={t('common.edit')}
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(expense)}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                          aria-label={t('common.delete')}
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
            <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
          </>
        )}
      </Card>

      <ExpenseFormModal
        businessId={business.id}
        expense={editing}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void reload()}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
        title={t('expenses.deleteTitle')}
        description={t('expenses.deleteDesc')}
        confirmLabel={t('common.delete')}
        loading={deleteBusy}
      />
    </div>
  )
}
