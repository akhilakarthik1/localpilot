import { computeOrderTotals } from '@/lib/totals'
import { randomSuffix, round2, slugify, uuid } from '@/lib/utils'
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
import type { DemoDatabase, DemoUser } from './demoDb'
import type { CataloguePayload, CreateRequestInput, DataRepo } from './repo'
import { getDemoDb, resetDemoStore, saveDemoDb } from './demoStore'

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const now = () => new Date().toISOString()
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()

const PAYMENT_METHODS = ['cash', 'upi', 'card', 'bank', 'other'] as const
const ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'completed', 'cancelled']

export class DemoRepo implements DataRepo {
  readonly mode = 'demo' as const

  // ────────────────────────────── store helpers ─────────────────────────────
  private async tx<T>(fn: (db: DemoDatabase) => T | Promise<T>): Promise<T> {
    const draft = copy(await getDemoDb())
    const result = await fn(draft)
    await saveDemoDb(draft)
    return result === undefined ? result : copy(result)
  }

  private profileOf(user: DemoUser): Profile {
    const { passwordHash: _passwordHash, ...profile } = user
    return profile
  }

  private currentUser(db: DemoDatabase): DemoUser {
    const user = db.users.find((entry) => entry.id === db.sessionUserId)
    if (!user) throw new Error('Your session has expired. Please sign in again.')
    return user
  }

  private membership(db: DemoDatabase, businessId: string): Member {
    const user = this.currentUser(db)
    const member = db.members.find(
      (entry) => entry.businessId === businessId && entry.userId === user.id,
    )
    if (!member) throw new Error('You do not have access to this workspace.')
    return member
  }

  private requireOwner(db: DemoDatabase, businessId: string): Member {
    const member = this.membership(db, businessId)
    if (member.role !== 'owner') {
      throw new Error('Only the business owner can do this.')
    }
    return member
  }

  private requireAdmin(db: DemoDatabase): DemoUser {
    const user = this.currentUser(db)
    if (!user.isSuperAdmin) throw new Error('Super admin access required.')
    return user
  }

  private business(db: DemoDatabase, businessId: string): Business {
    const business = db.businesses.find((entry) => entry.id === businessId)
    if (!business) throw new Error('Business not found.')
    return business
  }

  private planOf(db: DemoDatabase, business: Business): Plan {
    return db.plans.find((plan) => plan.id === business.planId) ?? db.plans[0]
  }

  private canTrade(business: Business): boolean {
    if (business.isArchived || business.subscriptionStatus !== 'active') return false
    if (business.planId === 'free') return true
    return Boolean(
      business.subscriptionEndsAt &&
        new Date(business.subscriptionEndsAt).getTime() > Date.now(),
    )
  }

  private requireTrade(db: DemoDatabase, businessId: string): Business {
    const business = this.business(db, businessId)
    if (!this.canTrade(business)) {
      throw new Error('Your subscription is inactive. Renew your plan to continue.')
    }
    return business
  }

  private requireFeature(db: DemoDatabase, businessId: string, _feature: 'expenses') {
    const business = this.requireTrade(db, businessId)
    const plan = this.planOf(db, business)
    if (!plan.expensesEnabled) {
      throw new Error('Expenses are available on the Starter plan and above.')
    }
    return business
  }

  private nextNumber(db: DemoDatabase, business: Business, type: 'order' | 'invoice') {
    const key = `${business.id}:${type}`
    const counter = db.counters[key] ?? { order: 0, invoice: 0 }
    counter[type] += 1
    db.counters[key] = counter
    const prefix = type === 'order' ? business.orderPrefix : business.invoicePrefix
    return `${prefix}-${String(counter[type]).padStart(4, '0')}`
  }

  // ─────────────────────────── workspace & profile ──────────────────────────
  async getWorkspace(userId: string): Promise<Workspace> {
    const db = await getDemoDb()
    if (db.sessionUserId !== userId) {
      throw new Error('Your session has expired. Please sign in again.')
    }
    const user = db.users.find((entry) => entry.id === userId)
    if (!user) throw new Error('Profile not found.')

    const membership = db.members.find((entry) => entry.userId === userId) ?? null
    const business = membership
      ? (db.businesses.find((entry) => entry.id === membership.businessId) ?? null)
      : null
    const plan = business
      ? (db.plans.find((entry) => entry.id === business.planId) ?? null)
      : null

    return copy({
      profile: this.profileOf(user),
      business,
      membership,
      plan,
    })
  }

