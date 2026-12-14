import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Boxes,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { useAsyncData, useDebounce, useDocumentTitle } from '@/hooks'
import { formatINR, formatQty, getErrorMessage } from '@/lib/utils'
import type { Product, ProductType } from '@/types'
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
  Select,
  TableShell,
  TableSkeleton,
  tdClass,
  thClass,
} from '@/components/ui'
import { ProductFormModal } from './ProductFormModal'

const PAGE_SIZE = 10

export default function ProductsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('nav.products'))
  const { business, plan, isOwner } = useBusiness()
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | ProductType>('all')
  const [inactiveOnly, setInactiveOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const debounced = useDebounce(search, 250)
  const { data, loading, error, reload } = useAsyncData(
    () => dataRepo.listProducts(business.id),
    [business.id],
  )

  const products = data ?? []
  const limitReached = plan ? products.length >= plan.maxProducts : false

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    return products.filter((product) => {
      if (typeFilter !== 'all' && product.type !== typeFilter) return false
      if (inactiveOnly && product.active) return false
      if (!query) return true
      return [product.name, product.sku, product.description]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    })
  }, [products, debounced, typeFilter, inactiveOnly])

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const openAdd = () => {
    if (limitReached) {
      toast.error(t('products.limitReached'))
      return
    }
    setEditing(null)
    setFormOpen(true)
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      await dataRepo.deleteProduct(deleting.id, business.id)
      toast.success(t('products.deleted'))
      setDeleting(null)
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleteLoading(false)
    }
  }

  const activeCount = products.filter((product) => product.active).length
  const lowStockCount = products.filter(
    (product) => product.stock !== null && product.stock <= 5,
  ).length

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('products.title')}
        description={t('products.subtitle')}
        action={
          <Button onClick={openAdd} leftIcon={<Plus className="size-4" aria-hidden />} disabled={limitReached}>
            {t('products.add')}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <Boxes className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('common.products')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{products.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Package className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('common.active')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{activeCount}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
            <PackagePlus className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('products.lowStock')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{lowStockCount}</p>
          </div>
        </Card>
      </div>

      {plan && (
        <Card className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('products.limit', {
              used: products.length,
              limit: plan.maxProducts.toLocaleString('en-IN'),
            })}
          </p>
          <div className="flex items-center gap-2">
            <Badge tone={limitReached ? 'rose' : 'brand'}>
              {limitReached ? t('products.limitReached') : `${Math.round((products.length / plan.maxProducts) * 100)}%`}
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
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={t('products.searchPlaceholder')}
            className="max-w-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value as 'all' | ProductType)
                setPage(1)
              }}
              className="w-auto min-w-[130px]"
              aria-label={t('common.type')}
            >
              <option value="all">{t('common.all')}</option>
              <option value="product">{t('type.product')}</option>
              <option value="service">{t('type.service')}</option>
            </Select>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={inactiveOnly}
                onChange={(event) => {
                  setInactiveOnly(event.target.checked)
                  setPage(1)
                }}
                className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              {t('products.hideInactive')}
            </label>
          </div>
        </div>

        {loading ? (
          <TableSkeleton cols={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Package className="size-6" aria-hidden />}
            title={products.length === 0 ? t('products.emptyTitle') : t('products.noMatchTitle')}
            description={products.length === 0 ? t('products.emptyDesc') : t('customers.noMatchDesc')}
            action={
              products.length === 0 ? (
                <Button onClick={openAdd} leftIcon={<Plus className="size-4" aria-hidden />}>
                  {t('products.add')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.name')}</th>
                  <th className={thClass}>{t('common.type')}</th>
                  <th className={`${thClass} text-right`}>{t('common.price')}</th>
                  <th className={`${thClass} text-right`}>{t('common.stock')}</th>
                  <th className={thClass}>{t('common.status')}</th>
                  <th className={`${thClass} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => (
                  <tr key={product.id} className="group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className={tdClass}>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {product.type === 'service' ? (
                            <Wrench className="size-4" aria-hidden />
                          ) : (
                            <Package className="size-4" aria-hidden />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-[220px] truncate font-semibold text-slate-900 dark:text-white">
                            {product.name}
                          </span>
                          <span className="block max-w-[220px] truncate text-[11px] text-slate-400">
                            {product.sku || product.description || '—'}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <Badge tone={product.type === 'service' ? 'violet' : 'sky'}>
                        {t(product.type === 'service' ? 'type.service' : 'type.product')}
                      </Badge>
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <span className="font-semibold text-slate-900 dark:text-white">{formatINR(product.price)}</span>
                      <span className="block text-[11px] text-slate-400">/ {product.unit}</span>
                    </td>
                    <td className={`${tdClass} text-right`}>
                      {product.stock === null ? (
                        <span className="text-[11px] text-slate-400">{t('products.untracked')}</span>
                      ) : product.stock <= 0 ? (
                        <Badge tone="rose">{t('products.outOfStock')}</Badge>
                      ) : product.stock <= 5 ? (
                        <Badge tone="amber">{t('products.stockLeft', { count: formatQty(product.stock) })}</Badge>
                      ) : (
                        <span className="text-xs">{t('products.inStock', { count: formatQty(product.stock) })}</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <Badge tone={product.active ? 'emerald' : 'slate'}>
                        {product.active ? t('common.active') : t('common.inactive')}
                      </Badge>
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(product)
                            setFormOpen(true)
                          }}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                          aria-label={t('common.edit')}
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => setDeleting(product)}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                            aria-label={t('common.delete')}
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        )}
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

      <ProductFormModal
        businessId={business.id}
        product={editing}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void reload()}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
        title={t('products.deleteTitle')}
        description={t('products.deleteDesc', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        loading={deleteLoading}
      />
    </div>
  )
}
