import type {
  AdminBusinessRow,
  Business,
  BusinessInvite,
  CatalogueBusiness,
  CatalogueProduct,
  CreateBusinessInput,
  CreateOrderInput,
  Customer,
  CustomerInput,
  Expense,
  ExpenseInput,
  Invoice,
  InvoiceStatus,
  Member,
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  Plan,
  PlanInput,
  Product,
  ProductInput,
  Profile,
  ProfileInput,
  RecordPaymentInput,
  SubscriptionRequest,
  UpdateBusinessInput,
  Workspace,
} from '@/types'
import type { CataloguePayload, CreateRequestInput, DataRepo } from './repo'
import { requireSupabase } from './supabaseClient'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>

const db = () => requireSupabase()

function fail(message: string, error: { message: string } | null): never {
  if (error?.message) throw new Error(error.message)
  throw new Error(message)
}

// ───────────────────────────────── mappers ─────────────────────────────────
function mapProfile(row: Row): Profile {
  return {
    id: row.id,
    email: row.email ?? '',
    fullName: row.full_name ?? '',
    phone: row.phone ?? '',
    avatarUrl: row.avatar_url ?? null,
    isSuperAdmin: Boolean(row.is_super_admin),
    createdAt: row.created_at,
  }
}

function mapPlan(row: Row): Plan {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline ?? '',
    priceInr: Number(row.price_inr ?? 0),
    interval: 'month',
    maxCustomers: Number(row.max_customers ?? 0),
    maxProducts: Number(row.max_products ?? 0),
    maxStaff: Number(row.max_staff ?? 0),
    expensesEnabled: Boolean(row.expenses_enabled),
    catalogueEnabled: Boolean(row.catalogue_enabled),
    customBranding: Boolean(row.custom_branding),
    prioritySupport: Boolean(row.priority_support),
    features: Array.isArray(row.features) ? row.features : [],
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
  }
}

