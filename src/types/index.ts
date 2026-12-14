// ─────────────────────────── shared domain types ───────────────────────────
// These types mirror the Supabase schema (camelCase on the client) and are
// shared by the demo repository and the Supabase repository.

export type Language = 'en' | 'te'
export type ThemeMode = 'light' | 'dark' | 'system'
export type StaffRole = 'owner' | 'staff'
export type PlanId = string

export type SubscriptionStatus = 'active' | 'past_due' | 'canceled'
export type OrderStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled'
export type PaymentStatus = 'unpaid' | 'partial' | 'paid'
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank' | 'other'
export type RequestStatus = 'pending' | 'approved' | 'rejected'
export type ProductType = 'product' | 'service'

export interface Profile {
  id: string
  email: string
  fullName: string
  phone: string
  avatarUrl: string | null
  isSuperAdmin: boolean
  createdAt: string
}

export interface Plan {
  id: PlanId
  name: string
  tagline: string
  priceInr: number
  interval: 'month'
  maxCustomers: number
  maxProducts: number
  maxStaff: number
  expensesEnabled: boolean
  catalogueEnabled: boolean
  customBranding: boolean
  prioritySupport: boolean
  features: string[]
  sortOrder: number
  isActive: boolean
}

export interface Business {
  id: string
  ownerId: string
  name: string
  slug: string
  category: string
  description: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  pincode: string
  gstin: string
  upiId: string
  logoUrl: string
  brandColor: string
  planId: PlanId
  subscriptionStatus: SubscriptionStatus
  subscriptionEndsAt: string | null
  catalogueEnabled: boolean
  currency: 'INR'
  defaultLanguage: Language
  orderPrefix: string
  invoicePrefix: string
  isArchived: boolean
  createdAt: string
  updatedAt: string
}

export interface Member {
  id: string
  businessId: string
  userId: string
  role: StaffRole
  email: string
  fullName: string
  createdAt: string
}

export interface BusinessInvite {
  id: string
  businessId: string
  token: string
  role: 'staff'
  createdBy: string
  expiresAt: string
  usedBy: string | null
  usedAt: string | null
  revoked: boolean
  createdAt: string
}

export interface Customer {
  id: string
  businessId: string
  name: string
  phone: string
  email: string
  address: string
  gstin: string
  notes: string
  createdAt: string
  updatedAt: string
}

export interface Product {
  id: string
  businessId: string
  name: string
  sku: string
  description: string
  type: ProductType
  price: number
  cost: number | null
  stock: number | null
  unit: string
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface OrderItem {
  id: string
  orderId: string
  productId: string | null
  name: string
  quantity: number
  unitPrice: number
  total: number
}

export interface Order {
  id: string
  businessId: string
  customerId: string | null
  customerName: string
  orderNumber: string
  status: OrderStatus
  subtotal: number
  discount: number
  taxRate: number
  taxAmount: number
  total: number
  paidAmount: number
  paymentStatus: PaymentStatus
  notes: string
  items: OrderItem[]
  createdAt: string
  updatedAt: string
}

export interface Invoice {
  id: string
  businessId: string
  orderId: string
  customerId: string | null
  customerName: string
  invoiceNumber: string
  status: InvoiceStatus
  issueDate: string
  dueDate: string | null
  subtotal: number
  discount: number
  taxRate: number
  taxAmount: number
  total: number
  paidAmount: number
  notes: string
  createdAt: string
  updatedAt: string
}

export interface Payment {
  id: string
  businessId: string
  customerId: string | null
  orderId: string | null
  invoiceId: string | null
  amount: number
  method: PaymentMethod
  reference: string
  paidOn: string
  notes: string
  createdBy: string | null
  createdAt: string
}

export interface Expense {
  id: string
  businessId: string
  category: string
  vendor: string
  description: string
  amount: number
  paidOn: string
  method: PaymentMethod
  createdBy: string | null
  createdAt: string
  updatedAt: string
}

export interface SubscriptionRequest {
  id: string
  businessId: string
  businessName?: string
  requestedBy: string
  requestedByName?: string
  planId: PlanId
  amountInr: number
  paymentReference: string
  note: string
  status: RequestStatus
  reviewedBy: string | null
  reviewedAt: string | null
  adminNote: string
  createdAt: string
}

// ─────────────────────────────── workspace ─────────────────────────────────
export interface Workspace {
  profile: Profile
  business: Business | null
  membership: Member | null
  plan: Plan | null
}

export interface AdminBusinessRow {
  business: Business
  ownerName: string
  ownerEmail: string
  memberCount: number
  customerCount: number
  orderCount: number
  planName: string
}

// ───────────────────────────── public catalogue ────────────────────────────
export interface CatalogueBusiness {
  id: string
  name: string
  slug: string
  category: string
  description: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  logoUrl: string
  brandColor: string
  upiId: string
}

export interface CatalogueProduct {
  id: string
  businessId: string
  name: string
  description: string
  type: ProductType
  price: number
  unit: string
  stock: number | null
}

// ─────────────────────────────── input DTOs ────────────────────────────────
export interface CreateBusinessInput {
  name: string
  /** Optional client-generated slug; the repository sanitises/ensures uniqueness. */
  slug?: string
  category: string
  description: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  pincode: string
  gstin: string
  upiId: string
  brandColor: string
  catalogueEnabled: boolean
  defaultLanguage: Language
  orderPrefix: string
  invoicePrefix: string
}

export type UpdateBusinessInput = Partial<
  Omit<
    Business,
    | 'id'
    | 'ownerId'
    | 'planId'
    | 'subscriptionStatus'
    | 'subscriptionEndsAt'
    | 'createdAt'
    | 'updatedAt'
    | 'isArchived'
    | 'currency'
    | 'slug'
  >
>

export interface CustomerInput {
  name: string
  phone: string
  email: string
  address: string
  gstin: string
  notes: string
}

export interface ProductInput {
  name: string
  sku: string
  description: string
  type: ProductType
  price: number
  cost: number | null
  stock: number | null
  unit: string
  active: boolean
}

export interface OrderItemInput {
  productId: string | null
  name: string
  quantity: number
  unitPrice: number
}

export interface CreateOrderInput {
  customerId: string | null
  customerName: string
  items: OrderItemInput[]
  discount: number
  taxRate: number
  notes: string
  status: OrderStatus
}

export interface RecordPaymentInput {
  businessId: string
  orderId: string
  amount: number
  method: PaymentMethod
  reference: string
  paidOn: string
  notes: string
}

export interface ExpenseInput {
  category: string
  vendor: string
  description: string
  amount: number
  paidOn: string
  method: PaymentMethod
}

export interface ProfileInput {
  fullName: string
  phone: string
}

export interface PlanInput {
  name: string
  tagline: string
  priceInr: number
  maxCustomers: number
  maxProducts: number
  maxStaff: number
  expensesEnabled: boolean
  catalogueEnabled: boolean
  customBranding: boolean
  prioritySupport: boolean
  isActive: boolean
}
