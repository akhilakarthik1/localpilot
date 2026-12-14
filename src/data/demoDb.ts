import type {
  Business,
  BusinessInvite,
  Customer,
  Expense,
  Invoice,
  Member,
  Order,
  Payment,
  Plan,
  Profile,
  SubscriptionRequest,
} from '@/types'

export const DEMO_STORAGE_KEY = 'localpilot_demo_v1'

export interface DemoUser extends Profile {
  passwordHash: string
}

export interface DemoDatabase {
  version: number
  users: DemoUser[]
  sessionUserId: string | null
  businesses: Business[]
  members: Member[]
  invites: BusinessInvite[]
  plans: Plan[]
  customers: Customer[]
  products: import('@/types').Product[]
  orders: Order[]
  invoices: Invoice[]
  payments: Payment[]
  expenses: Expense[]
  requests: SubscriptionRequest[]
  counters: Record<string, { order: number; invoice: number }>
}

export const DEMO_PASSWORD = 'Demo@1234'

export const DEMO_ACCOUNTS = [
  {
    role: 'owner',
    labelKey: 'auth.demoOwner',
    email: 'owner@demo.localpilot.app',
    description: 'Sri Lakshmi Sweets & Snacks · Growth plan',
  },
  {
    role: 'staff',
    labelKey: 'auth.demoStaff',
    email: 'staff@demo.localpilot.app',
    description: 'Sri Lakshmi Sweets & Snacks · Staff view',
  },
  {
    role: 'free',
    labelKey: 'auth.demoFree',
    email: 'free@demo.localpilot.app',
    description: 'Srija Tailoring Studio · Free plan',
  },
  {
    role: 'admin',
    labelKey: 'auth.demoAdmin',
    email: 'admin@demo.localpilot.app',
    description: 'LocalPilot founder dashboard',
  },
] as const

/** Demo-only password hashing. Production auth is handled by Supabase. */
export async function hashDemoPassword(password: string): Promise<string> {
  const input = new TextEncoder().encode(`localpilot-demo-v1::${password}`)
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', input)
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
  }
  // Non-crypto fallback for environments without SubtleCrypto. Demo only.
  let hash = 0
  for (const byte of input) {
    hash = (hash * 31 + byte) | 0
  }
  return `fallback_${hash.toString(16)}`
}
