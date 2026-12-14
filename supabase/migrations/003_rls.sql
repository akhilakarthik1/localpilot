-- =============================================================================
-- LocalPilot — 003 Row Level Security
-- Multi-tenant isolation: every tenant table is scoped through business_id and
-- membership helpers. Super admins get platform-wide read access.
--
-- Plan limits and feature gates are ALSO enforced in database triggers/functions
-- (002_functions.sql); RLS here adds the trading gate for writes.
-- =============================================================================

-- Enable RLS on every table -------------------------------------------------
alter table public.profiles enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.business_invites enable row level security;
alter table public.business_counters enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.subscription_requests enable row level security;

-- ───────────────────────────── profiles ────────────────────────────────────
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_super_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ───────────────────────── subscripton plans ───────────────────────────────
drop policy if exists plans_read on public.subscription_plans;
create policy plans_read on public.subscription_plans
  for select to anon, authenticated
  using (true);

drop policy if exists plans_admin_write on public.subscription_plans;
create policy plans_admin_write on public.subscription_plans
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ───────────────────────────── businesses ──────────────────────────────────
drop policy if exists businesses_select on public.businesses;
create policy businesses_select on public.businesses
  for select to authenticated
  using (public.is_business_member(id) or public.is_super_admin());

drop policy if exists businesses_insert on public.businesses;
create policy businesses_insert on public.businesses
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists businesses_update on public.businesses;
create policy businesses_update on public.businesses
  for update to authenticated
  using (public.is_business_owner(id) or public.is_super_admin())
  with check (public.is_business_owner(id) or public.is_super_admin());

-- No delete policy: businesses are archived, never hard-deleted by tenants.

-- ───────────────────────── business_members ────────────────────────────────
drop policy if exists members_select on public.business_members;
create policy members_select on public.business_members
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_super_admin());

drop policy if exists members_delete_staff on public.business_members;
create policy members_delete_staff on public.business_members
  for delete to authenticated
  using (
    role = 'staff'
    and (public.is_business_owner(business_id) or public.is_super_admin())
  );

-- Inserts/updates happen only through the owner-creation trigger and the
-- accept_business_invite() SECURITY DEFINER function.

-- ─────────────────────────── business invites ──────────────────────────────
drop policy if exists invites_owner_all on public.business_invites;
create policy invites_owner_all on public.business_invites
  for all to authenticated
  using (public.is_business_owner(business_id) or public.is_super_admin())
  with check (public.is_business_owner(business_id) or public.is_super_admin());

-- ──────────────────────────────── customers ────────────────────────────────
drop policy if exists customers_select on public.customers;
create policy customers_select on public.customers
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_super_admin());

drop policy if exists customers_insert on public.customers;
create policy customers_insert on public.customers
  for insert to authenticated
  with check (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  );

drop policy if exists customers_update on public.customers;
create policy customers_update on public.customers
  for update to authenticated
  using (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  )
  with check (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  );

drop policy if exists customers_delete on public.customers;
create policy customers_delete on public.customers
  for delete to authenticated
  using (public.is_business_owner(business_id) or public.is_super_admin());

-- ───────────────────────────────── products ────────────────────────────────
drop policy if exists products_select on public.products;
create policy products_select on public.products
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_super_admin());

drop policy if exists products_insert on public.products;
create policy products_insert on public.products
  for insert to authenticated
  with check (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  );

drop policy if exists products_update on public.products;
create policy products_update on public.products
  for update to authenticated
  using (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  )
  with check (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  );

drop policy if exists products_delete on public.products;
create policy products_delete on public.products
  for delete to authenticated
  using (public.is_business_owner(business_id) or public.is_super_admin());

-- ───────────────────────────────── orders ──────────────────────────────────
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_super_admin());

drop policy if exists orders_insert on public.orders;
create policy orders_insert on public.orders
  for insert to authenticated
  with check (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  );

drop policy if exists orders_update on public.orders;
create policy orders_update on public.orders
  for update to authenticated
  using (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  )
  with check (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  );

drop policy if exists orders_delete on public.orders;
create policy orders_delete on public.orders
  for delete to authenticated
  using (public.is_business_owner(business_id) or public.is_super_admin());

-- ─────────────────────────────── order items ───────────────────────────────
drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (public.is_business_member(o.business_id) or public.is_super_admin())
    )
  );

drop policy if exists order_items_insert on public.order_items;
create policy order_items_insert on public.order_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and public.is_business_member(o.business_id)
        and public.business_can_trade(o.business_id)
    )
  );

