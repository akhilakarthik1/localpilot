-- =============================================================================
-- LocalPilot — 002 Functions & triggers
-- Trusted business logic that runs inside PostgreSQL. The frontend can never
-- bypass these rules, even with a tampered client.
-- =============================================================================

-- ─────────────────────────── updated_at helper ─────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ────────────────────────────── profile helpers ────────────────────────────
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_super_admin = true
  );
$$;

create or replace function public.is_business_member(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_business_owner(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = auth.uid() and role = 'owner'
  );
$$;

-- A paid plan is tradable only while its subscription window is valid.
-- The free plan is always tradable.
create or replace function public.business_can_trade(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.businesses b
    where b.id = p_business_id
      and not b.is_archived
      and b.subscription_status = 'active'
      and (
        b.plan_id = 'free'
        or (b.subscription_ends_at is not null and b.subscription_ends_at > now())
      )
  );
$$;

-- Server-side feature gate (expenses, public catalogue, custom branding).
create or replace function public.business_has_feature(
  p_business_id uuid,
  p_feature text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.businesses b
    join public.subscription_plans p on p.id = b.plan_id
    where b.id = p_business_id
      and public.business_can_trade(p_business_id)
      and case p_feature
        when 'expenses' then p.expenses_enabled
        when 'catalogue' then p.catalogue_enabled
        when 'custom_branding' then p.custom_branding
        else false
      end
  );
$$;

-- ─────────────────────── auth.users → profiles trigger ─────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users must not be able to grant themselves super admin.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_super_admin is distinct from old.is_super_admin
     and not public.is_super_admin() then
    raise exception 'Only LocalPilot admins can change admin privileges';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ───────────────────────── auto-create owner membership ────────────────────
create or replace function public.handle_new_business()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
begin
  select * into v_profile from public.profiles where id = new.owner_id;

  insert into public.business_members (business_id, user_id, role, email, full_name)
  values (
    new.id,
    new.owner_id,
    'owner',
    coalesce(v_profile.email, ''),
    coalesce(v_profile.full_name, '')
  );
  return new;
end;
$$;

drop trigger if exists on_business_created on public.businesses;
create trigger on_business_created
  after insert on public.businesses
  for each row execute function public.handle_new_business();

-- Protect plan / ownership columns from client tampering. Only a super admin
-- (directly or through review_subscription_request) may change them.
create or replace function public.protect_business_plan()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    new.plan_id is distinct from old.plan_id
    or new.subscription_status is distinct from old.subscription_status
    or new.subscription_ends_at is distinct from old.subscription_ends_at
    or new.owner_id is distinct from old.owner_id
  ) and not public.is_super_admin() then
    raise exception 'Only LocalPilot admins can change subscriptions or ownership';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_business_plan on public.businesses;
create trigger protect_business_plan
  before update on public.businesses
  for each row execute function public.protect_business_plan();

-- ────────────────────── plan limit enforcement triggers ────────────────────
create or replace function public.enforce_customer_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max integer;
  v_count integer;
begin
  if not public.business_can_trade(new.business_id) then
    raise exception 'Your subscription is inactive. Renew to continue.';
  end if;

  select p.max_customers into v_max
  from public.businesses b
  join public.subscription_plans p on p.id = b.plan_id
  where b.id = new.business_id;

  select count(*) into v_count from public.customers where business_id = new.business_id;

  if v_count >= v_max then
    raise exception 'Customer limit reached for your plan (%). Upgrade to add more.', v_max;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_customer_limit on public.customers;
create trigger enforce_customer_limit
  before insert on public.customers
  for each row execute function public.enforce_customer_limit();

create or replace function public.enforce_product_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max integer;
  v_count integer;
begin
  if not public.business_can_trade(new.business_id) then
    raise exception 'Your subscription is inactive. Renew to continue.';
  end if;

  select p.max_products into v_max
  from public.businesses b
  join public.subscription_plans p on p.id = b.plan_id
  where b.id = new.business_id;

  select count(*) into v_count from public.products where business_id = new.business_id;

  if v_count >= v_max then
    raise exception 'Product limit reached for your plan (%). Upgrade to add more.', v_max;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_product_limit on public.products;
