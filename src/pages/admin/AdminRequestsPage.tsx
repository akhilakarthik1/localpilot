import { useMemo, useState } from 'react'
import {
  Check,
  ClipboardCheck,
  Clock4,
  CreditCard,
  IndianRupee,
  SearchX,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { dataRepo } from '@/data'
import { useAsyncData, useDebounce, useDocumentTitle } from '@/hooks'
import { formatDate, formatINR, getErrorMessage } from '@/lib/utils'
import type { SubscriptionRequest } from '@/types'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Modal,
  PageHeader,
  Pagination,
  RequestStatusBadge,
  SearchInput,
  Select,
  TableShell,
  TableSkeleton,
  Textarea,
  tdClass,
  thClass,
} from '@/components/ui'

const PAGE_SIZE = 10

type ReviewTarget = { request: SubscriptionRequest; approve: boolean }

export default function AdminRequestsPage() {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('admin.requestsTitle'))
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<ReviewTarget | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const debounced = useDebounce(search, 250)
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [requests, plans] = await Promise.all([dataRepo.listRequests(), dataRepo.getPlans()])
    return { requests, plans }
  }, [])

  const requests = data?.requests ?? []
  const plans = data?.plans ?? []
  const planName = (planId: string) => plans.find((plan) => plan.id === planId)?.name ?? planId

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    return requests.filter((request) => {
      if (status !== 'all' && request.status !== status) return false
      if (!query) return true
      return [
        request.businessName,
        request.requestedByName,
        request.paymentReference,
        request.note,
        request.adminNote,
      ]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(query))
    })
  }, [requests, debounced, status])

  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const pending = requests.filter((request) => request.status === 'pending')
  const pendingAmount = pending.reduce((sum, request) => sum + request.amountInr, 0)

  const openReview = (request: SubscriptionRequest, approve: boolean) => {
    setTarget({ request, approve })
    setNote('')
  }

  const submitReview = async () => {
    if (!target) return
    setBusy(true)
    try {
      await dataRepo.reviewRequest(target.request.id, target.approve, note)
      toast.success(target.approve ? t('admin.approved') : t('admin.rejected'))
      setTarget(null)
      setNote('')
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.requestsTitle')}
        description={t('admin.requestsDesc')}
        action={
          <Badge tone={pending.length > 0 ? 'amber' : 'emerald'}>
            {pending.length} {t('admin.actionsRequired').toLowerCase()}
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
            <Clock4 className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('admin.pendingRequests')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{pending.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ClipboardCheck className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('status.approved')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">
              {requests.filter((request) => request.status === 'approved').length}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <IndianRupee className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] text-slate-400">{t('admin.amountPaid')}</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">
              {formatINR(pendingAmount, { compact: true })}
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={t('admin.searchRequests')}
            className="max-w-md"
          />
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
            className="w-auto min-w-[150px]"
            aria-label={t('common.status')}
          >
            <option value="all">{t('common.all')} · {t('common.status')}</option>
            <option value="pending">{t('status.pending')}</option>
            <option value="approved">{t('status.approved')}</option>
            <option value="rejected">{t('status.rejected')}</option>
          </Select>
        </div>

        {loading ? (
          <TableSkeleton cols={7} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={requests.length === 0 ? <ClipboardCheck className="size-6" aria-hidden /> : <SearchX className="size-6" aria-hidden />}
            title={requests.length === 0 ? t('admin.noPending') : t('common.noResults')}
            description={requests.length === 0 ? t('admin.noPendingDesc') : t('admin.searchRequests')}
          />
        ) : (
          <>
            <TableShell>
              <thead>
                <tr>
                  <th className={thClass}>{t('common.business')}</th>
                  <th className={thClass}>{t('common.plan')}</th>
                  <th className={thClass}>{t('admin.reference')}</th>
                  <th className={`${thClass} text-right`}>{t('common.amount')}</th>
                  <th className={thClass}>{t('admin.requestedOn')}</th>
                  <th className={thClass}>{t('common.status')}</th>
                  <th className={`${thClass} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((request) => (
                  <tr key={request.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className={tdClass}>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {request.businessName ?? request.businessId}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {request.requestedByName ?? '—'}
                        {request.note ? ` · ${request.note}` : ''}
                      </p>
                    </td>
                    <td className={tdClass}>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {planName(request.planId)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {request.paymentReference}
                      </span>
                    </td>
                    <td className={`${tdClass} text-right font-semibold text-slate-900 dark:text-white`}>
                      {formatINR(request.amountInr)}
                    </td>
                    <td className={tdClass}>
                      <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(request.createdAt, i18n.language)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <div className="space-y-1">
                        <RequestStatusBadge status={request.status} />
                        {request.adminNote && (
                          <p className="max-w-[160px] truncate text-[10px] text-slate-400">{request.adminNote}</p>
                        )}
                      </div>
                    </td>
                    <td className={`${tdClass} text-right`}>
                      {request.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => openReview(request, true)}
                            leftIcon={<Check className="size-3.5" aria-hidden />}
                          >
                            {t('admin.approve')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                            onClick={() => openReview(request, false)}
                            leftIcon={<X className="size-3.5" aria-hidden />}
                          >
                            {t('admin.reject')}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {request.reviewedAt ? formatDate(request.reviewedAt, i18n.language) : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
            <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
          </>
        )}
      </Card>

      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <CreditCard className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden />
        {t('admin.demoNote')}
      </div>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target?.approve ? t('admin.approveTitle') : t('admin.rejectTitle')}
        description={
          target?.approve
            ? t('admin.reviewApproveDesc', {
                plan: planName(target.request.planId),
                business: target.request.businessName ?? target.request.businessId,
              })
            : t('admin.reviewRejectDesc')
        }
        busy={busy}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setTarget(null)} disabled={busy}>
              {t('common.cancel')}
            </Button>
            <Button
              size="sm"
              variant={target?.approve ? 'primary' : 'danger'}
              onClick={() => void submitReview()}
              isLoading={busy}
              leftIcon={target?.approve ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
            >
              {target?.approve ? t('admin.approve') : t('admin.reject')}
            </Button>
          </>
        }
      >
        {target && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-950">
              <p className="font-semibold text-slate-900 dark:text-white">
                {target.request.businessName ?? target.request.businessId}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {planName(target.request.planId)} · {formatINR(target.request.amountInr)} ·{' '}
                {target.request.paymentReference}
              </p>
              {target.request.note && (
                <p className="mt-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                  {target.request.note}
                </p>
              )}
            </div>
            <Field label={t('admin.reviewNote')} htmlFor="admin-review-note">
              <Textarea
                id="admin-review-note"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t('admin.reviewNote')}
              />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
