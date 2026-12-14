-- =============================================================================
-- LocalPilot — 001 Initial schema
-- Multi-tenant SaaS for Indian local businesses.
--
-- Run order in the Supabase SQL editor (or via CLI migrations):
--   001_schema.sql → 002_functions.sql → 003_rls.sql → 004_seed_plans.sql
--
-- Every tenant-owned row carries business_id. Row Level Security is enabled
-- in 003_rls.sql. Money is stored as numeric(12,2) in INR.
-- =============================================================================

create extension if not exists pgcrypto;

-- ─────────────────────────────── profiles ──────────────────────────────────
-- One row per auth.users user. is_super_admin is platform-level only and can
-- only be changed by an existing super admin (enforced by trigger).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  avatar_url text,
  is_super_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────────── subscription plans ────────────────────────────
create table if not exists public.subscription_plans (
  id text primary key,
  name text not null,
  tagline text not null default '',
  price_inr integer not null default 0 check (price_inr >= 0),
  interval text not null default 'month' check (interval in ('month')),
  max_customers integer not null check (max_customers > 0),
  max_products integer not null check (max_products > 0),
  max_staff integer not null default 0 check (max_staff >= 0),
  expenses_enabled boolean not null default false,
  catalogue_enabled boolean not null default false,
  custom_branding boolean not null default false,
  priority_support boolean not null default false,
  features jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────── businesses ────────────────────────────────
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  name text not null check (char_length(name) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  category text not null default 'General',
  description text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  city text not null default '',
  state text not null default '',
  pincode text not null default '',
  gstin text,
  upi_id text,
  logo_url text,
  brand_color text not null default '#4f46e5',
  plan_id text not null default 'free' references public.subscription_plans (id),
  subscription_status text not null default 'active'
    check (subscription_status in ('active', 'past_due', 'canceled')),
  subscription_ends_at timestamptz,
  catalogue_enabled boolean not null default false,
  currency text not null default 'INR' check (currency = 'INR'),
  default_language text not null default 'en' check (default_language in ('en', 'te')),
  order_prefix text not null default 'ORD',
  invoice_prefix text not null default 'INV',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One active business per owner in the MVP. Owners can archive and create anew.
create unique index if not exists one_active_business_per_owner
  on public.businesses (owner_id)
  where not is_archived;

create index if not exists businesses_plan_idx on public.businesses (plan_id);

-- ───────────────────────────── business members ────────────────────────────
create table if not exists public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'staff')),
  email text not null default '',
  full_name text not null default '',
  created_at timestamptz not null default now(),
  unique (business_id, user_id)
);

-- A user belongs to one workspace at a time (MVP).
create unique index if not exists one_workspace_per_user
  on public.business_members (user_id);
create index if not exists members_business_idx on public.business_members (business_id);

