import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useFieldArray, useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowLeft,
  Calculator,
  Plus,
  ShoppingBag,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useBusiness } from '@/contexts/AuthContext'
import { dataRepo } from '@/data'
import { GST_RATES } from '@/config/constants'
import { useAsyncData, useDocumentTitle } from '@/hooks'
import { computeOrderTotals } from '@/lib/totals'
import { formatINR, getErrorMessage } from '@/lib/utils'
import { orderSchema, type OrderValues } from '@/lib/validators'
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  PageSkeleton,
  Select,
  Textarea,
} from '@/components/ui'

const asNumber = (value: unknown, fallback = 0) => {
  if (value === '' || value === null || value === undefined) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function itemError(
  errors: FieldErrors<OrderValues>,
  index: number,
  key: 'name' | 'quantity' | 'unitPrice',
): string | undefined {
  const items = errors.items
  if (!Array.isArray(items)) return undefined
  return items[index]?.[key]?.message
}

export default function OrderCreatePage() {
  const { t } = useTranslation()
  useDocumentTitle(t('orders.createTitle'))
  const navigate = useNavigate()
  const { business } = useBusiness()
  const [searchParams] = useSearchParams()
  const preselectedCustomer = searchParams.get('customer') ?? ''

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [customers, products] = await Promise.all([
      dataRepo.listCustomers(business.id),
      dataRepo.listProducts(business.id),
    ])
    return { customers, products }
  }, [business.id])

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OrderValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      customerId: preselectedCustomer,
      items: [{ productId: null, name: '', quantity: 1, unitPrice: 0 }],
      discount: 0,
      taxRate: 0,
      notes: '',
      status: 'pending',
    },
    mode: 'onTouched',
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const watchedItems = watch('items')
  const discount = watch('discount')
  const taxRate = watch('taxRate')

  const totals = useMemo(
    () =>
      computeOrderTotals(
        (watchedItems ?? []).map((item) => ({
          quantity: Number(item?.quantity) || 0,
          unitPrice: Number(item?.unitPrice) || 0,
        })),
        Number(discount) || 0,
        Number(taxRate) || 0,
      ),
    [watchedItems, discount, taxRate],
  )

  useEffect(() => {
    if (preselectedCustomer) setValue('customerId', preselectedCustomer)
  }, [preselectedCustomer, setValue])

  if (loading) return <PageSkeleton />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const customers = data?.customers ?? []
  const products = (data?.products ?? []).filter((product) => product.active)

  if (customers.length === 0) {
    return (
      <div className="space-y-6">
        <Link
          to="/app/orders"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          {t('nav.orders')}
        </Link>
        <Card>
          <EmptyState
            icon={<UserPlus className="size-6" aria-hidden />}
            title={t('orders.noCustomersTitle')}
            description={t('orders.noCustomersDesc')}
            action={
              <Link to="/app/customers">
                <Button leftIcon={<UserPlus className="size-4" aria-hidden />}>{t('customers.add')}</Button>
              </Link>
            }
          />
        </Card>
      </div>
    )
  }

  const onSubmit = handleSubmit(async (values) => {
    const customer = customers.find((entry) => entry.id === values.customerId)
    if (!customer) return
    try {
      const order = await dataRepo.createOrder(business.id, {
        customerId: customer.id,
        customerName: customer.name,
        items: values.items.map((item) => ({
          productId: item.productId ?? null,
          name: item.name.trim(),
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
        })),
        discount: Number(values.discount) || 0,
        taxRate: Number(values.taxRate) || 0,
        notes: values.notes.trim(),
        status: values.status,
      })
      toast.success(t('orders.created', { number: order.orderNumber }))
      navigate(`/app/orders/${order.id}`, { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  })

  const pickProduct = (index: number, productId: string) => {
    const product = products.find((entry) => entry.id === productId)
    if (!product) {
      setValue(`items.${index}.productId`, null)
      return
    }
    setValue(`items.${index}.productId`, product.id)
    setValue(`items.${index}.name`, product.name, { shouldValidate: true })
    setValue(`items.${index}.unitPrice`, product.price, { shouldValidate: true })
  }

  return (
    <div className="space-y-6">
      <Link
        to="/app/orders"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        {t('nav.orders')}
      </Link>

      <PageHeader title={t('orders.createTitle')} description={t('orders.createSubtitle')} />

      <form onSubmit={onSubmit} noValidate>
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <Card>
              <CardHeader title={t('orders.selectCustomer')} description={t('orders.chooseCustomer')} />
              <div className="p-5">
                <Field htmlFor="order-customer" error={errors.customerId?.message} required>
                  <Select
                    id="order-customer"
                    aria-invalid={Boolean(errors.customerId)}
                    {...register('customerId')}
                  >
                    <option value="">{t('orders.chooseCustomer')}</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} · {customer.phone}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </Card>

            <Card>
              <CardHeader
                title={t('orders.addItems')}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      append({ productId: null, name: '', quantity: 1, unitPrice: 0 })
                    }
                    leftIcon={<Plus className="size-4" aria-hidden />}
                  >
                    {t('orders.addItemBtn')}
                  </Button>
                }
              />

              <div className="space-y-4 p-4 sm:p-5">
                {fields.map((field, index) => {
                  const line = watchedItems?.[index]
                  const lineTotal =
                    (Number(line?.quantity) || 0) * (Number(line?.unitPrice) || 0)
                  return (
                    <div
                      key={field.id}
                      className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          {t('common.item')} {index + 1}
                        </p>
                        {fields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            className="inline-flex size-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                            aria-label={t('common.remove')}
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        )}
                      </div>

                      {products.length > 0 && (
                        <Field label={t('orders.chooseProduct')} htmlFor={`order-product-${index}`} className="mb-3">
                          <Select
                            id={`order-product-${index}`}
                            value=""
                            onChange={(event) => pickProduct(index, event.target.value)}
                          >
                            <option value="">{t('orders.chooseProduct')}</option>
                            {products.map((product) => (
                              <option key={product.id} value={product.id}>
                                {product.name} · {formatINR(product.price)} / {product.unit}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      )}

                      <div className="grid gap-3 sm:grid-cols-[1fr_100px_130px]">
                        <Field
                          label={t('orders.itemName')}
                          htmlFor={`order-item-name-${index}`}
                          error={itemError(errors, index, 'name')}
                          required
                        >
                          <Input
                            id={`order-item-name-${index}`}
                            placeholder={t('products.namePlaceholder')}
                            aria-invalid={Boolean(itemError(errors, index, 'name'))}
                            {...register(`items.${index}.name`)}
                          />
                        </Field>
                        <Field
                          label={t('orders.quantity')}
                          htmlFor={`order-item-qty-${index}`}
                          error={itemError(errors, index, 'quantity')}
                          required
                        >
                          <Input
                            id={`order-item-qty-${index}`}
                            type="number"
                            min="0.01"
                            step="0.01"
                            inputMode="decimal"
                            aria-invalid={Boolean(itemError(errors, index, 'quantity'))}
                            {...register(`items.${index}.quantity`, {
                              setValueAs: (value) => asNumber(value, 0),
                            })}
                          />
                        </Field>
                        <Field
                          label={t('orders.itemPrice')}
                          htmlFor={`order-item-price-${index}`}
                          error={itemError(errors, index, 'unitPrice')}
                          required
                        >
                          <Input
                            id={`order-item-price-${index}`}
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            aria-invalid={Boolean(itemError(errors, index, 'unitPrice'))}
                            {...register(`items.${index}.unitPrice`, {
                              setValueAs: (value) => asNumber(value, 0),
                            })}
                          />
                        </Field>
                      </div>

                      <p className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                        <span className="text-slate-400">{t('orders.lineTotal')}</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {formatINR(lineTotal)}
                        </span>
                      </p>
                    </div>
                  )
                })}
              </div>
            </Card>

            <Card>
              <CardHeader title={t('common.notes')} />
              <div className="p-5">
                <Field htmlFor="order-notes" error={errors.notes?.message}>
                  <Textarea
                    id="order-notes"
                    rows={2}
                    placeholder={t('orders.notesPlaceholder')}
                    {...register('notes')}
                  />
                </Field>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="xl:sticky xl:top-24">
              <CardHeader title={t('orders.summary')} action={<Calculator className="size-4 text-slate-400" aria-hidden />} />
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t('orders.discount')} htmlFor="order-discount" error={errors.discount?.message}>
                    <Input
                      id="order-discount"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      {...register('discount', { setValueAs: (value) => asNumber(value, 0) })}
                    />
                  </Field>
                  <Field label={t('orders.taxRate')} htmlFor="order-tax">
                    <Select id="order-tax" {...register('taxRate', { setValueAs: (value) => asNumber(value, 0) })}>
                      {GST_RATES.map((rate) => (
                        <option key={rate} value={rate}>
                          {rate}%
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Field label={t('orders.statusLabel')} htmlFor="order-status" hint={t('orders.statusHint')}>
                  <Select id="order-status" {...register('status')}>
                    <option value="pending">{t('status.pending')}</option>
                    <option value="confirmed">{t('status.confirmed')}</option>
                    <option value="completed">{t('status.completed')}</option>
                    <option value="cancelled">{t('status.cancelled')}</option>
                  </Select>
                </Field>

                <dl className="space-y-2.5 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">{t('common.subtotal')}</dt>
                    <dd className="font-medium text-slate-900 dark:text-white">{formatINR(totals.subtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">{t('common.discount')}</dt>
                    <dd className="text-rose-600 dark:text-rose-400">− {formatINR(totals.discount)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">
                      {t('common.tax')} ({totals.taxRate}%)
                    </dt>
                    <dd className="font-medium text-slate-900 dark:text-white">{formatINR(totals.taxAmount)}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <dt className="font-semibold text-slate-900 dark:text-white">{t('orders.orderTotal')}</dt>
                    <dd className="font-display text-xl font-bold text-brand-600 dark:text-brand-400">
                      {formatINR(totals.total)}
                    </dd>
                  </div>
                </dl>

                <Button type="submit" fullWidth size="lg" isLoading={isSubmitting} leftIcon={<ShoppingBag className="size-4" aria-hidden />}>
                  {isSubmitting ? t('orders.creating') : t('orders.create')}
                </Button>
                <p className="text-center text-[11px] leading-5 text-slate-400">
                  {t('common.amountPaid')}: {t('orders.recordPayment')} — {t('payments.subtitle')}
                </p>
              </div>
            </Card>
          </div>
        </div>
      </form>
    </div>
  )
}
