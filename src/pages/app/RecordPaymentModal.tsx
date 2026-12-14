import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { dataRepo } from '@/data'
import { PAYMENT_METHODS } from '@/config/constants'
import { paymentSchema, type PaymentValues } from '@/lib/validators'
import { formatINR, getErrorMessage, todayISO } from '@/lib/utils'
import type { Order, PaymentMethod } from '@/types'
import { Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'

const asNumber = (value: unknown, fallback = 0) => {
  if (value === '' || value === null || value === undefined) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const balanceOf = (order: Order) => Math.max(order.total - order.paidAmount, 0)

export function RecordPaymentModal({
  businessId,
  orders,
  preselectedOrderId,
  open,
  onClose,
  onSaved,
}: {
  businessId: string
  orders: Order[]
  preselectedOrderId?: string
  open: boolean
  onClose: () => void
  onSaved: () => Promise<void> | void
}) {
  const { t } = useTranslation()
  const [formError, setFormError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(preselectedOrderId ?? null)

  const payableOrders = useMemo(
    () => orders.filter((order) => order.status !== 'cancelled' && balanceOf(order) > 0),
    [orders],
  )

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PaymentValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: 0,
      method: 'upi',
      reference: '',
      paidOn: todayISO(),
      notes: '',
    },
  })

  const selectedOrder =
    payableOrders.find((order) => order.id === selectedId) ?? payableOrders[0]
  const outstanding = selectedOrder ? balanceOf(selectedOrder) : 0

  useEffect(() => {
    if (!open) return
    setFormError(null)
    const initial =
      payableOrders.find((order) => order.id === preselectedOrderId) ?? payableOrders[0]
    setSelectedId(initial?.id ?? null)
    reset({
      amount: initial ? balanceOf(initial) : 0,
      method: 'upi',
      reference: '',
      paidOn: todayISO(),
      notes: '',
    })
  }, [open, preselectedOrderId, payableOrders, reset])

  const onOrderChange = (orderId: string) => {
    setSelectedId(orderId)
    const order = payableOrders.find((entry) => entry.id === orderId)
    setValue('amount', order ? balanceOf(order) : 0, { shouldValidate: true })
  }

  const onSubmit = handleSubmit(async (values) => {
    if (!selectedOrder) {
      setFormError(t('invoices.noOrdersDesc'))
      return
    }
    if (Number(values.amount) > outstanding + 0.005) {
      setFormError(t('payments.moreThanOutstanding'))
      return
    }
    setFormError(null)
    try {
      await dataRepo.recordPayment({
        businessId,
        orderId: selectedOrder.id,
        amount: Number(values.amount),
        method: values.method as PaymentMethod,
        reference: values.reference,
        paidOn: values.paidOn,
        notes: values.notes,
      })
      toast.success(t('payments.recorded', { amount: formatINR(Number(values.amount)) }))
      await onSaved()
      onClose()
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('payments.recordTitle')}
      description={t('payments.recordSubtitle')}
      busy={isSubmitting}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={() => void onSubmit()} isLoading={isSubmitting} disabled={!selectedOrder}>
            {t('payments.record')}
          </Button>
        </>
      }
    >
      {payableOrders.length === 0 ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          {t('payments.noOutstandingDesc')}
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label={t('payments.selectOrder')} htmlFor="payment-order" required>
            <Select
              id="payment-order"
              value={selectedOrder?.id ?? ''}
              onChange={(event) => onOrderChange(event.target.value)}
            >
              {payableOrders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.orderNumber} · {order.customerName} · {formatINR(balanceOf(order))} {t('common.balance').toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t('payments.amount')}
              htmlFor="payment-amount"
              error={errors.amount?.message}
              hint={`${t('orders.balanceDue')}: ${formatINR(outstanding)}`}
              required
            >
              <Input
                id="payment-amount"
                type="number"
                min="0.01"
                step="0.01"
                max={outstanding}
                inputMode="decimal"
                aria-invalid={Boolean(errors.amount)}
                {...register('amount', { setValueAs: (value) => asNumber(value, 0) })}
              />
            </Field>
            <Field label={t('payments.method')} htmlFor="payment-method" error={errors.method?.message} required>
              <Select id="payment-method" {...register('method')}>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {t(method.labelKey)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('payments.reference')} htmlFor="payment-reference" error={errors.reference?.message}>
              <Input
                id="payment-reference"
                placeholder={t('payments.referencePlaceholder')}
                {...register('reference')}
              />
            </Field>
            <Field label={t('payments.date')} htmlFor="payment-date" error={errors.paidOn?.message} required>
              <Input id="payment-date" type="date" max={todayISO()} {...register('paidOn')} />
            </Field>
          </div>

          <Field label={t('payments.notes')} htmlFor="payment-notes" error={errors.notes?.message}>
            <Textarea id="payment-notes" rows={2} {...register('notes')} />
          </Field>

          {formError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
              {formError}
            </p>
          )}
        </form>
      )}
    </Modal>
  )
}
