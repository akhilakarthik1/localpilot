import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({
  to = '/',
  size = 'md',
  showText = true,
  className,
}: {
  to?: string
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
}) {
  const sizes = {
    sm: { mark: 'size-8 rounded-lg', icon: 'size-4', text: 'text-base' },
    md: { mark: 'size-9 rounded-xl', icon: 'size-5', text: 'text-lg' },
    lg: { mark: 'size-11 rounded-xl', icon: 'size-6', text: 'text-xl' },
  }
  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-2.5 font-display font-bold', className)}
      aria-label="LocalPilot home"
    >
      <span
        className={cn(
          'inline-flex items-center justify-center bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-sm shadow-brand-600/30',
          sizes[size].mark,
        )}
      >
        <Compass className={sizes[size].icon} strokeWidth={2.2} aria-hidden />
      </span>
      {showText && (
        <span className={cn('tracking-tight text-slate-900 dark:text-white', sizes[size].text)}>
          Local<span className="text-brand-600 dark:text-brand-400">Pilot</span>
        </span>
      )}
    </Link>
  )
}