drop policy if exists order_items_update on public.order_items;
create policy order_items_update on public.order_items
  for update to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and public.is_business_member(o.business_id)
        and public.business_can_trade(o.business_id)
    )
  )
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and public.is_business_member(o.business_id)
        and public.business_can_trade(o.business_id)
    )
  );

drop policy if exists order_items_delete on public.order_items;
create policy order_items_delete on public.order_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (public.is_business_owner(o.business_id) or public.is_super_admin())
    )
  );

-- ──────────────────────────────── invoices ────────────────────────────────
drop policy if exists invoices_select on public.invoices;
create policy invoices_select on public.invoices
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_super_admin());

drop policy if exists invoices_insert on public.invoices;
create policy invoices_insert on public.invoices
  for insert to authenticated
  with check (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  );

drop policy if exists invoices_update on public.invoices;
create policy invoices_update on public.invoices
  for update to authenticated
  using (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  )
  with check (
    public.is_business_member(business_id)
    and public.business_can_trade(business_id)
  );

drop policy if exists invoices_delete on public.invoices;
create policy invoices_delete on public.invoices
  for delete to authenticated
  using (public.is_business_owner(business_id) or public.is_super_admin());

-- ───────────────────────────────── payments ────────────────────────────────
drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_super_admin());

-- Inserts/updates/deletes only through record_payment()/void_payment().

-- ───────────────────────────────── expenses ────────────────────────────────
-- Financial back-office module is owner-only AND requires the plan feature.
drop policy if exists expenses_select on public.expenses;
create policy expenses_select on public.expenses
  for select to authenticated
  using (
    public.is_super_admin()
    or (
      public.is_business_owner(business_id)
      and public.business_has_feature(business_id, 'expenses')
    )
  );

drop policy if exists expenses_insert on public.expenses;
create policy expenses_insert on public.expenses
  for insert to authenticated
  with check (
    public.is_business_owner(business_id)
    and public.business_can_trade(business_id)
    and public.business_has_feature(business_id, 'expenses')
  );

drop policy if exists expenses_update on public.expenses;
create policy expenses_update on public.expenses
  for update to authenticated
  using (
    public.is_business_owner(business_id)
    and public.business_can_trade(business_id)
    and public.business_has_feature(business_id, 'expenses')
  )
  with check (
    public.is_business_owner(business_id)
    and public.business_can_trade(business_id)
    and public.business_has_feature(business_id, 'expenses')
  );

drop policy if exists expenses_delete on public.expenses;
create policy expenses_delete on public.expenses
  for delete to authenticated
  using (public.is_business_owner(business_id) or public.is_super_admin());

-- ──────────────────────── subscription requests ────────────────────────────
drop policy if exists requests_select_owner on public.subscription_requests;
create policy requests_select_owner on public.subscription_requests
  for select to authenticated
  using (public.is_business_owner(business_id) or public.is_super_admin());

drop policy if exists requests_insert_owner on public.subscription_requests;
create policy requests_insert_owner on public.subscription_requests
  for insert to authenticated
  with check (
    public.is_business_owner(business_id)
    and requested_by = auth.uid()
    and status = 'pending'
  );

-- Updates happen only through review_subscription_request() (super admin).

-- ─────────────────────────── public catalogue ──────────────────────────────
-- Curated read-only views for anonymous visitors. Views execute as their owner
-- and expose ONLY safe columns; RLS remains enforced on the base tables.
create or replace view public.catalogue_businesses
with (security_barrier = true)
as
select
  b.id, b.name, b.slug, b.category, b.description, b.phone, b.email,
  b.address, b.city, b.state, b.logo_url, b.brand_color, b.upi_id
from public.businesses b
where b.catalogue_enabled = true
  and not b.is_archived
  and public.business_can_trade(b.id)
  and public.business_has_feature(b.id, 'catalogue');

create or replace view public.catalogue_products
with (security_barrier = true)
as
select
  p.id, p.business_id, p.name, p.description, p.type, p.price, p.unit, p.stock
from public.products p
join public.businesses b on b.id = p.business_id
where p.active = true
  and b.catalogue_enabled = true
  and not b.is_archived
  and public.business_can_trade(b.id)
  and public.business_has_feature(b.id, 'catalogue');

-- ─────────────────────────────── grants ────────────────────────────────────
grant usage on schema public to anon, authenticated;

grant select on public.subscription_plans to anon;
grant select on public.catalogue_businesses to anon, authenticated;
grant select on public.catalogue_products to anon, authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.subscription_plans,
  public.businesses,
  public.business_members,
  public.business_invites,
  public.customers,
  public.products,
  public.orders,
  public.order_items,
  public.invoices,
  public.payments,
  public.expenses,
  public.subscription_requests
to authenticated;

-- business_counters intentionally has no table grants.
