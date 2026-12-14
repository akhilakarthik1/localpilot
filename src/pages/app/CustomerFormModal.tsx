import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { dataRepo } from '@/data'
import { customerSchema, type CustomerValues } from '@/lib/validators'
import { getErrorMessage } from '@/lib/utils'
import type { Customer } from '@/types'
import { Button, Field, Input, Modal, Textarea } from '@/components/ui'

export function CustomerFormModal({
  businessId,
  customer,
  open,
  onClose,
  onSaved,
}: {
  businessId: string
  customer: Customer | null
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
    formState: { errors, isSubmitting },
  } = useForm<CustomerValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      address: '',
      gstin: '',
      notes: '',
    },
  })

  useEffect(() => {
    if (!open) return
    setFormError(null)
    reset({
      name: customer?.name ?? '',
      phone: customer?.phone ?? '',
      email: customer?.email ?? '',
      address: customer?.address ?? '',
      gstin: customer?.gstin ?? '',
      notes: customer?.notes ?? '',
    })
  }, [open, customer, reset])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      if (customer) {
        await dataRepo.updateCustomer(customer.id, businessId, values)
        toast.success(t('customers.updated'))
      } else {
        await dataRepo.createCustomer(businessId, values)
        toast.success(t('customers.created'))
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
      title={customer ? t('customers.edit') : t('customers.add')}
      description={t('customers.subtitle')}
      busy={isSubmitting}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={() => void onSubmit()} isLoading={isSubmitting}>
            {customer ? t('common.save') : t('customers.add')}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label={t('common.name')} htmlFor="customer-name" error={errors.name?.message} required>
          <Input id="customer-name" autoFocus placeholder="Ramesh Gupta" aria-invalid={Boolean(errors.name)} {...register('name')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.phone')} htmlFor="customer-phone" error={errors.phone?.message} required>
            <Input id="customer-phone" type="tel" placeholder={t('customers.phonePlaceholder')} aria-invalid={Boolean(errors.phone)} {...register('phone')} />
          </Field>
          <Field label={t('common.email')} htmlFor="customer-email" error={errors.email?.message}>
            <Input id="customer-email" type="email" placeholder={t('customers.emailPlaceholder')} aria-invalid={Boolean(errors.email)} {...register('email')} />
          </Field>
        </div>
        <Field label={t('common.address')} htmlFor="customer-address" error={errors.address?.message}>
          <Input id="customer-address" placeholder={t('customers.addressPlaceholder')} {...register('address')} />
        </Field>
        <Field label={t('common.gstin')} htmlFor="customer-gstin" error={errors.gstin?.message} hint={t('common.optional')}>
          <Input id="customer-gstin" className="uppercase" maxLength={15} placeholder="36ABCDE1234F1Z5" {...register('gstin')} />
        </Field>
        <Field label={t('common.notes')} htmlFor="customer-notes" error={errors.notes?.message}>
          <Textarea id="customer-notes" rows={2} placeholder={t('customers.notesPlaceholder')} {...register('notes')} />
        </Field>
        {formError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {formError}
          </p>
        )}
      </form>
    </Modal>
  )
}
