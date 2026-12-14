import { Languages, Monitor, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { setLanguage } from '@/i18n'
import { useTheme } from '@/contexts/ThemeContext'
import { cn } from '@/lib/utils'
import type { Language } from '@/types'

export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, toggle } = useTheme()
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900',
        'dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
        className,
      )}
      aria-label={t('a11y.toggleTheme')}
      title={t('a11y.toggleTheme')}
    >
      {resolved === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  )
}

export function ThemeSelector() {
  const { theme, setTheme } = useTheme()
  const { t } = useTranslation()
  const options = [
    { value: 'light', label: t('common.light'), icon: Sun },
    { value: 'dark', label: t('common.dark'), icon: Moon },
    { value: 'system', label: t('common.system'), icon: Monitor },
  ] as const
  return (
    <div className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
            theme === value
              ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )
}

export function LanguageToggle({ className }: { className?: string }) {
  const { i18n, t } = useTranslation()
  const next: Language = i18n.language === 'te' ? 'en' : 'te'
  return (
    <button
      type="button"
      onClick={() => setLanguage(next)}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900',
        'dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
        className,
      )}
      aria-label={t('a11y.changeLanguage')}
      title={t('a11y.selectLanguage')}
    >
      <Languages className="size-4" aria-hidden />
      {i18n.language === 'te' ? 'తెలుగు' : 'EN'}
    </button>
  )
}

export function LanguageSelect() {
  const { i18n } = useTranslation()
  return (
    <select
      value={i18n.language === 'te' ? 'te' : 'en'}
      onChange={(event) => setLanguage(event.target.value as Language)}
      className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      aria-label="Language"
    >
      <option value="en">English</option>
      <option value="te">తెలుగు</option>
    </select>
  )
}
