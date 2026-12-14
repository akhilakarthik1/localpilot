import type { PaymentMethod } from '@/types'

export const BUSINESS_CATEGORIES = [
  'Food & Sweets',
  'Grocery & Kirana',
  'Bakery & Cafés',
  'Fashion & Tailoring',
  'Beauty & Salon',
  'Electronics & Repairs',
  'Home Services',
  'Health & Wellness',
  'Stationery & Gifts',
  'Hardware & Construction',
  'Travel & Events',
  'Other',
]

export const EXPENSE_CATEGORIES = [
  'Raw materials',
  'Rent',
  'Salaries',
  'Electricity & utilities',
  'Transport',
  'Packaging',
  'Marketing',
  'Maintenance',
  'Professional fees',
  'Miscellaneous',
]

export const PAYMENT_METHODS: { value: PaymentMethod; labelKey: string }[] = [
  { value: 'cash', labelKey: 'method.cash' },
  { value: 'upi', labelKey: 'method.upi' },
  { value: 'card', labelKey: 'method.card' },
  { value: 'bank', labelKey: 'method.bank' },
  { value: 'other', labelKey: 'method.other' },
]

export const PRODUCT_UNITS = ['pc', 'kg', 'g', 'litre', 'ml', 'box', 'pack', 'hour', 'service']

export const GST_RATES = [0, 5, 12, 18, 28]

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
]

export const BRAND_COLORS = [
  '#4f46e5',
  '#0f766e',
  '#b91c1c',
  '#b45309',
  '#7e22ce',
  '#1d4ed8',
  '#15803d',
  '#be185d',
]

export const WHATSAPP_SUPPORT_NUMBER = '919000000000' // replace with the real support number
export const SUPPORT_EMAIL = 'hello@localpilot.app'
// Founder's UPI ID used for manual subscription payments. Replace before launch.
export const SUPPORT_UPI_ID = 'localpilot@upi'
