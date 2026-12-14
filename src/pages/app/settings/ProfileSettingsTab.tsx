import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  KeyRound,
  Languages,
  Mail,
  Palette,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { dataRepo, isDemoMode } from '@/data'
import { authService } from '@/data/authService'
import {
  profileSchema,
  resetPasswordSchema,
  type ResetPasswordValues,
} from '@/lib/validators'
import { getErrorMessage } from '@/lib/utils'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
} from '@/components/ui'
import { LanguageSelect, ThemeSelector } from '@/components/layout/Preferences'

type ProfileValues = { fullName: string; phone: string }

export function ProfileSettingsTab() {
  const { t } = useTranslation()
  const { profile, refresh } = useAuth()
  const [profileError, setProfileError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: '', phone: '' },
  })
  const passwordForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  useEffect(() => {
    if (!profile) return
    profileForm.reset({ fullName: profile.fullName, phone: profile.phone })
  }, [profile, profileForm])

  const saveProfile = profileForm.handleSubmit(async (values) => {
    setProfileError(null)
    try {
      await dataRepo.updateProfile(values)
      await refresh()
      toast.success(t('toast.profileUpdated'))
    } catch (error) {
      setProfileError(getErrorMessage(error))
    }
  })

  const savePassword = passwordForm.handleSubmit(async (values) => {
    setPasswordError(null)
    try {
      await authService.changePassword(values.password)
      passwordForm.reset({ password: '', confirmPassword: '' })
      toast.success(t('settings.passwordChanged'))
    } catch (error) {
      setPasswordError(getErrorMessage(error))
    }
  })

  if (!profile) return null

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={t('settings.profileTitle')}
          description={t('settings.profileDesc')}
          action={<UserRound className="size-4 text-slate-400" aria-hidden />}
        />
        <div className="p-5">
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <Avatar name={profile.fullName} src={profile.avatarUrl} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {profile.fullName}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{profile.email}</p>
            </div>
            {profile.isSuperAdmin && (
              <Badge tone="violet">
                <ShieldCheck className="size-3" aria-hidden />
                {t('role.super_admin')}
              </Badge>
            )}
            {isDemoMode && <Badge tone="amber">{t('common.demoMode')}</Badge>}
          </div>

          <form onSubmit={saveProfile} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('auth.fullName')}
                htmlFor="profile-name"
                error={profileForm.formState.errors.fullName?.message}
                required
              >
                <Input
                  id="profile-name"
                  autoComplete="name"
                  aria-invalid={Boolean(profileForm.formState.errors.fullName)}
                  {...profileForm.register('fullName')}
                />
              </Field>
              <Field
                label={t('common.phone')}
                htmlFor="profile-phone"
                error={profileForm.formState.errors.phone?.message}
                required
              >
                <Input
                  id="profile-phone"
                  type="tel"
                  autoComplete="tel"
                  aria-invalid={Boolean(profileForm.formState.errors.phone)}
                  {...profileForm.register('phone')}
                />
              </Field>
            </div>

            <Field label={t('common.email')} htmlFor="profile-email" hint={t('settings.emailLocked')}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  id="profile-email"
                  value={profile.email}
                  readOnly
                  disabled
                  className="pl-9"
                />
              </div>
            </Field>

            {profileError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
                {profileError}
              </p>
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                isLoading={profileForm.formState.isSubmitting}
                leftIcon={<Save className="size-3.5" aria-hidden />}
              >
                {t('common.save')}
              </Button>
            </div>
          </form>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t('settings.changePassword')}
          description={t('auth.passwordHint')}
          action={<KeyRound className="size-4 text-slate-400" aria-hidden />}
        />
        <form onSubmit={savePassword} className="space-y-4 p-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t('settings.newPassword')}
              htmlFor="new-password"
              error={passwordForm.formState.errors.password?.message}
              required
            >
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(passwordForm.formState.errors.password)}
                {...passwordForm.register('password')}
              />
            </Field>
            <Field
              label={t('auth.confirmPassword')}
              htmlFor="confirm-new-password"
              error={passwordForm.formState.errors.confirmPassword?.message}
              required
            >
              <Input
                id="confirm-new-password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(passwordForm.formState.errors.confirmPassword)}
                {...passwordForm.register('confirmPassword')}
              />
            </Field>
          </div>

          {isDemoMode && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">{t('settings.passwordDemoNote')}</p>
          )}
          {passwordError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
              {passwordError}
            </p>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              variant="outline"
              isLoading={passwordForm.formState.isSubmitting}
              leftIcon={<KeyRound className="size-3.5" aria-hidden />}
            >
              {t('settings.changePassword')}
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title={t('settings.preferencesTitle')}
          description={t('settings.preferencesDesc')}
          action={<Palette className="size-4 text-slate-400" aria-hidden />}
        />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Palette className="size-3.5" aria-hidden />
              {t('common.theme')}
            </p>
            <ThemeSelector />
          </div>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Languages className="size-3.5" aria-hidden />
              {t('common.language')}
            </p>
            <LanguageSelect />
          </div>
        </div>
      </Card>
    </div>
  )
}
