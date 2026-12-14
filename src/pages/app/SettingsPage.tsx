import { BriefcaseBusiness, CreditCard, Database, UserRound, Users } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, useBusiness } from '@/contexts/AuthContext'
import { useDocumentTitle } from '@/hooks'
import { Card, EmptyState, PageHeader, Tabs } from '@/components/ui'
import { BusinessSettingsTab } from './settings/BusinessSettingsTab'
import { TeamSettingsTab } from './settings/TeamSettingsTab'
import { SubscriptionSettingsTab } from './settings/SubscriptionSettingsTab'
import { DataSettingsTab } from './settings/DataSettingsTab'
import { ProfileSettingsTab } from './settings/ProfileSettingsTab'

const ownerTabs = ['business', 'team', 'subscription', 'data', 'profile'] as const
const staffTabs = ['profile'] as const

export default function SettingsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('settings.title'))
  const { isOwner } = useAuth()
  const { business, plan } = useBusiness()
  const [searchParams, setSearchParams] = useSearchParams()

  const allowed = isOwner ? ownerTabs : staffTabs
  const requested = searchParams.get('tab') ?? 'business'
  const active = (allowed as readonly string[]).includes(requested)
    ? requested
    : allowed[0]

  const items = [
    ...(isOwner
      ? [
          { key: 'business', label: t('settings.tabBusiness'), icon: <BriefcaseBusiness className="size-4" aria-hidden /> },
          { key: 'team', label: t('settings.tabTeam'), icon: <Users className="size-4" aria-hidden /> },
          { key: 'subscription', label: t('settings.tabSubscription'), icon: <CreditCard className="size-4" aria-hidden /> },
          { key: 'data', label: t('settings.tabData'), icon: <Database className="size-4" aria-hidden /> },
        ]
      : []),
    { key: 'profile', label: t('settings.tabProfile'), icon: <UserRound className="size-4" aria-hidden /> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title={t('settings.title')} description={t('settings.subtitle')} />

      <Tabs
        items={items}
        value={active}
        onChange={(key) => setSearchParams({ tab: key }, { replace: true })}
        className="max-w-full"
      />

      {active === 'business' && isOwner && (
        <BusinessSettingsTab business={business} plan={plan} />
      )}
      {active === 'team' && isOwner && <TeamSettingsTab business={business} plan={plan} />}
      {active === 'subscription' && isOwner && (
        <SubscriptionSettingsTab business={business} plan={plan} />
      )}
      {active === 'data' && isOwner && <DataSettingsTab business={business} plan={plan} />}
      {active === 'profile' && <ProfileSettingsTab />}

      {!isOwner && active !== 'profile' && (
        <Card>
          <EmptyState
            icon={<Users className="size-6" aria-hidden />}
            title={t('errors.unauthorized')}
            description={t('settings.ownerOnly')}
          />
        </Card>
      )}
    </div>
  )
}
