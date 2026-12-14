import { useState } from 'react'
import {
  Check,
  Copy,
  Link2,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { dataRepo } from '@/data'
import { useAsyncData, useCopyToClipboard, useDocumentTitle } from '@/hooks'
import { formatDate, getErrorMessage } from '@/lib/utils'
import type { Business, BusinessInvite, Member, Plan } from '@/types'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  RoleBadge,
  TableSkeleton,
} from '@/components/ui'

export function TeamSettingsTab({ business, plan }: { business: Business; plan: Plan | null }) {
  const { t, i18n } = useTranslation()
  useDocumentTitle(t('settings.teamTitle'))
  const { copied, copy } = useCopyToClipboard()
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [removing, setRemoving] = useState<Member | null>(null)
  const [removingBusy, setRemovingBusy] = useState(false)
  const [revoking, setRevoking] = useState<BusinessInvite | null>(null)
  const [revokingBusy, setRevokingBusy] = useState(false)

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [members, invites] = await Promise.all([
      dataRepo.listMembers(business.id),
      dataRepo.listInvites(business.id),
    ])
    return { members, invites }
  }, [business.id])

  const members = data?.members ?? []
  const invites = data?.invites ?? []
  const staffCount = members.filter((member) => member.role === 'staff').length
  const staffLimitReached = plan ? staffCount >= plan.maxStaff : false

  const createInvite = async () => {
    setCreating(true)
    try {
      await dataRepo.createInvite(business.id)
      toast.success(t('settings.inviteCreated'))
      await reload()
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setCreating(false)
    }
  }

  const copyInvite = async (invite: BusinessInvite) => {
    const link = `${window.location.origin}/join/${invite.token}`
    const ok = await copy(link)
    if (ok) {
      setCopiedId(invite.id)
      toast.success(t('toast.linkCopied'))
    } else {
      toast.error(t('toast.copyFailed'))
    }
  }

  const removeMember = async () => {
    if (!removing) return
    setRemovingBusy(true)
    try {
      await dataRepo.removeMember(removing.id, business.id)
      toast.success(t('settings.memberRemoved'))
      setRemoving(null)
      await reload()
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setRemovingBusy(false)
    }
  }

  const revokeInvite = async () => {
    if (!revoking) return
    setRevokingBusy(true)
    try {
      await dataRepo.revokeInvite(revoking.id, business.id)
      toast.success(t('settings.inviteRevoked'))
      setRevoking(null)
      await reload()
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setRevokingBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={t('settings.teamTitle')}
          description={t('settings.teamDesc')}
          action={
            <Button
              size="sm"
              onClick={() => void createInvite()}
              isLoading={creating}
              disabled={staffLimitReached}
              leftIcon={<Plus className="size-4" aria-hidden />}
            >
              {t('settings.invite')}
            </Button>
          }
        />

        {plan && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 text-xs dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              {t('settings.staffPlanLimit', { count: plan.maxStaff })}
            </span>
            <Badge tone={staffLimitReached ? 'amber' : 'brand'}>
              {staffCount} / {plan.maxStaff}
            </Badge>
          </div>
        )}

        {staffLimitReached && (
          <p className="border-b border-amber-100 bg-amber-50 px-5 py-2.5 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/5 dark:text-amber-300">
            {t('settings.staffLimit', { limit: plan?.maxStaff ?? 0 })}
          </p>
        )}

        {loading ? (
          <TableSkeleton rows={3} cols={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <Avatar name={member.fullName} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {member.fullName}
                    <RoleBadge role={member.role} />
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    <Mail className="size-3.5" aria-hidden />
                    {member.email}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden text-[11px] text-slate-400 sm:block">
                    {formatDate(member.createdAt, i18n.language)}
                  </span>
                  {member.role === 'staff' && (
                    <button
                      type="button"
                      onClick={() => setRemoving(member)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      {t('settings.removeMember')}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title={t('settings.activeInvites')}
          description={t('settings.inviteHint')}
          action={<Link2 className="size-4 text-slate-400" aria-hidden />}
        />
        {loading ? (
          <TableSkeleton rows={2} cols={2} />
        ) : invites.length === 0 ? (
          <EmptyState
            icon={<UserRound className="size-6" aria-hidden />}
            title={t('settings.noInvites')}
            description={t('settings.teamDesc')}
            className="py-10"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => void createInvite()}
                isLoading={creating}
                disabled={staffLimitReached}
                leftIcon={<Plus className="size-4" aria-hidden />}
              >
                {t('settings.invite')}
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {invites.map((invite) => {
              const isCopied = copied && copiedId === invite.id
              return (
                <li key={invite.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                    <Link2 className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs text-slate-700 dark:text-slate-300">
                      /join/{invite.token}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {t('settings.inviteHint')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void copyInvite(invite)}
                      leftIcon={
                        isCopied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />
                      }
                    >
                      {isCopied ? t('common.copied') : t('common.copy')}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setRevoking(invite)}
                      className="inline-flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      aria-label={t('settings.inviteRevoked')}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" aria-hidden />
        <span>
          {t('settings.teamDesc')} {t('role.staff')} — {t('landing.faq6A')}
        </span>
      </div>

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => void removeMember()}
        title={t('settings.removeTitle')}
        description={t('settings.removeDesc', { name: removing?.fullName ?? '' })}
        confirmLabel={t('settings.removeMember')}
        loading={removingBusy}
      />

      <ConfirmDialog
        open={Boolean(revoking)}
        onClose={() => setRevoking(null)}
        onConfirm={() => void revokeInvite()}
        title={t('settings.inviteRevoked')}
        description={t('settings.inviteHint')}
        confirmLabel={t('settings.inviteRevoked')}
        loading={revokingBusy}
      />

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <Users className="size-3.5" aria-hidden />
        {t('settings.members')}: {members.length}
      </div>
    </div>
  )
}
