import { z } from 'zod'

// ────────────────────────────── shared fields ──────────────────────────────
export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter an email address')
  .email('Enter a valid email address')

export const optionalEmailSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), {
    message: 'Enter a valid email address',
  })

export const phoneSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || /^[+]?[\d\s-]{6,16}$/.test(value), {
    message: 'Enter a valid phone number',
  })

export const requiredPhoneSchema = z
  .string()
  .trim()
  .min(6, 'Enter a phone number')
  .refine((value) => /^[+]?[\d\s-]{6,16}$/.test(value), {
    message: 'Enter a valid phone number',
  })

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number')

// ──────────────────────────────── auth ─────────────────────────────────────
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name').max(80),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
export type RegisterValues = z.infer<typeof registerSchema>

export const forgotPasswordSchema = z.object({ email: emailSchema })

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name').max(80),
  phone: phoneSchema,
})

// ─────────────────────────────── onboarding ───────────────────────────────
export const businessDetailsSchema = z.object({
  name: z.string().trim().min(2, 'Business name is required').max(120),
  category: z.string().min(1, 'Choose a category'),
  description: z.string().trim().max(600, 'Keep it under 600 characters'),
  phone: requiredPhoneSchema,
  email: optionalEmailSchema,
})

export const businessAddressSchema = z.object({
  address: z.string().trim().min(3, 'Enter your address').max(300),
  city: z.string().trim().min(2, 'Enter your city').max(80),
  state: z.string().min(1, 'Choose your state'),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
  gstin: z
    .string()
    .trim()
    .refine((value) => value === '' || /^[0-9A-Z]{15}$/.test(value.toUpperCase()), {
      message: 'GSTIN must be 15 characters',
    }),
  upiId: z.string().trim().max(120),
})

export const businessBrandingSchema = z.object({
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Choose a valid colour'),
  defaultLanguage: z.enum(['en', 'te']),
  catalogueEnabled: z.boolean(),
})

// ───────────────────────────── business settings ───────────────────────────
export const businessSettingsSchema = z.object({
  name: z.string().trim().min(2, 'Business name is required').max(120),
  category: z.string().min(1, 'Choose a category'),
  description: z.string().trim().max(600, 'Keep it under 600 characters'),
  phone: requiredPhoneSchema,
  email: optionalEmailSchema,
  address: z.string().trim().min(3, 'Enter your address').max(300),
  city: z.string().trim().min(2, 'Enter your city').max(80),
  state: z.string().min(1, 'Choose your state'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
  gstin: z
    .string()
    .trim()
    .refine((value) => value === '' || /^[0-9A-Z]{15}$/.test(value.toUpperCase()), {
      message: 'GSTIN must be 15 characters',
    }),
  upiId: z.string().trim().max(120),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Choose a valid colour'),
  defaultLanguage: z.enum(['en', 'te']),
  catalogueEnabled: z.boolean(),
  logoUrl: z.string().trim().max(300),
  orderPrefix: z
    .string()
    .trim()
    .regex(/^[A-Z0-9]{2,6}$/, 'Use 2–6 uppercase letters or digits'),
  invoicePrefix: z
    .string()
    .trim()
    .regex(/^[A-Z0-9]{2,6}$/, 'Use 2–6 uppercase letters or digits'),
})
export type BusinessSettingsValues = z.infer<typeof businessSettingsSchema>

// ──────────────────────────────── customers ────────────────────────────────
export const customerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required').max(120),
  phone: requiredPhoneSchema,
  email: optionalEmailSchema,
  address: z.string().trim().max(300),
  gstin: z.string().trim().max(20),
  notes: z.string().trim().max(500),
})
export type CustomerValues = z.infer<typeof customerSchema>

// ──────────────────────────────── products ─────────────────────────────────
export const productSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(160),
  sku: z.string().trim().max(40),
  description: z.string().trim().max(500),
  type: z.enum(['product', 'service']),
  price: z.number({ message: 'Enter a price' }).min(0, 'Price cannot be negative'),
  cost: z.number().min(0, 'Cost cannot be negative').nullable(),
  stock: z.number().min(0, 'Stock cannot be negative').nullable(),
  unit: z.string().trim().min(1, 'Choose a unit').max(20),
  active: z.boolean(),
})
export type ProductValues = z.infer<typeof productSchema>

// ───────────────────────────────── orders ──────────────────────────────────
export const orderItemSchema = z.object({
  productId: z.string().nullable(),
  name: z.string().trim().min(1, 'Item name is required').max(200),
  quantity: z.number({ message: 'Enter a quantity' }).positive('Quantity must be greater than 0'),
  unitPrice: z.number({ message: 'Enter a price' }).min(0, 'Price cannot be negative'),
})

export const orderSchema = z.object({
  customerId: z.string().min(1, 'Choose a customer'),
  items: z.array(orderItemSchema).min(1, 'Add at least one item'),
  discount: z.number().min(0, 'Discount cannot be negative'),
  taxRate: z.number().min(0).max(100),
  notes: z.string().trim().max(500),
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
})
export type OrderValues = z.infer<typeof orderSchema>

// ──────────────────────────────── payments ─────────────────────────────────
export const paymentSchema = z.object({
  amount: z.number({ message: 'Enter an amount' }).positive('Amount must be greater than 0'),
  method: z.enum(['cash', 'upi', 'card', 'bank', 'other']),
  reference: z.string().trim().max(120),
  paidOn: z.string().min(1, 'Choose a date'),
  notes: z.string().trim().max(300),
})
export type PaymentValues = z.infer<typeof paymentSchema>

// ──────────────────────────────── expenses ─────────────────────────────────
export const expenseSchema = z.object({
  category: z.string().min(1, 'Choose a category'),
  vendor: z.string().trim().max(120),
  description: z.string().trim().min(1, 'Add a short description').max(300),
  amount: z.number({ message: 'Enter an amount' }).positive('Amount must be greater than 0'),
  paidOn: z.string().min(1, 'Choose a date'),
  method: z.enum(['cash', 'upi', 'card', 'bank', 'other']),
})
export type ExpenseValues = z.infer<typeof expenseSchema>

// ──────────────────────────── subscription request ─────────────────────────
export const subscriptionRequestSchema = z.object({
  planId: z.string().min(1, 'Choose a plan'),
  paymentReference: z
    .string()
    .trim()
    .min(4, 'Enter the UPI/UTR reference')
    .max(80, 'Keep it under 80 characters'),
  note: z.string().trim().max(300),
})
export type SubscriptionRequestValues = z.infer<typeof subscriptionRequestSchema>

// ───────────────────────────────── invites ─────────────────────────────────
export const inviteTokenSchema = z.object({
  token: z.string().trim().uuid('Enter a valid invite link or code'),
})

// ───────────────────────────────── plans ───────────────────────────────────
export const planEditorSchema = z.object({
  name: z.string().trim().min(2, 'Plan name is required').max(40),
  tagline: z.string().trim().max(120),
  priceInr: z.number().min(0, 'Price cannot be negative'),
  maxCustomers: z.number().int('Use a whole number').min(1, 'At least 1'),
  maxProducts: z.number().int('Use a whole number').min(1, 'At least 1'),
  maxStaff: z.number().int('Use a whole number').min(0, 'Cannot be negative'),
  expensesEnabled: z.boolean(),
  catalogueEnabled: z.boolean(),
  customBranding: z.boolean(),
  prioritySupport: z.boolean(),
  isActive: z.boolean(),
})
export type PlanEditorValues = z.infer<typeof planEditorSchema>
