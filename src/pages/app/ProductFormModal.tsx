import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { dataRepo } from '@/data'
import { PRODUCT_UNITS } from '@/config/constants'
import { productSchema, type ProductValues } from '@/lib/validators'
import { getErrorMessage } from '@/lib/utils'
import type { Product, ProductType } from '@/types'
import { Button, Checkbox, Field, Input, Modal, Select, Textarea } from '@/components/ui'

const asNumber = (value: unknown, fallback = 0) => {
  if (value === '' || value === null || value === undefined) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const asNullableNumber = (value: unknown) => {
  if (value === '' || value === null || value === undefined) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function ProductFormModal({
  businessId,
  product,
  open,
  onClose,
  onSaved,
}: {
  businessId: string
  product: Product | null
  open: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      sku: '',
      description: '',
      type: 'product',
      price: 0,
      cost: null,
      stock: null,
      unit: 'pc',
      active: true,
    },
  })

  const type = watch('type')
  const active = watch('active')

  useEffect(() => {
    if (!open) return
    setFormError(null)
    reset({
      name: product?.name ?? '',
      sku: product?.sku ?? '',
      description: product?.description ?? '',
      type: product?.type ?? 'product',
      price: product?.price ?? 0,
      cost: product?.cost ?? null,
      stock: product?.stock ?? null,
      unit: product?.unit ?? 'pc',
      active: product?.active ?? true,
    })
  }, [open, product, reset])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const payload = {
        ...values,
        stock: values.type === 'service' ? null : values.stock,
      }
      if (product) {
        await dataRepo.updateProduct(product.id, businessId, payload)
        toast.success(t('products.updated'))
      } else {
        await dataRepo.createProduct(businessId, payload)
        toast.success(t('products.created'))
      }
      onSaved()
      onClose()
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? t('products.edit') : t('products.add')}
      description={t('products.subtitle')}
      size="lg"
      busy={isSubmitting}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={() => void onSubmit()} isLoading={isSubmitting}>
            {product ? t('common.save') : t('common.add')}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label={t('common.name')} htmlFor="product-name" error={errors.name?.message} required>
          <Input
            id="product-name"
            autoFocus
            placeholder={t('products.namePlaceholder')}
            aria-invalid={Boolean(errors.name)}
            {...register('name')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.type')} htmlFor="product-type" error={errors.type?.message}>
            <Select id="product-type" {...register('type')}>
              <option value="product">{t('type.product')}</option>
              <option value="service">{t('type.service')}</option>
            </Select>
          </Field>
          <Field label={t('products.sku')} htmlFor="product-sku" error={errors.sku?.message} hint={t('common.optional')}>
            <Input
              id="product-sku"
              className="uppercase"
              placeholder={t('products.skuPlaceholder')}
              {...register('sku')}
            />
          </Field>
        </div>

        <Field label={t('common.description')} htmlFor="product-description" error={errors.description?.message} hint={t('common.optional')}>
          <Textarea
            id="product-description"
            rows={2}
            placeholder={t('products.namePlaceholder')}
            {...register('description')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t('common.price')} htmlFor="product-price" error={errors.price?.message} hint={t('products.priceHint')} required>
            <Input
              id="product-price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              aria-invalid={Boolean(errors.price)}
              {...register('price', { setValueAs: (value) => asNumber(value, 0) })}
            />
          </Field>
          <Field label={t('common.cost')} htmlFor="product-cost" error={errors.cost?.message} hint={t('products.costHint')}>
            <Input
              id="product-cost"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              {...register('cost', { setValueAs: asNullableNumber })}
            />
          </Field>
          <Field label={t('common.unit')} htmlFor="product-unit" error={errors.unit?.message} required>
            <Select id="product-unit" {...register('unit')}>
              {PRODUCT_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t('common.stock')}
            htmlFor="product-stock"
            error={errors.stock?.message}
            hint={type === 'service' ? t('products.noStock') : t('products.stockHint')}
          >
            <Input
              id="product-stock"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              disabled={type === 'service'}
              {...register('stock', { setValueAs: asNullableNumber })}
            />
          </Field>
          <div className="flex items-end pb-2.5">
            <Checkbox
              checked={active}
              onChange={(event) => setValue('active', event.target.checked)}
              label={t('common.active')}
              description={type === ('service' as ProductType) ? t('type.service') : t('type.product')}
            />
          </div>
        </div>

        {formError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {formError}
          </p>
        )}
      </form>
    </Modal>
  )
}
