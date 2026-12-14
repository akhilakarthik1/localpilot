import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Globe2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  SearchX,
  Share2,
  Store,
  Wrench,
  Package,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { dataRepo } from '@/data'
import { useAsyncData, useCopyToClipboard, useDocumentTitle, useDebounce } from '@/hooks'
import { formatINR, whatsappLink } from '@/lib/utils'
import { catalogueUrl, catalogueShareMessage } from '@/lib/whatsapp'
import type { CatalogueProduct, ProductType } from '@/types'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  SearchInput,
  Skeleton,
} from '@/components/ui'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Preferences'

function ProductCard({
  product,
  businessName,
  phone,
}: {
  product: CatalogueProduct
  businessName: string
  phone: string
}) {
  const { t } = useTranslation()
  const soldOut = product.stock !== null && product.stock <= 0
  const message = t('catalogue.whatsappProduct', {
    business: businessName,
    product: product.name,
    price: formatINR(product.price),
  })

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {product.type === 'service' ? (
              <Wrench className="size-4" aria-hidden />
            ) : (
              <Package className="size-4" aria-hidden />
            )}
          </span>
          <div className="flex flex-wrap justify-end gap-1">
            <Badge tone={product.type === 'service' ? 'violet' : 'sky'}>
              {t(product.type === 'service' ? 'type.service' : 'type.product')}
            </Badge>
            {soldOut ? (
              <Badge tone="rose">{t('catalogue.soldOut')}</Badge>
            ) : product.stock !== null && product.stock <= 5 ? (
              <Badge tone="amber">{t('catalogue.stockLeft', { count: product.stock })}</Badge>
            ) : null}
          </div>
        </div>

        <h3 className="mt-3 text-[15px] font-semibold text-slate-900 dark:text-white">
          {product.name}
        </h3>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {product.description}
          </p>
        )}

        <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <p className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {product.price > 0 ? formatINR(product.price) : t('catalogue.priceOnRequest')}
            {product.price > 0 && (
              <span className="ml-1 text-[11px] font-medium text-slate-400">/ {product.unit}</span>
            )}
          </p>
          <a
            href={whatsappLink(phone, message)}
            target="_blank"
            rel="noreferrer"
            aria-disabled={soldOut}
            className={soldOut ? 'pointer-events-none opacity-50' : undefined}
          >
            <Button
              size="sm"
              variant="outline"
              disabled={soldOut}
              leftIcon={<MessageCircle className="size-3.5" aria-hidden />}
            >
              {t('catalogue.orderWhatsapp')}
            </Button>
          </a>
        </div>
      </div>
    </Card>
  )
}