-- ───────────────────────────── business invites ────────────────────────────
create table if not exists public.business_invites (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  role text not null default 'staff' check (role = 'staff'),
  created_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists invites_business_idx on public.business_invites (business_id);

-- ─────────────────────────────── counters ──────────────────────────────────
-- Atomic per-business document number sequences (orders, invoices).
create table if not exists public.business_counters (
  business_id uuid not null references public.businesses (id) on delete cascade,
  doc_type text not null check (doc_type in ('order', 'invoice')),
  last_value bigint not null default 0,
  primary key (business_id, doc_type)
);

-- ─────────────────────────────── customers ─────────────────────────────────
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  phone text not null default '',
  email text,
  address text,
  gstin text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists customers_business_idx on public.customers (business_id);
create index if not exists customers_name_idx on public.customers (business_id, name);

-- ─────────────────────────────── products ─────────────────────────────────
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  sku text,
  description text,
  type text not null default 'product' check (type in ('product', 'service')),
  price numeric(12, 2) not null default 0 check (price >= 0),
  cost numeric(12, 2) check (cost >= 0),
  stock numeric(12, 2) check (stock >= 0),
  unit text not null default 'pc',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_business_idx on public.products (business_id);
create unique index if not exists products_business_sku_unique
  on public.products (business_id, sku)
  where sku is not null;

-- ──────────────────────────────── orders ──────────────────────────────────
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null default '',
  order_number text not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  tax_rate numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  tax_amount numeric(12, 2) not null default 0 check (tax_amount >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  paid_amount numeric(12, 2) not null default 0 check (paid_amount >= 0),
  payment_status text generated always as (
    case
      when paid_amount <= 0 then 'unpaid'
      when paid_amount < total then 'partial'
      else 'paid'
    end
  ) stored,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_paid_not_over_total check (paid_amount <= total + 0.005),
  constraint orders_number_unique unique (business_id, order_number),
  constraint orders_id_business_unique unique (id, business_id)
);

create index if not exists orders_business_created_idx
  on public.orders (business_id, created_at desc);
create index if not exists orders_customer_idx on public.orders (customer_id);
create index if not exists orders_payment_status_idx
  on public.orders (business_id, payment_status);

-- ────────────────────────────── order items ───────────────────────────────
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  business_id uuid not null,
  product_id uuid references public.products (id) on delete set null,
  name text not null check (char_length(name) between 1 and 200),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  total numeric(12, 2) not null check (total >= 0),
  created_at timestamptz not null default now(),
  constraint order_items_order_fk foreign key (order_id, business_id)
    references public.orders (id, business_id) on delete cascade
);

create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_business_idx on public.order_items (business_id);

-- ─────────────────────────────── invoices ─────────────────────────────────
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  order_id uuid not null,
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null default '',
  invoice_number text not null,
  status text not null default 'sent'
    check (status in ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  issue_date date not null default current_date,
  due_date date,
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  tax_rate numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  tax_amount numeric(12, 2) not null default 0 check (tax_amount >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  paid_amount numeric(12, 2) not null default 0 check (paid_amount >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_number_unique unique (business_id, invoice_number),
  constraint invoices_order_unique unique (order_id),
  constraint invoices_order_fk foreign key (order_id, business_id)
    references public.orders (id, business_id) on delete cascade
);

create index if not exists invoices_business_idx on public.invoices (business_id);
create index if not exists invoices_status_idx on public.invoices (business_id, status);

-- ─────────────────────────────── payments ─────────────────────────────────
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  invoice_id uuid references public.invoices (id) on delete set null,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null default 'cash'
    check (method in ('cash', 'upi', 'card', 'bank', 'other')),
  reference text,
  paid_on date not null default current_date,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists payments_business_idx
  on public.payments (business_id, paid_on desc);
create index if not exists payments_order_idx on public.payments (order_id);
create index if not exists payments_customer_idx on public.payments (customer_id);

-- ─────────────────────────────── expenses ─────────────────────────────────
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  category text not null default 'General',
  vendor text,
  description text not null default '',
  amount numeric(12, 2) not null check (amount > 0),
  paid_on date not null default current_date,
  method text not null default 'cash'
    check (method in ('cash', 'upi', 'card', 'bank', 'other')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists expenses_business_idx
  on public.expenses (business_id, paid_on desc);

-- ──────────────────────── subscription requests ───────────────────────────
-- Manual UPI payment confirmation. Owner submits a request with a UTR /
-- reference; a super admin reviews it. Only super admins can approve, and the
-- approval is applied inside a SECURITY DEFINER function.
create table if not exists public.subscription_requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  requested_by uuid not null references public.profiles (id) on delete cascade,
  plan_id text not null references public.subscription_plans (id),
  amount_inr integer not null check (amount_inr >= 0),
  payment_reference text not null,
  note text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now()
);

create unique index if not exists one_pending_request_per_business
  on public.subscription_requests (business_id)
  where status = 'pending';

create index if not exists requests_status_idx
  on public.subscription_requests (status, created_at desc);
