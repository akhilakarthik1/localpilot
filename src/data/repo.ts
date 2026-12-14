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

export interface CataloguePayload {
  business: CatalogueBusiness
  products: CatalogueProduct[]
}

export interface CreateRequestInput {
  planId: string
  paymentReference: string
  note: string
}

/**
 * Every screen talks to this interface only. Demo mode and Supabase mode are
 * interchangeable, and both enforce the same tenant, role and plan rules.
 */
export interface DataRepo {
  readonly mode: 'demo' | 'supabase'

  // Workspace & profile
  getWorkspace(userId: string): Promise<Workspace>
  updateProfile(input: ProfileInput): Promise<Profile>
  createBusiness(input: CreateBusinessInput): Promise<Business>
  updateBusiness(businessId: string, input: UpdateBusinessInput): Promise<Business>
  getPlans(): Promise<Plan[]>
  updatePlan(planId: string, input: PlanInput): Promise<Plan>

  // Team
  listMembers(businessId: string): Promise<Member[]>
  listInvites(businessId: string): Promise<BusinessInvite[]>
  createInvite(businessId: string): Promise<BusinessInvite>
  revokeInvite(inviteId: string, businessId: string): Promise<void>
  removeMember(memberId: string, businessId: string): Promise<void>
  acceptInvite(token: string): Promise<string>

  // Customers
  listCustomers(businessId: string): Promise<Customer[]>
  createCustomer(businessId: string, input: CustomerInput): Promise<Customer>
  updateCustomer(id: string, businessId: string, input: CustomerInput): Promise<Customer>
  deleteCustomer(id: string, businessId: string): Promise<void>

  // Products
  listProducts(businessId: string): Promise<Product[]>
  createProduct(businessId: string, input: ProductInput): Promise<Product>
  updateProduct(id: string, businessId: string, input: ProductInput): Promise<Product>
  deleteProduct(id: string, businessId: string): Promise<void>

  // Orders
  listOrders(businessId: string): Promise<Order[]>
  createOrder(businessId: string, input: CreateOrderInput): Promise<Order>
  updateOrderStatus(id: string, businessId: string, status: OrderStatus): Promise<void>
  deleteOrder(id: string, businessId: string): Promise<void>

  // Payments
  listPayments(businessId: string): Promise<Payment[]>
  recordPayment(input: RecordPaymentInput): Promise<void>
  voidPayment(paymentId: string, businessId: string): Promise<void>

  // Invoices
  listInvoices(businessId: string): Promise<Invoice[]>
  createInvoice(
    businessId: string,
    orderId: string,
    dueDate: string,
    notes: string,
  ): Promise<Invoice>
  updateInvoiceStatus(
    id: string,
    businessId: string,
    status: InvoiceStatus,
  ): Promise<void>

  // Expenses
  listExpenses(businessId: string): Promise<Expense[]>
  createExpense(businessId: string, input: ExpenseInput): Promise<Expense>
  updateExpense(id: string, businessId: string, input: ExpenseInput): Promise<Expense>
  deleteExpense(id: string, businessId: string): Promise<void>

  // Subscriptions
  listRequests(businessId?: string): Promise<SubscriptionRequest[]>
  createRequest(businessId: string, input: CreateRequestInput): Promise<SubscriptionRequest>
  reviewRequest(requestId: string, approve: boolean, adminNote: string): Promise<void>

  // Super admin
  adminListBusinesses(): Promise<AdminBusinessRow[]>

  // Public catalogue (works without auth)
  getCatalogueBySlug(slug: string): Promise<CataloguePayload | null>

  // Data export
  exportBusinessData(businessId: string): Promise<Record<string, unknown>>

  // Demo only
  resetDemoData?(): Promise<void>
}