  async updateProfile(input: ProfileInput): Promise<Profile> {
    return this.tx((db) => {
      const user = this.currentUser(db)
      user.fullName = input.fullName.trim()
      user.phone = input.phone.trim()
      for (const member of db.members) {
        if (member.userId === user.id) member.fullName = user.fullName
      }
      return this.profileOf(user)
    })
  }

  async getPlans(): Promise<Plan[]> {
    const db = await getDemoDb()
    return copy(db.plans.sort((a, b) => a.sortOrder - b.sortOrder))
  }

  async updatePlan(planId: string, input: PlanInput): Promise<Plan> {
    return this.tx((db) => {
      this.requireAdmin(db)
      const plan = db.plans.find((entry) => entry.id === planId)
      if (!plan) throw new Error('Plan not found.')
      plan.name = input.name.trim()
      plan.tagline = input.tagline.trim()
      plan.priceInr = Math.round(input.priceInr)
      plan.maxCustomers = Math.round(input.maxCustomers)
      plan.maxProducts = Math.round(input.maxProducts)
      plan.maxStaff = Math.round(input.maxStaff)
      plan.expensesEnabled = input.expensesEnabled
      plan.catalogueEnabled = input.catalogueEnabled
      plan.customBranding = input.customBranding
      plan.prioritySupport = input.prioritySupport
      plan.isActive = input.isActive
      return plan
    })
  }