create trigger enforce_product_limit
  before insert on public.products
  for each row execute function public.enforce_product_limit();

-- ─────────────────────── document number generation ───────────────────────
-- Concurrency-safe per-business counters. Format: ORD-0001 / INV-0001.
create or replace function public.next_document_number(
  p_business_id uuid,
  p_doc_type text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next bigint;
  v_prefix text;
begin
  if p_doc_type not in ('order', 'invoice') then
    raise exception 'Unknown document type: %', p_doc_type;
  end if;

  insert into public.business_counters (business_id, doc_type, last_value)
  values (p_business_id, p_doc_type, 1)
  on conflict (business_id, doc_type)
  do update set last_value = public.business_counters.last_value + 1
  returning last_value into v_next;

  select case
    when p_doc_type = 'order' then order_prefix
    else invoice_prefix
  end
  into v_prefix
  from public.businesses
  where id = p_business_id;

  return coalesce(v_prefix, upper(p_doc_type)) || '-' || lpad(v_next::text, 4, '0');
end;
$$;

-- Order numbers are always server-generated (unique per business).
create or replace function public.set_order_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.order_number := public.next_document_number(new.business_id, 'order');
  return new;
end;
$$;

drop trigger if exists set_order_number on public.orders;
create trigger set_order_number
  before insert on public.orders
  for each row execute function public.set_order_number();

-- Invoices always copy trusted totals from their order and get a
-- server-generated number. Clients cannot set amounts.
create or replace function public.prepare_invoice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order
  from public.orders
  where id = new.order_id and business_id = new.business_id;

  if not found then
    raise exception 'Order not found for this business';
  end if;
  if v_order.status = 'cancelled' then
    raise exception 'Cannot invoice a cancelled order';
  end if;

  new.invoice_number := public.next_document_number(new.business_id, 'invoice');
  new.customer_id := v_order.customer_id;
  new.customer_name := v_order.customer_name;
  new.subtotal := v_order.subtotal;
  new.discount := v_order.discount;
  new.tax_rate := v_order.tax_rate;
  new.tax_amount := v_order.tax_amount;
  new.total := v_order.total;
  new.paid_amount := v_order.paid_amount;
  new.due_date := coalesce(new.due_date, current_date + 7);

  if new.paid_amount >= new.total then
    new.status := 'paid';
  elsif new.status not in ('draft', 'cancelled') then
    new.status := 'sent';
  end if;

  return new;
end;
$$;

drop trigger if exists prepare_invoice on public.invoices;
create trigger prepare_invoice
  before insert on public.invoices
  for each row execute function public.prepare_invoice();

-- Subscription requests always use the platform's current plan price and are
-- always created as pending by the signed-in owner.
create or replace function public.prepare_subscription_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_price integer;
begin
  select price_inr into v_price
  from public.subscription_plans
  where id = new.plan_id and is_active = true;

  if v_price is null then
    raise exception 'Invalid or inactive plan';
  end if;

  new.amount_inr := v_price;
  new.status := 'pending';
  new.requested_by := auth.uid();
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.admin_note := null;
  return new;
end;
$$;

drop trigger if exists prepare_subscription_request on public.subscription_requests;
create trigger prepare_subscription_request
  before insert on public.subscription_requests
  for each row execute function public.prepare_subscription_request();

-- ───────────────────────────── RPC: payments ───────────────────────────────
-- Atomically records a payment against an order, updates the order paid amount
-- (payment_status is a generated column) and mirrors it on the invoice.
create or replace function public.record_payment(
  p_business_id uuid,
  p_order_id uuid,
  p_amount numeric,
  p_method text default 'cash',
  p_reference text default '',
  p_paid_on date default current_date,
  p_notes text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_payment_id uuid;
  v_invoice_id uuid;
  v_outstanding numeric;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if not public.is_business_member(p_business_id) then
    raise exception 'Access denied';
  end if;
  if not public.business_can_trade(p_business_id) then
    raise exception 'Subscription inactive. Renew to record payments.';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;
  if p_method not in ('cash', 'upi', 'card', 'bank', 'other') then
    raise exception 'Invalid payment method';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;
  if v_order.status = 'cancelled' then
    raise exception 'Cannot record a payment on a cancelled order';
  end if;

  v_outstanding := v_order.total - v_order.paid_amount;
  if v_outstanding <= 0 then
    raise exception 'This order is already fully paid';
  end if;
  if p_amount > v_outstanding + 0.005 then
    raise exception 'Amount exceeds the outstanding balance of ₹%', v_outstanding;
  end if;

  select id into v_invoice_id from public.invoices
  where order_id = p_order_id and status <> 'cancelled'
  limit 1;

  insert into public.payments (
    business_id, customer_id, order_id, invoice_id, amount, method,
    reference, paid_on, notes, created_by
  )
  values (
    p_business_id, v_order.customer_id, p_order_id, v_invoice_id, p_amount,
    p_method, nullif(p_reference, ''), coalesce(p_paid_on, current_date),
    nullif(p_notes, ''), auth.uid()
  )
  returning id into v_payment_id;

  update public.orders
  set paid_amount = paid_amount + p_amount,
      updated_at = now()
  where id = p_order_id;

  update public.invoices
  set paid_amount = least(total, paid_amount + p_amount),
      status = case
        when least(total, paid_amount + p_amount) >= total then 'paid'
        else status
      end,
      updated_at = now()
  where order_id = p_order_id and status <> 'cancelled';

  return v_payment_id;
end;
$$;

-- Voiding is owner-only and safely reverses the allocation.
create or replace function public.void_payment(p_payment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public.payments%rowtype;
begin
  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'Payment not found';
  end if;
  if not public.is_business_owner(v_payment.business_id)
     and not public.is_super_admin() then
    raise exception 'Only the business owner can void a payment';
  end if;

  if v_payment.order_id is not null then
    update public.orders
    set paid_amount = greatest(0, paid_amount - v_payment.amount),
        updated_at = now()
    where id = v_payment.order_id;
  end if;

  if v_payment.order_id is not null then
    update public.invoices
    set paid_amount = greatest(0, paid_amount - v_payment.amount),
        status = case
          when status = 'paid' and (paid_amount - v_payment.amount) < total then 'sent'
          else status
        end,
        updated_at = now()
    where order_id = v_payment.order_id and status <> 'cancelled';
  end if;

  delete from public.payments where id = p_payment_id;
end;
$$;

-- ─────────────────── cross-tenant reference validation ─────────────────────
-- A member of business A must not be able to attach a customer or product that
-- belongs to business B, even by guessing UUIDs.
create or replace function public.validate_order_references()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.customer_id is not null and not exists (
    select 1 from public.customers
    where id = new.customer_id and business_id = new.business_id
  ) then
    raise exception 'Customer does not belong to this business';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_order_references on public.orders;
create trigger validate_order_references
  before insert or update on public.orders
  for each row execute function public.validate_order_references();

create or replace function public.prepare_order_item()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.product_id is not null and not exists (
    select 1 from public.products
    where id = new.product_id and business_id = new.business_id
  ) then
    raise exception 'Product does not belong to this business';
  end if;

  -- Line totals are always computed server-side for consistency.
  new.total := round(new.quantity * new.unit_price, 2);
  return new;
end;
$$;

drop trigger if exists prepare_order_item on public.order_items;
create trigger prepare_order_item
  before insert or update on public.order_items
  for each row execute function public.prepare_order_item();

-- ────────────────────────── RPC: invite acceptance ─────────────────────────
create or replace function public.accept_business_invite(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite public.business_invites%rowtype;
  v_profile public.profiles%rowtype;
  v_uid uuid := auth.uid();
  v_member_count integer;
  v_max_staff integer;
begin
  if v_uid is null then
    raise exception 'Sign in to accept an invite';
  end if;

  select * into v_invite
  from public.business_invites
  where token = p_token
  for update;

  if not found then
    raise exception 'Invite not found';
  end if;
  if v_invite.revoked or v_invite.used_at is not null then
    raise exception 'This invite has already been used or revoked';
  end if;
  if v_invite.expires_at < now() then
    raise exception 'This invite has expired';
  end if;
  if exists (select 1 from public.business_members where user_id = v_uid) then
    raise exception 'You already belong to a workspace';
  end if;
  if not public.business_can_trade(v_invite.business_id) then
    raise exception 'This business is not active';
  end if;

  select p.max_staff into v_max_staff
  from public.businesses b
  join public.subscription_plans p on p.id = b.plan_id
  where b.id = v_invite.business_id;

  select count(*) into v_member_count
  from public.business_members
  where business_id = v_invite.business_id;

  if (v_member_count - 1) >= v_max_staff then
    raise exception 'This workspace has reached its staff limit';
  end if;

  select * into v_profile from public.profiles where id = v_uid;

  insert into public.business_members (business_id, user_id, role, email, full_name)
  values (
    v_invite.business_id, v_uid, v_invite.role,
    coalesce(v_profile.email, ''), coalesce(v_profile.full_name, '')
  );

  update public.business_invites
  set used_by = v_uid, used_at = now()
  where id = v_invite.id;

  return v_invite.business_id;
end;
$$;

-- ───────────────────── RPC: subscription review (admin) ────────────────────
create or replace function public.review_subscription_request(
  p_request_id uuid,
  p_approve boolean,
  p_admin_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.subscription_requests%rowtype;
begin
  if not public.is_super_admin() then
    raise exception 'Super admin access required';
  end if;

  select * into v_request
  from public.subscription_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Request not found';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'This request has already been reviewed';
  end if;

  if p_approve then
    update public.businesses
    set plan_id = v_request.plan_id,
        subscription_status = 'active',
        subscription_ends_at =
          greatest(now(), coalesce(subscription_ends_at, now())) + interval '30 days',
        updated_at = now()
    where id = v_request.business_id;

    update public.subscription_requests
    set status = 'approved',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        admin_note = nullif(p_admin_note, '')
    where id = v_request.id;
  else
    update public.subscription_requests
    set status = 'rejected',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        admin_note = nullif(p_admin_note, '')
    where id = v_request.id;
  end if;
end;
$$;

-- ──────────────────────────── updated_at triggers ──────────────────────────
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists businesses_updated_at on public.businesses;
create trigger businesses_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

drop trigger if exists customers_updated_at on public.customers;
create trigger customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists invoices_updated_at on public.invoices;
create trigger invoices_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

drop trigger if exists expenses_updated_at on public.expenses;
create trigger expenses_updated_at
  before update on public.expenses
  for each row execute function public.set_updated_at();

drop trigger if exists plans_updated_at on public.subscription_plans;
create trigger plans_updated_at
  before update on public.subscription_plans
  for each row execute function public.set_updated_at();

-- ──────────────────────── execute privileges (RPCs) ────────────────────────
revoke all on function public.next_document_number(uuid, text) from public;
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_business() from public;
revoke all on function public.enforce_customer_limit() from public;
revoke all on function public.enforce_product_limit() from public;
revoke all on function public.set_order_number() from public;
revoke all on function public.prepare_invoice() from public;
revoke all on function public.prepare_subscription_request() from public;
revoke all on function public.set_updated_at() from public;
revoke all on function public.protect_business_plan() from public;
revoke all on function public.protect_profile_fields() from public;
revoke all on function public.validate_order_references() from public;
revoke all on function public.prepare_order_item() from public;

revoke all on function public.record_payment(uuid, uuid, numeric, text, text, date, text) from public;
revoke all on function public.void_payment(uuid) from public;
revoke all on function public.accept_business_invite(uuid) from public;
revoke all on function public.review_subscription_request(uuid, boolean, text) from public;

grant execute on function public.record_payment(uuid, uuid, numeric, text, text, date, text) to authenticated;
grant execute on function public.void_payment(uuid) to authenticated;
grant execute on function public.accept_business_invite(uuid) to authenticated;
grant execute on function public.review_subscription_request(uuid, boolean, text) to authenticated;

grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.is_business_member(uuid) to authenticated;
grant execute on function public.is_business_owner(uuid) to authenticated;
grant execute on function public.business_can_trade(uuid) to authenticated;
grant execute on function public.business_has_feature(uuid, text) to authenticated;