function mapBusiness(row: Row): Business {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    slug: row.slug,
    category: row.category ?? '',
    description: row.description ?? '',
    phone: row.phone ?? '',
    email: row.email ?? '',
    address: row.address ?? '',
    city: row.city ?? '',
    state: row.state ?? '',
    pincode: row.pincode ?? '',
    gstin: row.gstin ?? '',
    upiId: row.upi_id ?? '',
    logoUrl: row.logo_url ?? '',
    brandColor: row.brand_color ?? '#4f46e5',
    planId: row.plan_id,
    subscriptionStatus: row.subscription_status,
    subscriptionEndsAt: row.subscription_ends_at ?? null,
    catalogueEnabled: Boolean(row.catalogue_enabled),
    currency: 'INR',
    defaultLanguage: row.default_language === 'te' ? 'te' : 'en',
    orderPrefix: row.order_prefix ?? 'ORD',
    invoicePrefix: row.invoice_prefix ?? 'INV',
    isArchived: Boolean(row.is_archived),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapMember(row: Row): Member {
  return {
    id: row.id,
    businessId: row.business_id,
    userId: row.user_id,
    role: row.role,
    email: row.email ?? '',
    fullName: row.full_name ?? '',
    createdAt: row.created_at,
  }
}

function mapInvite(row: Row): BusinessInvite {
  return {
    id: row.id,
    businessId: row.business_id,
    token: row.token,
    role: 'staff',
    createdBy: row.created_by,
    expiresAt: row.expires_at,
    usedBy: row.used_by ?? null,
    usedAt: row.used_at ?? null,
    revoked: Boolean(row.revoked),
    createdAt: row.created_at,
  }
}

function mapCustomer(row: Row): Customer {
  return {
    id: row.id,
    businessId: row.business_id,
    name: row.name,
    phone: row.phone ?? '',
    email: row.email ?? '',
    address: row.address ?? '',
    gstin: row.gstin ?? '',
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapProduct(row: Row): Product {
  return {
    id: row.id,
    businessId: row.business_id,
    name: row.name,
    sku: row.sku ?? '',
    description: row.description ?? '',
    type: row.type === 'service' ? 'service' : 'product',
    price: Number(row.price ?? 0),
    cost: row.cost === null ? null : Number(row.cost),
    stock: row.stock === null ? null : Number(row.stock),
    unit: row.unit ?? 'pc',
    active: Boolean(row.active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapOrderItem(row: Row): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id ?? null,
    name: row.name,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
    total: Number(row.total),
  }
}

function mapOrder(row: Row): Order {
  return {
    id: row.id,
    businessId: row.business_id,
    customerId: row.customer_id ?? null,
    customerName: row.customer_name ?? '',
    orderNumber: row.order_number,
    status: row.status,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    taxRate: Number(row.tax_rate),
    taxAmount: Number(row.tax_amount),
    total: Number(row.total),
    paidAmount: Number(row.paid_amount),
    paymentStatus: row.payment_status,
    notes: row.notes ?? '',
    items: Array.isArray(row.order_items)
      ? (row.order_items as Row[]).map(mapOrderItem)
      : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapInvoice(row: Row): Invoice {
  return {
    id: row.id,
    businessId: row.business_id,
    orderId: row.order_id,
    customerId: row.customer_id ?? null,
    customerName: row.customer_name ?? '',
    invoiceNumber: row.invoice_number,
    status: row.status,
    issueDate: row.issue_date,
    dueDate: row.due_date ?? null,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    taxRate: Number(row.tax_rate),
    taxAmount: Number(row.tax_amount),
    total: Number(row.total),
    paidAmount: Number(row.paid_amount),
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapPayment(row: Row): Payment {
  return {
    id: row.id,
    businessId: row.business_id,
    customerId: row.customer_id ?? null,
    orderId: row.order_id ?? null,
    invoiceId: row.invoice_id ?? null,
    amount: Number(row.amount),
    method: row.method,
    reference: row.reference ?? '',
    paidOn: row.paid_on,
    notes: row.notes ?? '',
    createdBy: row.created_by ?? null,
    createdAt: row.created_at,
  }
}

function mapExpense(row: Row): Expense {
  return {
    id: row.id,
    businessId: row.business_id,
    category: row.category ?? '',
    vendor: row.vendor ?? '',
    description: row.description ?? '',
    amount: Number(row.amount),
    paidOn: row.paid_on,
    method: row.method,
    createdBy: row.created_by ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapRequest(row: Row, extras?: { businessName?: string; requestedByName?: string }): SubscriptionRequest {
  return {
    id: row.id,
    businessId: row.business_id,
    businessName: extras?.businessName ?? row.business_name,
    requestedBy: row.requested_by,
    requestedByName: extras?.requestedByName ?? row.requested_by_name,
    planId: row.plan_id,
    amountInr: Number(row.amount_inr),
    paymentReference: row.payment_reference ?? '',
    note: row.note ?? '',
    status: row.status,
    reviewedBy: row.reviewed_by ?? null,
    reviewedAt: row.reviewed_at ?? null,
    adminNote: row.admin_note ?? '',
    createdAt: row.created_at,
  }
}

// ─────────────────────────────── repository ────────────────────────────────
export class SupabaseRepo implements DataRepo {
  readonly mode = 'supabase' as const

  // ─────────────────────────── workspace & profile ──────────────────────────
  async getWorkspace(userId: string): Promise<Workspace> {
    const [profileRes, memberRes] = await Promise.all([
      db().from('profiles').select('*').eq('id', userId).maybeSingle(),
      db().from('business_members').select('*').eq('user_id', userId).maybeSingle(),
    ])
    if (profileRes.error) fail('Profile not found.', profileRes.error)
    if (!profileRes.data) throw new Error('Profile not found.')
    if (memberRes.error) fail('Could not load your workspace.', memberRes.error)

    const membership = memberRes.data ? mapMember(memberRes.data) : null
    let business: Business | null = null
    let plan: Plan | null = null

    if (membership) {
      const businessRes = await db()
        .from('businesses')
        .select('*')
        .eq('id', membership.businessId)
        .maybeSingle()
      if (businessRes.error) fail('Could not load your business.', businessRes.error)
      if (businessRes.data) {
        business = mapBusiness(businessRes.data)
        const planRes = await db()
          .from('subscription_plans')
          .select('*')
          .eq('id', business.planId)
          .maybeSingle()
        if (!planRes.error && planRes.data) plan = mapPlan(planRes.data)
      }
    }

    return { profile: mapProfile(profileRes.data), business, membership, plan }
  }

  async updateProfile(input: ProfileInput): Promise<Profile> {
    const { data: userData, error: userError } = await db().auth.getUser()
    if (userError || !userData.user) throw new Error('Your session has expired. Please sign in again.')

    const { data, error } = await db()
      .from('profiles')
      .update({ full_name: input.fullName.trim(), phone: input.phone.trim() })
      .eq('id', userData.user.id)
      .select('*')
      .single()
    if (error) fail('Could not update your profile.', error)

    await db()
      .from('business_members')
      .update({ full_name: input.fullName.trim() })
      .eq('user_id', userData.user.id)

    return mapProfile(data)
  }

  async getPlans(): Promise<Plan[]> {
    const { data, error } = await db()
      .from('subscription_plans')
      .select('*')
      .order('sort_order', { ascending: true })
    if (error) fail('Could not load plans.', error)
    return (data ?? []).map(mapPlan)
  }

  async updatePlan(planId: string, input: PlanInput): Promise<Plan> {
    const { data, error } = await db()
      .from('subscription_plans')
      .update({
        name: input.name.trim(),
        tagline: input.tagline.trim(),
        price_inr: Math.round(input.priceInr),
        max_customers: Math.round(input.maxCustomers),
        max_products: Math.round(input.maxProducts),
        max_staff: Math.round(input.maxStaff),
        expenses_enabled: input.expensesEnabled,
        catalogue_enabled: input.catalogueEnabled,
        custom_branding: input.customBranding,
        priority_support: input.prioritySupport,
        is_active: input.isActive,
      })
      .eq('id', planId)
      .select('*')
      .single()
    if (error) fail('Could not update the plan.', error)
    return mapPlan(data)
  }

  // ─────────────────────────────── onboarding ───────────────────────────────
  async createBusiness(input: CreateBusinessInput): Promise<Business> {
    const { data: userData, error: userError } = await db().auth.getUser()
    if (userError || !userData.user) throw new Error('Your session has expired. Please sign in again.')

    const { data, error } = await db()
      .from('businesses')
      .insert({
        owner_id: userData.user.id,
        name: input.name.trim(),
        slug: input.slug,
        category: input.category,
        description: input.description.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        address: input.address.trim(),
        city: input.city.trim(),
        state: input.state,
        pincode: input.pincode.trim(),
        gstin: input.gstin.trim().toUpperCase() || null,
        upi_id: input.upiId.trim() || null,
        logo_url: null,
        brand_color: input.brandColor,
        plan_id: 'free',
        subscription_status: 'active',
        catalogue_enabled: false,
        default_language: input.defaultLanguage,
        order_prefix: (input.orderPrefix || 'ORD').toUpperCase(),
        invoice_prefix: (input.invoicePrefix || 'INV').toUpperCase(),
      })
      .select('*')
      .single()
    if (error) fail('Could not create your workspace.', error)
    return mapBusiness(data)
  }

  async updateBusiness(businessId: string, input: UpdateBusinessInput): Promise<Business> {
    const patch: Row = {}
    if (input.name !== undefined) patch.name = input.name.trim()
    if (input.category !== undefined) patch.category = input.category
    if (input.description !== undefined) patch.description = input.description.trim()
    if (input.phone !== undefined) patch.phone = input.phone.trim()
    if (input.email !== undefined) patch.email = input.email.trim()
    if (input.address !== undefined) patch.address = input.address.trim()
    if (input.city !== undefined) patch.city = input.city.trim()
    if (input.state !== undefined) patch.state = input.state
    if (input.pincode !== undefined) patch.pincode = input.pincode.trim()
    if (input.gstin !== undefined) patch.gstin = input.gstin.trim().toUpperCase() || null
    if (input.upiId !== undefined) patch.upi_id = input.upiId.trim() || null
    if (input.logoUrl !== undefined) patch.logo_url = input.logoUrl.trim() || null
    if (input.brandColor !== undefined) patch.brand_color = input.brandColor
    if (input.catalogueEnabled !== undefined) patch.catalogue_enabled = input.catalogueEnabled
    if (input.defaultLanguage !== undefined) patch.default_language = input.defaultLanguage
    if (input.orderPrefix !== undefined) patch.order_prefix = input.orderPrefix.toUpperCase()
    if (input.invoicePrefix !== undefined) patch.invoice_prefix = input.invoicePrefix.toUpperCase()

    const { data, error } = await db()
      .from('businesses')
      .update(patch)
      .eq('id', businessId)
      .select('*')
      .single()
    if (error) fail('Could not update your business.', error)
    return mapBusiness(data)
  }

  // ───────────────────────────────── team ───────────────────────────────────
  async listMembers(businessId: string): Promise<Member[]> {
    const { data, error } = await db()
      .from('business_members')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: true })
    if (error) fail('Could not load your team.', error)
    return (data ?? []).map(mapMember)
  }

  async listInvites(businessId: string): Promise<BusinessInvite[]> {
    const { data, error } = await db()
      .from('business_invites')
      .select('*')
      .eq('business_id', businessId)
      .eq('revoked', false)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
    if (error) fail('Could not load invites.', error)
    return (data ?? []).map(mapInvite)
  }

  async createInvite(businessId: string): Promise<BusinessInvite> {
    const { data: userData, error: userError } = await db().auth.getUser()
    if (userError || !userData.user) throw new Error('Your session has expired. Please sign in again.')

    const { data, error } = await db()
      .from('business_invites')
      .insert({ business_id: businessId, role: 'staff', created_by: userData.user.id })
      .select('*')
      .single()
    if (error) fail('Could not create an invite.', error)
    return mapInvite(data)
  }

  async revokeInvite(inviteId: string, businessId: string): Promise<void> {
    const { error } = await db()
      .from('business_invites')
      .update({ revoked: true })
      .eq('id', inviteId)
      .eq('business_id', businessId)
    if (error) fail('Could not revoke the invite.', error)
  }

  async removeMember(memberId: string, businessId: string): Promise<void> {
    const { error } = await db()
      .from('business_members')
      .delete()
      .eq('id', memberId)
      .eq('business_id', businessId)
      .eq('role', 'staff')
    if (error) fail('Could not remove this team member.', error)
  }

  async acceptInvite(token: string): Promise<string> {
    const { data, error } = await db().rpc('accept_business_invite', { p_token: token })
    if (error) fail('Could not accept this invite.', error)
    return String(data)
  }

  // ─────────────────────────────── customers ────────────────────────────────
  async listCustomers(businessId: string): Promise<Customer[]> {
    const { data, error } = await db()
      .from('customers')
      .select('*')
      .eq('business_id', businessId)
      .order('name', { ascending: true })
    if (error) fail('Could not load customers.', error)
    return (data ?? []).map(mapCustomer)
  }

  async createCustomer(businessId: string, input: CustomerInput): Promise<Customer> {
    const { data, error } = await db()
      .from('customers')
      .insert({
        business_id: businessId,
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email.trim() || null,
        address: input.address.trim() || null,
        gstin: input.gstin.trim().toUpperCase() || null,
        notes: input.notes.trim() || null,
      })
      .select('*')
      .single()
    if (error) fail('Could not add the customer.', error)
    return mapCustomer(data)
  }

  async updateCustomer(id: string, businessId: string, input: CustomerInput): Promise<Customer> {
    const { data, error } = await db()
      .from('customers')
      .update({
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email.trim() || null,
        address: input.address.trim() || null,
        gstin: input.gstin.trim().toUpperCase() || null,
        notes: input.notes.trim() || null,
      })
      .eq('id', id)
      .eq('business_id', businessId)
      .select('*')
      .single()
    if (error) fail('Could not update the customer.', error)
    return mapCustomer(data)
  }

  async deleteCustomer(id: string, businessId: string): Promise<void> {
    const { error } = await db()
      .from('customers')
      .delete()
      .eq('id', id)
      .eq('business_id', businessId)
    if (error) fail('Could not delete the customer.', error)
  }

  // ──────────────────────────────── products ────────────────────────────────
  async listProducts(businessId: string): Promise<Product[]> {
    const { data, error } = await db()
      .from('products')
      .select('*')
      .eq('business_id', businessId)
      .order('name', { ascending: true })
    if (error) fail('Could not load products.', error)
    return (data ?? []).map(mapProduct)
  }

  async createProduct(businessId: string, input: ProductInput): Promise<Product> {
    const { data, error } = await db()
      .from('products')
      .insert({
        business_id: businessId,
        name: input.name.trim(),
        sku: input.sku.trim() || null,
        description: input.description.trim() || null,
        type: input.type,
        price: input.price,
        cost: input.cost,
        stock: input.stock,
        unit: input.unit.trim() || 'pc',
        active: input.active,
      })
      .select('*')
      .single()
    if (error) fail('Could not add the product.', error)
    return mapProduct(data)
  }

  async updateProduct(id: string, businessId: string, input: ProductInput): Promise<Product> {
    const { data, error } = await db()
      .from('products')
      .update({
        name: input.name.trim(),
        sku: input.sku.trim() || null,
        description: input.description.trim() || null,
        type: input.type,
        price: input.price,
        cost: input.cost,
        stock: input.stock,
        unit: input.unit.trim() || 'pc',
        active: input.active,
      })
      .eq('id', id)
      .eq('business_id', businessId)
      .select('*')
      .single()
    if (error) fail('Could not update the product.', error)
    return mapProduct(data)
  }

  async deleteProduct(id: string, businessId: string): Promise<void> {
    const { error } = await db()
      .from('products')
      .delete()
      .eq('id', id)
      .eq('business_id', businessId)
    if (error) fail('Could not delete the product.', error)
  }

  // ───────────────────────────────── orders ─────────────────────────────────
  async listOrders(businessId: string): Promise<Order[]> {
    const { data, error } = await db()
      .from('orders')
      .select('*, order_items(*)')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
    if (error) fail('Could not load orders.', error)
    return (data ?? []).map(mapOrder)
  }

  async createOrder(businessId: string, input: CreateOrderInput): Promise<Order> {
    const { data: customer, error: customerError } = await db()
      .from('customers')
      .select('id, name')
      .eq('id', input.customerId)
      .eq('business_id', businessId)
      .maybeSingle()
    if (customerError) fail('Could not verify the customer.', customerError)
    if (!customer) throw new Error('Choose a customer for this order.')

    const subtotal = input.items.reduce(
      (sum, item) => sum + Math.round(item.quantity * item.unitPrice * 100) / 100,
      0,
    )
    const discount = Math.min(Math.max(input.discount, 0), subtotal)
    const taxable = subtotal - discount
    const taxAmount = Math.round(taxable * (input.taxRate / 100) * 100) / 100
    const total = Math.round((taxable + taxAmount) * 100) / 100

    const { data: order, error: orderError } = await db()
      .from('orders')
      .insert({
        business_id: businessId,
        customer_id: customer.id,
        customer_name: customer.name,
        status: input.status,
        subtotal,
        discount,
        tax_rate: input.taxRate,
        tax_amount: taxAmount,
        total,
        notes: input.notes.trim() || null,
      })
      .select('*')
      .single()
    if (orderError) fail('Could not create the order.', orderError)

    const { data: items, error: itemError } = await db()
      .from('order_items')
      .insert(
        input.items.map((item) => ({
          order_id: order.id,
          business_id: businessId,
          product_id: item.productId,
          name: item.name.trim(),
          quantity: item.quantity,
          unit_price: item.unitPrice,
          total: Math.round(item.quantity * item.unitPrice * 100) / 100,
        })),
      )
      .select('*')
    if (itemError) {
      await db().from('orders').delete().eq('id', order.id)
      fail('Could not save the order items.', itemError)
    }

    return {
      ...mapOrder(order),
      items: (items ?? []).map(mapOrderItem),
    }
  }

  async updateOrderStatus(id: string, businessId: string, status: OrderStatus): Promise<void> {
    const { error } = await db()
      .from('orders')
      .update({ status })
      .eq('id', id)
      .eq('business_id', businessId)
    if (error) fail('Could not update the order status.', error)
  }

  async deleteOrder(id: string, businessId: string): Promise<void> {
    const { error } = await db().from('orders').delete().eq('id', id).eq('business_id', businessId)
    if (error) fail('Could not delete the order.', error)
  }

  // ──────────────────────────────── payments ────────────────────────────────
  async listPayments(businessId: string): Promise<Payment[]> {
    const { data, error } = await db()
      .from('payments')
      .select('*')
      .eq('business_id', businessId)
      .order('paid_on', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) fail('Could not load payments.', error)
    return (data ?? []).map(mapPayment)
  }

  async recordPayment(input: RecordPaymentInput): Promise<void> {
    const { error } = await db().rpc('record_payment', {
      p_business_id: input.businessId,
      p_order_id: input.orderId,
      p_amount: input.amount,
      p_method: input.method,
      p_reference: input.reference.trim(),
      p_paid_on: input.paidOn,
      p_notes: input.notes.trim(),
    })
    if (error) fail('Could not record the payment.', error)
  }

  async voidPayment(paymentId: string, _businessId: string): Promise<void> {
    const { error } = await db().rpc('void_payment', { p_payment_id: paymentId })
    if (error) fail('Could not void the payment.', error)
  }

  // ──────────────────────────────── invoices ────────────────────────────────
  async listInvoices(businessId: string): Promise<Invoice[]> {
    const { data, error } = await db()
      .from('invoices')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
    if (error) fail('Could not load invoices.', error)
    return (data ?? []).map(mapInvoice)
  }

  async createInvoice(
    businessId: string,
    orderId: string,
    dueDate: string,
    notes: string,
  ): Promise<Invoice> {
    const { data, error } = await db()
      .from('invoices')
      .insert({
        business_id: businessId,
        order_id: orderId,
        due_date: dueDate || null,
        notes: notes.trim() || null,
        status: 'sent',
      })
      .select('*')
      .single()
    if (error) fail('Could not create the invoice.', error)
    return mapInvoice(data)
  }

  async updateInvoiceStatus(
    id: string,
    businessId: string,
    status: InvoiceStatus,
  ): Promise<void> {
    const { error } = await db()
      .from('invoices')
      .update({ status })
      .eq('id', id)
      .eq('business_id', businessId)
    if (error) fail('Could not update the invoice.', error)
  }

  // ──────────────────────────────── expenses ────────────────────────────────
  async listExpenses(businessId: string): Promise<Expense[]> {
    const { data, error } = await db()
      .from('expenses')
      .select('*')
      .eq('business_id', businessId)
      .order('paid_on', { ascending: false })
    if (error) fail('Could not load expenses.', error)
    return (data ?? []).map(mapExpense)
  }

  async createExpense(businessId: string, input: ExpenseInput): Promise<Expense> {
    const { data, error } = await db()
      .from('expenses')
      .insert({
        business_id: businessId,
        category: input.category,
        vendor: input.vendor.trim() || null,
        description: input.description.trim(),
        amount: input.amount,
        paid_on: input.paidOn,
        method: input.method,
      })
      .select('*')
      .single()
    if (error) fail('Could not add the expense.', error)
    return mapExpense(data)
  }

  async updateExpense(id: string, businessId: string, input: ExpenseInput): Promise<Expense> {
    const { data, error } = await db()
      .from('expenses')
      .update({
        category: input.category,
        vendor: input.vendor.trim() || null,
        description: input.description.trim(),
        amount: input.amount,
        paid_on: input.paidOn,
        method: input.method,
      })
      .eq('id', id)
      .eq('business_id', businessId)
      .select('*')
      .single()
    if (error) fail('Could not update the expense.', error)
    return mapExpense(data)
  }

  async deleteExpense(id: string, businessId: string): Promise<void> {
    const { error } = await db()
      .from('expenses')
      .delete()
      .eq('id', id)
      .eq('business_id', businessId)
    if (error) fail('Could not delete the expense.', error)
  }

  // ───────────────────────────── subscriptions ──────────────────────────────
  async listRequests(businessId?: string): Promise<SubscriptionRequest[]> {
    let query = db().from('subscription_requests').select('*')
    if (businessId) query = query.eq('business_id', businessId)
    const { data, error } = await query.order('created_at', { ascending: false })
    if (error) fail('Could not load subscription requests.', error)

    const rows = (data ?? []) as Row[]
    if (!rows.length) return []

    const businessIds = [...new Set(rows.map((row) => row.business_id))]
    const userIds = [...new Set(rows.map((row) => row.requested_by))]
    const [businessRes, profileRes] = await Promise.all([
      db().from('businesses').select('id, name').in('id', businessIds),
      db().from('profiles').select('id, full_name').in('id', userIds),
    ])
    const businessNames = new Map<string, string>(
      (businessRes.data ?? []).map((row: Row) => [row.id, row.name]),
    )
    const profileNames = new Map<string, string>(
      (profileRes.data ?? []).map((row: Row) => [row.id, row.full_name]),
    )

    return rows.map((row) =>
      mapRequest(row, {
        businessName: businessNames.get(row.business_id),
        requestedByName: profileNames.get(row.requested_by),
      }),
    )
  }

  async createRequest(
    businessId: string,
    input: CreateRequestInput,
  ): Promise<SubscriptionRequest> {
    const { data: userData, error: userError } = await db().auth.getUser()
    if (userError || !userData.user) throw new Error('Your session has expired. Please sign in again.')

    const { data: plan, error: planError } = await db()
      .from('subscription_plans')
      .select('price_inr')
      .eq('id', input.planId)
      .maybeSingle()
    if (planError) fail('Could not verify the plan.', planError)
    if (!plan) throw new Error('Invalid plan.')

    const { data, error } = await db()
      .from('subscription_requests')
      .insert({
        business_id: businessId,
        requested_by: userData.user.id,
        plan_id: input.planId,
        amount_inr: plan.price_inr,
        payment_reference: input.paymentReference.trim(),
        note: input.note.trim() || null,
      })
      .select('*')
      .single()
    if (error) fail('Could not submit the subscription request.', error)
    return mapRequest(data)
  }

  async reviewRequest(requestId: string, approve: boolean, adminNote: string): Promise<void> {
    const { error } = await db().rpc('review_subscription_request', {
      p_request_id: requestId,
      p_approve: approve,
      p_admin_note: adminNote.trim(),
    })
    if (error) fail('Could not review the subscription request.', error)
  }

  // ───────────────────────────── super admin ────────────────────────────────
  async adminListBusinesses(): Promise<AdminBusinessRow[]> {
    const { data: businesses, error } = await db()
      .from('businesses')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) fail('Could not load businesses.', error)

    const rows = (businesses ?? []) as Row[]
    if (!rows.length) return []

    const businessIds = rows.map((row) => row.id)
    const [membersRes, customersRes, ordersRes, plansRes] = await Promise.all([
      db().from('business_members').select('*').in('business_id', businessIds),
      db().from('customers').select('business_id').in('business_id', businessIds),
      db().from('orders').select('business_id').in('business_id', businessIds),
      db().from('subscription_plans').select('*'),
    ])
    if (membersRes.error) fail('Could not load team members.', membersRes.error)
    if (customersRes.error) fail('Could not load customers.', customersRes.error)
    if (ordersRes.error) fail('Could not load orders.', ordersRes.error)

    const planNames = new Map<string, string>(
      (plansRes.data ?? []).map((row: Row) => [row.id, row.name]),
    )

    return rows.map((row) => {
      const members = (membersRes.data ?? []).filter((m: Row) => m.business_id === row.id)
      const owner = members.find((m: Row) => m.role === 'owner')
      return {
        business: mapBusiness(row),
        ownerName: owner?.full_name ?? '—',
        ownerEmail: owner?.email ?? '—',
        memberCount: members.length,
        customerCount: (customersRes.data ?? []).filter(
          (c: Row) => c.business_id === row.id,
        ).length,
        orderCount: (ordersRes.data ?? []).filter((o: Row) => o.business_id === row.id).length,
        planName: planNames.get(row.plan_id) ?? row.plan_id,
      }
    })
  }

  // ─────────────────────────── public catalogue ─────────────────────────────
  async getCatalogueBySlug(slug: string): Promise<CataloguePayload | null> {
    const { data: business, error } = await db()
      .from('catalogue_businesses')
      .select('*')
      .eq('slug', slug)
      .maybeSingle()
    if (error) fail('Could not load the catalogue.', error)
    if (!business) return null

    const { data: products, error: productError } = await db()
      .from('catalogue_products')
      .select('*')
      .eq('business_id', business.id)
      .order('name', { ascending: true })
    if (productError) fail('Could not load catalogue products.', productError)

    const catalogueBusiness: CatalogueBusiness = {
      id: business.id,
      name: business.name,
      slug: business.slug,
      category: business.category ?? '',
      description: business.description ?? '',
      phone: business.phone ?? '',
      email: business.email ?? '',
      address: business.address ?? '',
      city: business.city ?? '',
      state: business.state ?? '',
      logoUrl: business.logo_url ?? '',
      brandColor: business.brand_color ?? '#4f46e5',
      upiId: business.upi_id ?? '',
    }
    const catalogueProducts: CatalogueProduct[] = (products ?? []).map((row: Row) => ({
      id: row.id,
      businessId: row.business_id,
      name: row.name,
      description: row.description ?? '',
      type: row.type === 'service' ? 'service' : 'product',
      price: Number(row.price ?? 0),
      unit: row.unit ?? 'pc',
      stock: row.stock === null ? null : Number(row.stock),
    }))

    return { business: catalogueBusiness, products: catalogueProducts }
  }

  // ────────────────────────────── data export ───────────────────────────────
  async exportBusinessData(businessId: string): Promise<Record<string, unknown>> {
    const [businessRes, membersRes, customersRes, productsRes, ordersRes, invoicesRes, paymentsRes, expensesRes, requestsRes, plansRes] =
      await Promise.all([
        db().from('businesses').select('*').eq('id', businessId).maybeSingle(),
        db().from('business_members').select('*').eq('business_id', businessId),
        db().from('customers').select('*').eq('business_id', businessId),
        db().from('products').select('*').eq('business_id', businessId),
        db().from('orders').select('*, order_items(*)').eq('business_id', businessId),
        db().from('invoices').select('*').eq('business_id', businessId),
        db().from('payments').select('*').eq('business_id', businessId),
        db().from('expenses').select('*').eq('business_id', businessId),
        db().from('subscription_requests').select('*').eq('business_id', businessId),
        db().from('subscription_plans').select('*'),
      ])

    if (businessRes.error || !businessRes.data) fail('Could not export your data.', businessRes.error)
    if (customersRes.error) fail('Could not export your customers.', customersRes.error)
    if (productsRes.error) fail('Could not export your products.', productsRes.error)
    if (ordersRes.error) fail('Could not export your orders.', ordersRes.error)
    if (paymentsRes.error) fail('Could not export your payments.', paymentsRes.error)

    const business = mapBusiness(businessRes.data)
    const plan = (plansRes.data ?? []).find((row: Row) => row.id === business.planId)

    return {
      exportedAt: new Date().toISOString(),
      format: 'localpilot-export-v1',
      business,
      plan: plan ? mapPlan(plan) : null,
      members: (membersRes.data ?? []).map(mapMember),
      customers: (customersRes.data ?? []).map(mapCustomer),
      products: (productsRes.data ?? []).map(mapProduct),
      orders: (ordersRes.data ?? []).map(mapOrder),
      invoices: (invoicesRes.data ?? []).map(mapInvoice),
      payments: (paymentsRes.data ?? []).map(mapPayment),
      expenses: (expensesRes.data ?? []).map(mapExpense),
      subscriptionRequests: (requestsRes.data ?? []).map((row: Row) => mapRequest(row)),
    }
  }
}

export const supabaseRepo = new SupabaseRepo()