  // ─────────────────────────────── onboarding ───────────────────────────────
  async createBusiness(input: CreateBusinessInput): Promise<Business> {
    return this.tx((db) => {
      const user = this.currentUser(db)
      if (db.members.some((member) => member.userId === user.id)) {
        throw new Error('You already belong to a workspace.')
      }

      const base = slugify(input.name) || 'business'
      let slug = base.length >= 3 ? base.slice(0, 48) : `business-${randomSuffix(4)}`
      while (db.businesses.some((business) => business.slug === slug)) {
        slug = `${base.slice(0, 40)}-${randomSuffix(4)}`
      }

      const plan = db.plans.find((entry) => entry.id === 'free') ?? db.plans[0]
      const timestamp = now()

      const business: Business = {
        id: uuid(),
        ownerId: user.id,
        name: input.name.trim(),
        slug,
        category: input.category,
        description: input.description.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        address: input.address.trim(),
        city: input.city.trim(),
        state: input.state,
        pincode: input.pincode.trim(),
        gstin: input.gstin.trim().toUpperCase(),
        upiId: input.upiId.trim(),
        logoUrl: '',
        brandColor: input.brandColor,
        planId: plan.id,
        subscriptionStatus: 'active',
        subscriptionEndsAt: null,
        catalogueEnabled: input.catalogueEnabled && plan.catalogueEnabled,
        currency: 'INR',
        defaultLanguage: input.defaultLanguage,
        orderPrefix: (input.orderPrefix || 'ORD').toUpperCase(),
        invoicePrefix: (input.invoicePrefix || 'INV').toUpperCase(),
        isArchived: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      db.businesses.push(business)
      db.members.push({
        id: uuid(),
        businessId: business.id,
        userId: user.id,
        role: 'owner',
        email: user.email,
        fullName: user.fullName,
        createdAt: timestamp,
      })
      db.counters[`${business.id}:order`] = { order: 0, invoice: 0 }

      return business
    })
  }

  async updateBusiness(
    businessId: string,
    input: UpdateBusinessInput,
  ): Promise<Business> {
    return this.tx((db) => {
      this.requireOwner(db, businessId)
      const business = this.business(db, businessId)
      const plan = this.planOf(db, business)

      if (input.catalogueEnabled === true && !plan.catalogueEnabled) {
        throw new Error('The public catalogue is available on the Starter plan or above.')
      }
      if (
        input.brandColor &&
        input.brandColor !== business.brandColor &&
        !plan.customBranding
      ) {
        throw new Error('Custom branding is available on the Growth plan.')
      }

      const updated: Business = {
        ...business,
        ...input,
        id: business.id,
        ownerId: business.ownerId,
        slug: business.slug,
        planId: business.planId,
        subscriptionStatus: business.subscriptionStatus,
        subscriptionEndsAt: business.subscriptionEndsAt,
        currency: business.currency,
        isArchived: business.isArchived,
        createdAt: business.createdAt,
        updatedAt: now(),
      }

      db.businesses = db.businesses.map((entry) =>
        entry.id === businessId ? updated : entry,
      )
      return updated
    })
  }

  // ───────────────────────────────── team ───────────────────────────────────
  async listMembers(businessId: string): Promise<Member[]> {
    const db = await getDemoDb()
    this.membership(db, businessId)
    return copy(
      db.members
        .filter((member) => member.businessId === businessId)
        .sort((a, b) =>
          a.role === b.role ? a.createdAt.localeCompare(b.createdAt) : a.role === 'owner' ? -1 : 1,
        ),
    )
  }

  async listInvites(businessId: string): Promise<BusinessInvite[]> {
    const db = await getDemoDb()
    this.requireOwner(db, businessId)
    return copy(
      db.invites
        .filter(
          (invite) =>
            invite.businessId === businessId &&
            !invite.revoked &&
            !invite.usedAt &&
            new Date(invite.expiresAt).getTime() > Date.now(),
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    )
  }

  async createInvite(businessId: string): Promise<BusinessInvite> {
    return this.tx((db) => {
      const user = this.requireOwner(db, businessId)
      this.requireTrade(db, businessId)
      const business = this.business(db, businessId)
      const plan = this.planOf(db, business)
      const staffCount = db.members.filter(
        (member) => member.businessId === businessId && member.role === 'staff',
      ).length
      if (staffCount >= plan.maxStaff) {
        throw new Error(`Your plan includes ${plan.maxStaff} staff member(s). Upgrade to add more.`)
      }

      const invite: BusinessInvite = {
        id: uuid(),
        businessId,
        token: uuid(),
        role: 'staff',
        createdBy: user.id,
        expiresAt: daysFromNow(7),
        usedBy: null,
        usedAt: null,
        revoked: false,
        createdAt: now(),
      }
      db.invites.push(invite)
      return invite
    })
  }

  async revokeInvite(inviteId: string, businessId: string): Promise<void> {
    await this.tx((db) => {
      this.requireOwner(db, businessId)
      const invite = db.invites.find(
        (entry) => entry.id === inviteId && entry.businessId === businessId,
      )
      if (!invite) throw new Error('Invite not found.')
      invite.revoked = true
    })
  }

  async removeMember(memberId: string, businessId: string): Promise<void> {
    await this.tx((db) => {
      const owner = this.requireOwner(db, businessId)
      const member = db.members.find(
        (entry) => entry.id === memberId && entry.businessId === businessId,
      )
      if (!member) throw new Error('Team member not found.')
      if (member.role !== 'staff' || member.userId === owner.userId) {
        throw new Error('The business owner cannot be removed.')
      }
      db.members = db.members.filter((entry) => entry.id !== memberId)
    })
  }

  async acceptInvite(token: string): Promise<string> {
    return this.tx((db) => {
      const user = this.currentUser(db)
      const invite = db.invites.find((entry) => entry.token === token)
      if (!invite) throw new Error('Invite not found.')
      if (invite.revoked || invite.usedAt) {
        throw new Error('This invite has already been used or revoked.')
      }
      if (new Date(invite.expiresAt).getTime() < Date.now()) {
        throw new Error('This invite has expired.')
      }
      if (db.members.some((member) => member.userId === user.id)) {
        throw new Error('You already belong to a workspace.')
      }
      const business = this.business(db, invite.businessId)
      if (!this.canTrade(business)) throw new Error('This business is not active.')

      const plan = this.planOf(db, business)
      const staffCount = db.members.filter(
        (member) => member.businessId === business.id && member.role === 'staff',
      ).length
      if (staffCount >= plan.maxStaff) {
        throw new Error('This workspace has reached its staff limit.')
      }

      db.members.push({
        id: uuid(),
        businessId: business.id,
        userId: user.id,
        role: 'staff',
        email: user.email,
        fullName: user.fullName,
        createdAt: now(),
      })
      invite.usedBy = user.id
      invite.usedAt = now()
      return business.id
    })
  }

  // ─────────────────────────────── customers ────────────────────────────────
  async listCustomers(businessId: string): Promise<Customer[]> {
    const db = await getDemoDb()
    this.membership(db, businessId)
    return copy(
      db.customers
        .filter((customer) => customer.businessId === businessId)
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
  }

  async createCustomer(businessId: string, input: CustomerInput): Promise<Customer> {
    return this.tx((db) => {
      this.membership(db, businessId)
      const business = this.requireTrade(db, businessId)
      const plan = this.planOf(db, business)
      const count = db.customers.filter(
        (customer) => customer.businessId === businessId,
      ).length
      if (count >= plan.maxCustomers) {
        throw new Error(
          `Customer limit reached for your plan (${plan.maxCustomers}). Upgrade to add more.`,
        )
      }
      if (!input.name.trim()) throw new Error('Customer name is required.')

      const timestamp = now()
      const customer: Customer = {
        id: uuid(),
        businessId,
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        address: input.address.trim(),
        gstin: input.gstin.trim().toUpperCase(),
        notes: input.notes.trim(),
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      db.customers.push(customer)
      return customer
    })
  }

  async updateCustomer(
    id: string,
    businessId: string,
    input: CustomerInput,
  ): Promise<Customer> {
    return this.tx((db) => {
      this.membership(db, businessId)
      this.requireTrade(db, businessId)
      const customer = db.customers.find(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!customer) throw new Error('Customer not found.')

      customer.name = input.name.trim()
      customer.phone = input.phone.trim()
      customer.email = input.email.trim()
      customer.address = input.address.trim()
      customer.gstin = input.gstin.trim().toUpperCase()
      customer.notes = input.notes.trim()
      customer.updatedAt = now()
      return customer
    })
  }

  async deleteCustomer(id: string, businessId: string): Promise<void> {
    await this.tx((db) => {
      this.requireOwner(db, businessId)
      const exists = db.customers.some(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!exists) throw new Error('Customer not found.')
      db.customers = db.customers.filter((entry) => entry.id !== id)
      for (const order of db.orders) {
        if (order.customerId === id) order.customerId = null
      }
      for (const invoice of db.invoices) {
        if (invoice.customerId === id) invoice.customerId = null
      }
      for (const payment of db.payments) {
        if (payment.customerId === id) payment.customerId = null
      }
    })
  }

  // ──────────────────────────────── products ────────────────────────────────
  async listProducts(businessId: string): Promise<Product[]> {
    const db = await getDemoDb()
    this.membership(db, businessId)
    return copy(
      db.products
        .filter((product) => product.businessId === businessId)
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
  }

  async createProduct(businessId: string, input: ProductInput): Promise<Product> {
    return this.tx((db) => {
      this.membership(db, businessId)
      const business = this.requireTrade(db, businessId)
      const plan = this.planOf(db, business)
      const count = db.products.filter(
        (product) => product.businessId === businessId,
      ).length
      if (count >= plan.maxProducts) {
        throw new Error(
          `Product limit reached for your plan (${plan.maxProducts}). Upgrade to add more.`,
        )
      }
      if (!input.name.trim()) throw new Error('Product name is required.')
      if (
        input.sku.trim() &&
        db.products.some(
          (product) =>
            product.businessId === businessId &&
            product.sku.toLowerCase() === input.sku.trim().toLowerCase(),
        )
      ) {
        throw new Error('An item with this SKU already exists.')
      }

      const timestamp = now()
      const product: Product = {
        id: uuid(),
        businessId,
        name: input.name.trim(),
        sku: input.sku.trim(),
        description: input.description.trim(),
        type: input.type,
        price: round2(input.price),
        cost: input.cost === null ? null : round2(input.cost),
        stock: input.stock === null ? null : round2(input.stock),
        unit: input.unit.trim() || 'pc',
        active: input.active,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      db.products.push(product)
      return product
    })
  }

  async updateProduct(
    id: string,
    businessId: string,
    input: ProductInput,
  ): Promise<Product> {
    return this.tx((db) => {
      this.membership(db, businessId)
      this.requireTrade(db, businessId)
      const product = db.products.find(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!product) throw new Error('Product not found.')
      if (
        input.sku.trim() &&
        db.products.some(
          (entry) =>
            entry.businessId === businessId &&
            entry.id !== id &&
            entry.sku.toLowerCase() === input.sku.trim().toLowerCase(),
        )
      ) {
        throw new Error('An item with this SKU already exists.')
      }

      product.name = input.name.trim()
      product.sku = input.sku.trim()
      product.description = input.description.trim()
      product.type = input.type
      product.price = round2(input.price)
      product.cost = input.cost === null ? null : round2(input.cost)
      product.stock = input.stock === null ? null : round2(input.stock)
      product.unit = input.unit.trim() || 'pc'
      product.active = input.active
      product.updatedAt = now()
      return product
    })
  }

  async deleteProduct(id: string, businessId: string): Promise<void> {
    await this.tx((db) => {
      this.requireOwner(db, businessId)
      const exists = db.products.some(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!exists) throw new Error('Product not found.')
      db.products = db.products.filter((entry) => entry.id !== id)
      for (const order of db.orders) {
        for (const item of order.items) {
          if (item.productId === id) item.productId = null
        }
      }
    })
  }

  // ───────────────────────────────── orders ─────────────────────────────────
  async listOrders(businessId: string): Promise<Order[]> {
    const db = await getDemoDb()
    this.membership(db, businessId)
    return copy(
      db.orders
        .filter((order) => order.businessId === businessId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    )
  }

  async createOrder(businessId: string, input: CreateOrderInput): Promise<Order> {
    return this.tx((db) => {
      this.membership(db, businessId)
      const business = this.requireTrade(db, businessId)

      const customer = db.customers.find(
        (entry) => entry.id === input.customerId && entry.businessId === businessId,
      )
      if (!customer) throw new Error('Choose a customer for this order.')
      if (!ORDER_STATUSES.includes(input.status)) throw new Error('Invalid order status.')
      if (!input.items.length) throw new Error('Add at least one item.')

      for (const item of input.items) {
        if (!item.name.trim()) throw new Error('Every item needs a name.')
        if (!(item.quantity > 0)) throw new Error('Item quantity must be greater than zero.')
        if (item.unitPrice < 0) throw new Error('Item price cannot be negative.')
        if (
          item.productId &&
          !db.products.some(
            (product) =>
              product.id === item.productId && product.businessId === businessId,
          )
        ) {
          throw new Error('Product does not belong to this business.')
        }
      }

      const totals = computeOrderTotals(
        input.items.map((item) => ({
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        input.discount,
        input.taxRate,
      )

      const timestamp = now()
      const orderId = uuid()
      const order: Order = {
        id: orderId,
        businessId,
        customerId: customer.id,
        customerName: customer.name,
        orderNumber: this.nextNumber(db, business, 'order'),
        status: input.status,
        subtotal: totals.subtotal,
        discount: totals.discount,
        taxRate: totals.taxRate,
        taxAmount: totals.taxAmount,
        total: totals.total,
        paidAmount: 0,
        paymentStatus: 'unpaid',
        notes: input.notes.trim(),
        items: input.items.map((item) => ({
          id: uuid(),
          orderId,
          productId: item.productId,
          name: item.name.trim(),
          quantity: item.quantity,
          unitPrice: round2(item.unitPrice),
          total: round2(item.quantity * item.unitPrice),
        })),
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      db.orders.push(order)
      return order
    })
  }

  async updateOrderStatus(
    id: string,
    businessId: string,
    status: OrderStatus,
  ): Promise<void> {
    await this.tx((db) => {
      this.membership(db, businessId)
      this.requireTrade(db, businessId)
      if (!ORDER_STATUSES.includes(status)) throw new Error('Invalid order status.')
      const order = db.orders.find(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!order) throw new Error('Order not found.')
      order.status = status
      order.updatedAt = now()
    })
  }

  async deleteOrder(id: string, businessId: string): Promise<void> {
    await this.tx((db) => {
      this.requireOwner(db, businessId)
      const order = db.orders.find(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!order) throw new Error('Order not found.')

      const invoiceIds = db.invoices
        .filter((invoice) => invoice.orderId === id)
        .map((invoice) => invoice.id)
      db.invoices = db.invoices.filter((invoice) => invoice.orderId !== id)
      for (const payment of db.payments) {
        if (payment.orderId === id) payment.orderId = null
        if (payment.invoiceId && invoiceIds.includes(payment.invoiceId)) {
          payment.invoiceId = null
        }
      }
      db.orders = db.orders.filter((entry) => entry.id !== id)
    })
  }

  // ──────────────────────────────── payments ────────────────────────────────
  async listPayments(businessId: string): Promise<Payment[]> {
    const db = await getDemoDb()
    this.membership(db, businessId)
    return copy(
      db.payments
        .filter((payment) => payment.businessId === businessId)
        .sort((a, b) => b.paidOn.localeCompare(a.paidOn) || b.createdAt.localeCompare(a.createdAt)),
    )
  }

  async recordPayment(input: RecordPaymentInput): Promise<void> {
    await this.tx((db) => {
      this.membership(db, input.businessId)
      this.requireTrade(db, input.businessId)
      const user = this.currentUser(db)
      const order = db.orders.find(
        (entry) => entry.id === input.orderId && entry.businessId === input.businessId,
      )
      if (!order) throw new Error('Order not found.')
      if (order.status === 'cancelled') {
        throw new Error('Cannot record a payment on a cancelled order.')
      }
      if (!(input.amount > 0)) throw new Error('Payment amount must be greater than zero.')
      if (!PAYMENT_METHODS.includes(input.method)) throw new Error('Invalid payment method.')

      const outstanding = round2(order.total - order.paidAmount)
      if (outstanding <= 0) throw new Error('This order is already fully paid.')
      if (input.amount > outstanding + 0.005) {
        throw new Error('Amount exceeds the outstanding balance.')
      }

      const invoice = db.invoices.find(
        (entry) => entry.orderId === order.id && entry.status !== 'cancelled',
      )
      const payment: Payment = {
        id: uuid(),
        businessId: input.businessId,
        customerId: order.customerId,
        orderId: order.id,
        invoiceId: invoice?.id ?? null,
        amount: round2(input.amount),
        method: input.method,
        reference: input.reference.trim(),
        paidOn: input.paidOn,
        notes: input.notes.trim(),
        createdBy: user.id,
        createdAt: now(),
      }
      db.payments.push(payment)

      order.paidAmount = round2(order.paidAmount + input.amount)
      order.paymentStatus =
        order.paidAmount <= 0
          ? 'unpaid'
          : order.paidAmount < order.total
            ? 'partial'
            : 'paid'
      order.updatedAt = now()

      if (invoice) {
        invoice.paidAmount = round2(Math.min(invoice.total, invoice.paidAmount + input.amount))
        if (invoice.paidAmount >= invoice.total) invoice.status = 'paid'
        invoice.updatedAt = now()
      }
    })
  }

  async voidPayment(paymentId: string, businessId: string): Promise<void> {
    await this.tx((db) => {
      this.requireOwner(db, businessId)
      const payment = db.payments.find(
        (entry) => entry.id === paymentId && entry.businessId === businessId,
      )
      if (!payment) throw new Error('Payment not found.')

      if (payment.orderId) {
        const order = db.orders.find((entry) => entry.id === payment.orderId)
        if (order) {
          order.paidAmount = round2(Math.max(0, order.paidAmount - payment.amount))
          order.paymentStatus =
            order.paidAmount <= 0
              ? 'unpaid'
              : order.paidAmount < order.total
                ? 'partial'
                : 'paid'
          order.updatedAt = now()
        }
        const invoice = payment.orderId
          ? db.invoices.find((entry) => entry.orderId === payment.orderId)
          : null
        if (invoice) {
          invoice.paidAmount = round2(Math.max(0, invoice.paidAmount - payment.amount))
          if (invoice.status === 'paid' && invoice.paidAmount < invoice.total) {
            invoice.status = 'sent'
          }
          invoice.updatedAt = now()
        }
      }

      db.payments = db.payments.filter((entry) => entry.id !== paymentId)
    })
  }

  // ──────────────────────────────── invoices ────────────────────────────────
  async listInvoices(businessId: string): Promise<Invoice[]> {
    const db = await getDemoDb()
    this.membership(db, businessId)
    return copy(
      db.invoices
        .filter((invoice) => invoice.businessId === businessId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    )
  }

  async createInvoice(
    businessId: string,
    orderId: string,
    dueDate: string,
    notes: string,
  ): Promise<Invoice> {
    return this.tx((db) => {
      this.membership(db, businessId)
      const business = this.requireTrade(db, businessId)
      const order = db.orders.find(
        (entry) => entry.id === orderId && entry.businessId === businessId,
      )
      if (!order) throw new Error('Order not found.')
      if (order.status === 'cancelled') throw new Error('Cannot invoice a cancelled order.')
      if (db.invoices.some((invoice) => invoice.orderId === orderId)) {
        throw new Error('This order already has an invoice.')
      }

      const timestamp = now()
      const invoice: Invoice = {
        id: uuid(),
        businessId,
        orderId,
        customerId: order.customerId,
        customerName: order.customerName,
        invoiceNumber: this.nextNumber(db, business, 'invoice'),
        status: order.paidAmount >= order.total ? 'paid' : 'sent',
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: dueDate || null,
        subtotal: order.subtotal,
        discount: order.discount,
        taxRate: order.taxRate,
        taxAmount: order.taxAmount,
        total: order.total,
        paidAmount: order.paidAmount,
        notes,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      db.invoices.push(invoice)
      return invoice
    })
  }

  async updateInvoiceStatus(
    id: string,
    businessId: string,
    status: InvoiceStatus,
  ): Promise<void> {
    await this.tx((db) => {
      this.membership(db, businessId)
      this.requireTrade(db, businessId)
      if (status !== 'sent' && status !== 'cancelled') {
        throw new Error('This invoice status cannot be set manually.')
      }
      const invoice = db.invoices.find(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!invoice) throw new Error('Invoice not found.')
      invoice.status = status
      invoice.updatedAt = now()
    })
  }

  // ──────────────────────────────── expenses ────────────────────────────────
  async listExpenses(businessId: string): Promise<Expense[]> {
    const db = await getDemoDb()
    this.requireOwner(db, businessId)
    this.requireFeature(db, businessId, 'expenses')
    return copy(
      db.expenses
        .filter((expense) => expense.businessId === businessId)
        .sort((a, b) => b.paidOn.localeCompare(a.paidOn)),
    )
  }

  async createExpense(businessId: string, input: ExpenseInput): Promise<Expense> {
    return this.tx((db) => {
      this.requireOwner(db, businessId)
      this.requireFeature(db, businessId, 'expenses')
      const user = this.currentUser(db)
      if (!(input.amount > 0)) throw new Error('Expense amount must be greater than zero.')
      if (!input.description.trim()) throw new Error('Expense description is required.')

      const timestamp = now()
      const expense: Expense = {
        id: uuid(),
        businessId,
        category: input.category,
        vendor: input.vendor.trim(),
        description: input.description.trim(),
        amount: round2(input.amount),
        paidOn: input.paidOn,
        method: input.method,
        createdBy: user.id,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      db.expenses.push(expense)
      return expense
    })
  }

  async updateExpense(
    id: string,
    businessId: string,
    input: ExpenseInput,
  ): Promise<Expense> {
    return this.tx((db) => {
      this.requireOwner(db, businessId)
      this.requireFeature(db, businessId, 'expenses')
      const expense = db.expenses.find(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!expense) throw new Error('Expense not found.')
      if (!(input.amount > 0)) throw new Error('Expense amount must be greater than zero.')

      expense.category = input.category
      expense.vendor = input.vendor.trim()
      expense.description = input.description.trim()
      expense.amount = round2(input.amount)
      expense.paidOn = input.paidOn
      expense.method = input.method
      expense.updatedAt = now()
      return expense
    })
  }

  async deleteExpense(id: string, businessId: string): Promise<void> {
    await this.tx((db) => {
      this.requireOwner(db, businessId)
      const exists = db.expenses.some(
        (entry) => entry.id === id && entry.businessId === businessId,
      )
      if (!exists) throw new Error('Expense not found.')
      db.expenses = db.expenses.filter((entry) => entry.id !== id)
    })
  }

  // ───────────────────────────── subscriptions ──────────────────────────────
  async listRequests(businessId?: string): Promise<SubscriptionRequest[]> {
    const db = await getDemoDb()
    const user = this.currentUser(db)

    let rows: SubscriptionRequest[]
    if (businessId) {
      if (!user.isSuperAdmin) {
        const member = this.membership(db, businessId)
        if (member.role !== 'owner') throw new Error('Only the business owner can view billing.')
      }
      rows = db.requests.filter((request) => request.businessId === businessId)
    } else {
      if (!user.isSuperAdmin) throw new Error('Super admin access required.')
      rows = db.requests
    }

    const enriched = rows.map((request) => ({
      ...request,
      businessName: db.businesses.find((business) => business.id === request.businessId)?.name,
      requestedByName: db.users.find((entry) => entry.id === request.requestedBy)?.fullName,
    }))
    return copy(enriched.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }

  async createRequest(
    businessId: string,
    input: CreateRequestInput,
  ): Promise<SubscriptionRequest> {
    return this.tx((db) => {
      const user = this.requireOwner(db, businessId)
      const plan = db.plans.find((entry) => entry.id === input.planId && entry.isActive)
      if (!plan) throw new Error('Invalid plan.')
      if (plan.priceInr <= 0) throw new Error('The Free plan does not need a request.')
      if (!input.paymentReference.trim()) throw new Error('Enter the UPI payment reference.')
      if (
        db.requests.some(
          (request) => request.businessId === businessId && request.status === 'pending',
        )
      ) {
        throw new Error('You already have a subscription request pending approval.')
      }

      const request: SubscriptionRequest = {
        id: uuid(),
        businessId,
        requestedBy: user.id,
        planId: plan.id,
        amountInr: plan.priceInr,
        paymentReference: input.paymentReference.trim(),
        note: input.note.trim(),
        status: 'pending',
        reviewedBy: null,
        reviewedAt: null,
        adminNote: '',
        createdAt: now(),
      }
      db.requests.push(request)
      return request
    })
  }

  async reviewRequest(
    requestId: string,
    approve: boolean,
    adminNote: string,
  ): Promise<void> {
    await this.tx((db) => {
      const admin = this.requireAdmin(db)
      const request = db.requests.find((entry) => entry.id === requestId)
      if (!request) throw new Error('Request not found.')
      if (request.status !== 'pending') throw new Error('This request has already been reviewed.')

      if (approve) {
        const business = this.business(db, request.businessId)
        const base = business.subscriptionEndsAt
          ? Math.max(Date.now(), new Date(business.subscriptionEndsAt).getTime())
          : Date.now()
        business.planId = request.planId
        business.subscriptionStatus = 'active'
        business.subscriptionEndsAt = new Date(
          base + 30 * 24 * 60 * 60 * 1000,
        ).toISOString()
        business.updatedAt = now()
      }

      request.status = approve ? 'approved' : 'rejected'
      request.reviewedBy = admin.id
      request.reviewedAt = now()
      request.adminNote = adminNote.trim()
    })
  }

  // ───────────────────────────── super admin ────────────────────────────────
  async adminListBusinesses(): Promise<AdminBusinessRow[]> {
    const db = await getDemoDb()
    this.requireAdmin(db)

    return copy(
      db.businesses
        .map((business) => {
          const owner = db.members.find(
            (member) => member.businessId === business.id && member.role === 'owner',
          )
          return {
            business,
            ownerName: owner?.fullName ?? '—',
            ownerEmail: owner?.email ?? '—',
            memberCount: db.members.filter((member) => member.businessId === business.id)
              .length,
            customerCount: db.customers.filter(
              (customer) => customer.businessId === business.id,
            ).length,
            orderCount: db.orders.filter((order) => order.businessId === business.id)
              .length,
            planName: db.plans.find((plan) => plan.id === business.planId)?.name ?? business.planId,
          }
        })
        .sort((a, b) => b.business.createdAt.localeCompare(a.business.createdAt)),
    )
  }

  // ─────────────────────────── public catalogue ─────────────────────────────
  async getCatalogueBySlug(slug: string): Promise<CataloguePayload | null> {
    const db = await getDemoDb()
    const business = db.businesses.find((entry) => entry.slug === slug)
    if (!business || business.isArchived || !business.catalogueEnabled) return null
    if (!this.canTrade(business)) return null
    const plan = this.planOf(db, business)
    if (!plan.catalogueEnabled) return null

    const catalogueBusiness: CatalogueBusiness = {
      id: business.id,
      name: business.name,
      slug: business.slug,
      category: business.category,
      description: business.description,
      phone: business.phone,
      email: business.email,
      address: business.address,
      city: business.city,
      state: business.state,
      logoUrl: business.logoUrl,
      brandColor: business.brandColor,
      upiId: business.upiId,
    }
    const products: CatalogueProduct[] = db.products
      .filter((product) => product.businessId === business.id && product.active)
      .map((product) => ({
        id: product.id,
        businessId: product.businessId,
        name: product.name,
        description: product.description,
        type: product.type,
        price: product.price,
        unit: product.unit,
        stock: product.stock,
      }))

    return copy({ business: catalogueBusiness, products })
  }

  // ────────────────────────────── data export ───────────────────────────────
  async exportBusinessData(businessId: string): Promise<Record<string, unknown>> {
    const db = await getDemoDb()
    this.requireOwner(db, businessId)
    const business = this.business(db, businessId)
    return copy({
      exportedAt: now(),
      format: 'localpilot-export-v1',
      business,
      plan: this.planOf(db, business),
      members: db.members.filter((member) => member.businessId === businessId),
      customers: db.customers.filter((customer) => customer.businessId === businessId),
      products: db.products.filter((product) => product.businessId === businessId),
      orders: db.orders.filter((order) => order.businessId === businessId),
      invoices: db.invoices.filter((invoice) => invoice.businessId === businessId),
      payments: db.payments.filter((payment) => payment.businessId === businessId),
      expenses: db.expenses.filter((expense) => expense.businessId === businessId),
      subscriptionRequests: db.requests.filter(
        (request) => request.businessId === businessId,
      ),
    })
  }

  async resetDemoData(): Promise<void> {
    await resetDemoStore()
  }
}

export const demoRepo = new DemoRepo()
