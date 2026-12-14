import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { dataRepo } from '@/data'
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '@/config/constants'
import { expenseSchema, type ExpenseValues } from '@/lib/validators'
import { getErrorMessage, todayISO } from '@/lib/utils'
import type { Expense, PaymentMethod } from '@/types'
import { Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'

const asNumber = (value: unknown, fallback = 0) => {
  if (value === '' || value === null || value === undefined) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function ExpenseFormModal({
  businessId,
  expense,
  open,
  onClose,
  onSaved,
}: {
  businessId: string
  expense: Expense | null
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
  } = useForm<ExpenseValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: EXPENSE_CATEGORIES[0],
      vendor: '',
      description: '',
      amount: 0,
      paidOn: todayISO(),
      method: 'upi',
    },
  })

  useEffect(() => {
    if (!open) return
    setFormError(null)
    reset({
      category: expense?.category ?? EXPENSE_CATEGORIES[0],
      vendor: expense?.vendor ?? '',
      description: expense?.description ?? '',
      amount: expense?.amount ?? 0,
      paidOn: expense?.paidOn ?? todayISO(),
      method: (expense?.method ?? 'upi') as PaymentMethod,
    })
  }, [open, expense, reset])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      if (expense) {
        await dataRepo.updateExpense(expense.id, businessId, values)
        toast.success(t('expenses.updated'))
      } else {
        await dataRepo.createExpense(businessId, values)
        toast.success(t('expenses.created'))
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
      title={expense ? t('expenses.edit') : t('expenses.add')}
      description={t('expenses.subtitle')}
      busy={isSubmitting}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={() => void onSubmit()} isLoading={isSubmitting}>
            {expense ? t('common.save') : t('common.add')}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.category')} htmlFor="expense-category" error={errors.category?.message} required>
            <Select id="expense-category" {...register('category')}>
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </Select>
          </Field>
          <Field label={t('common.amount')} htmlFor="expense-amount" error={errors.amount?.message} required>
            <Input
              id="expense-amount"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              aria-invalid={Boolean(errors.amount)}
              {...register('amount', { setValueAs: (value) => asNumber(value, 0) })}
            />
          </Field>
        </div>
        <Field label={t('common.description')} htmlFor="expense-description" error={errors.description?.message} required>
          <Textarea
            id="expense-description"
            rows={2}
            placeholder={t('expenses.descriptionPlaceholder')}
            aria-invalid={Boolean(errors.description)}
            {...register('description')}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.vendor')} htmlFor="expense-vendor" error={errors.vendor?.message}>
            <Input id="expense-vendor" placeholder={t('expenses.vendorPlaceholder')} {...register('vendor')} />
          </Field>
          <Field label={t('expenses.date')} htmlFor="expense-date" error={errors.paidOn?.message} required>
            <Input id="expense-date" type="date" max={todayISO()} {...register('paidOn')} />
          </Field>
        </div>
        <Field label={t('payments.method')} htmlFor="expense-method" error={errors.method?.message} required>
          <Select id="expense-method" {...register('method')}>
            {PAYMENT_METHODS.map((method) => (
              <option key={method.value} value={method.value}>{t(method.labelKey)}</option>
            ))}
          </Select>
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
