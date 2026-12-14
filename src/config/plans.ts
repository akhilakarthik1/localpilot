import type { Plan } from '@/types'

// Fallback plan definitions used for instant rendering and in demo mode.
// Supabase is the source of truth in production (super admins can tune plans).
export const FALLBACK_PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Everything you need to get organised',
    priceInr: 0,
    interval: 'month',
    maxCustomers: 50,
    maxProducts: 15,
    maxStaff: 0,
    expensesEnabled: false,
    catalogueEnabled: false,
    customBranding: false,
    prioritySupport: false,
    features: [],
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For shops that are growing',
    priceInr: 299,
    interval: 'month',
    maxCustomers: 500,
    maxProducts: 100,
    maxStaff: 3,
    expensesEnabled: true,
    catalogueEnabled: true,
    customBranding: false,
    prioritySupport: false,
    features: [],
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'For busy businesses and teams',
    priceInr: 799,
    interval: 'month',
    maxCustomers: 5000,
    maxProducts: 500,
    maxStaff: 10,
    expensesEnabled: true,
    catalogueEnabled: true,
    customBranding: true,
    prioritySupport: true,
    features: [],
    sortOrder: 3,
    isActive: true,
  },
]

export const PLAN_ORDER = ['free', 'starter', 'growth']

export function getFallbackPlan(id: string): Plan {
  return FALLBACK_PLANS.find((plan) => plan.id === id) ?? FALLBACK_PLANS[0]
}