export default function CataloguePage() {
  const { t } = useTranslation()
  const { slug = '' } = useParams<{ slug: string }>()
  const { copied, copy } = useCopyToClipboard()
  const [search, setSearch] = useState('')
  const [type, setType] = useState<'all' | ProductType>('all')
  const debounced = useDebounce(search, 200)

  const { data, loading, error, reload } = useAsyncData(
    () => dataRepo.getCatalogueBySlug(slug),
    [slug],
  )

  useDocumentTitle(data?.business.name ?? t('nav.catalogue'))

  const filtered = useMemo(() => {
    const query = debounced.trim().toLowerCase()
    return (data?.products ?? []).filter((product) => {
      if (type !== 'all' && product.type !== type) return false
      if (!query) return true
      return [product.name, product.description]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    })
  }, [data?.products, debounced, type])

  const share = async () => {
    if (!data) return
    const url = catalogueUrl(data.business.slug)
    const message = catalogueShareMessage(data.business.name, data.business.slug)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: data.business.name, text: message, url })
        return
      } catch {
        // fall through to copy
      }
    }
    const ok = await copy(message)
    toast[ok ? 'success' : 'error'](t(ok ? 'toast.linkCopied' : 'toast.copyFailed'))
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-slate-50 dark:bg-slate-950">
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
          <Skeleton className="h-52 w-full rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-44 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <Card className="w-full max-w-md">
          <ErrorState message={error} onRetry={reload} />
        </Card>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center dark:bg-slate-950">
        <Link to="/">
          <Logo size="lg" />
        </Link>
        <Card className="mt-4 w-full max-w-md">
          <EmptyState
            icon={<Globe2 className="size-6" aria-hidden />}
            title={t('catalogue.notFoundTitle')}
            description={t('catalogue.notFoundDesc')}
            action={
              <Link to="/">
                <Button variant="outline" leftIcon={<ArrowLeft className="size-4" aria-hidden />}>
                  {t('catalogue.backHome')}
                </Button>
              </Link>
            }
          />
        </Card>
      </div>
    )
  }

  const { business, products } = data
  const address = [business.address, business.city, business.state].filter(Boolean).join(', ')
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
  const introMessage = t('catalogue.whatsappIntro', { business: business.name })

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Logo size="sm" />
          <span className="hidden text-[11px] text-slate-400 sm:inline">/ {business.name}</span>
          <div className="ml-auto flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
            <Button
              size="sm"
              variant="outline"
              onClick={() => void share()}
              leftIcon={
                copied ? <Check className="size-3.5" aria-hidden /> : <Share2 className="size-3.5" aria-hidden />
              }
            >
              <span className="hidden sm:inline">{t('catalogue.share')}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div style={{ backgroundColor: business.brandColor || '#4f46e5' }}>
          <div className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-black/10 via-transparent to-black/30" aria-hidden />
            <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-white sm:px-6 sm:py-14 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                {business.logoUrl ? (
                  <img
                    src={business.logoUrl}
                    alt={business.name}
                    className="size-16 shrink-0 rounded-2xl bg-white/20 object-cover sm:size-20"
                  />
                ) : (
                  <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 font-display text-2xl font-bold backdrop-blur sm:size-20">
                    {business.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <Badge tone="slate" className="!bg-white/20 !text-white !ring-white/30">
                    <Store className="size-3" aria-hidden />
                    {business.category}
                  </Badge>
                  <h1 className="mt-2 font-display text-3xl font-bold leading-tight sm:text-4xl">
                    {business.name}
                  </h1>
                  {business.description && (
                    <p className="mt-1.5 max-w-xl text-sm leading-6 text-white/85">
                      {business.description}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-white/80">
                    {address && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3.5" aria-hidden /> {address}
                      </span>
                    )}
                    {business.phone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="size-3.5" aria-hidden /> {business.phone}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {business.phone && (
                  <a href={whatsappLink(business.phone, introMessage)} target="_blank" rel="noreferrer">
                    <Button
                      size="md"
                      className="!bg-white !text-slate-900 hover:!bg-slate-100"
                      leftIcon={<MessageCircle className="size-4" aria-hidden />}
                    >
                      {t('catalogue.orderWhatsapp')}
                    </Button>
                  </a>
                )}
                {business.phone && (
                  <a href={`tel:${business.phone}`}>
                    <Button
                      size="md"
                      variant="ghost"
                      className="!border !border-white/40 !text-white hover:!bg-white/10"
                      leftIcon={<Phone className="size-4" aria-hidden />}
                    >
                      {t('catalogue.call')}
                    </Button>
                  </a>
                )}
                {address && (
                  <a href={mapUrl} target="_blank" rel="noreferrer">
                    <Button
                      size="md"
                      variant="ghost"
                      className="!border !border-white/40 !text-white hover:!bg-white/10"
                      leftIcon={<MapPin className="size-4" aria-hidden />}
                    >
                      {t('catalogue.visit')}
                    </Button>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600 dark:text-brand-400">
                {t('catalogue.productsTitle')}
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                {t('catalogue.productsTitle')}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {products.length} {t('common.items')}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder={t('catalogue.searchPlaceholder')}
                className="sm:w-64"
              />
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
                {[
                  { key: 'all' as const, label: t('catalogue.allItems') },
                  { key: 'product' as const, label: t('catalogue.productsOnly') },
                  { key: 'service' as const, label: t('catalogue.servicesOnly') },
                ].map((entry) => (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => setType(entry.key)}
                    className={
                      type === entry.key
                        ? 'rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                        : 'rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <Card className="mt-6">
              <EmptyState
                icon={products.length === 0 ? <Package className="size-6" aria-hidden /> : <SearchX className="size-6" aria-hidden />}
                title={products.length === 0 ? t('catalogue.emptyTitle') : t('common.noResults')}
                description={products.length === 0 ? t('catalogue.emptyDesc') : t('catalogue.searchPlaceholder')}
              />
            </Card>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  businessName={business.name}
                  phone={business.phone}
                />
              ))}
            </div>
          )}

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {t('catalogue.contactTitle')}
              </p>
              <div className="mt-3 space-y-2.5 text-sm">
                {business.phone && (
                  <a
                    href={`tel:${business.phone}`}
                    className="flex items-center gap-2 text-slate-700 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400"
                  >
                    <Phone className="size-4 shrink-0" aria-hidden /> {business.phone}
                  </a>
                )}
                {business.email && (
                  <a
                    href={`mailto:${business.email}`}
                    className="flex items-center gap-2 break-all text-slate-700 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400"
                  >
                    <Mail className="size-4 shrink-0" aria-hidden /> {business.email}
                  </a>
                )}
                {address && (
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start gap-2 text-slate-700 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400"
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> {address}
                  </a>
                )}
              </div>
            </Card>
            <Card className="flex flex-col justify-between gap-4 p-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {t('catalogue.getInTouch')}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {t('catalogue.whatsappIntro', { business: business.name })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {business.phone && (
                  <a href={whatsappLink(business.phone, introMessage)} target="_blank" rel="noreferrer">
                    <Button size="sm" leftIcon={<MessageCircle className="size-3.5" aria-hidden />}>
                      {t('catalogue.orderWhatsapp')}
                    </Button>
                  </a>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void share()}
                  leftIcon={<ExternalLink className="size-3.5" aria-hidden />}
                >
                  {t('catalogue.share')}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Logo size="sm" showText={false} />
            <span>{t('catalogue.poweredBy')}</span>
          </div>
          <Link to="/" className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
            {t('catalogue.backHome')}
          </Link>
        </div>
      </footer>
    </div>
  )
}
