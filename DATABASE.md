# LocalPilot Database

Supabase PostgreSQL schema, Row Level Security, trusted functions and setup
instructions. Migration files live in [`supabase/migrations`](./supabase/migrations).

Run in order:

1. `001_schema.sql` — tables, constraints, indexes
2. `002_functions.sql` — helpers, triggers, RPCs
3. `003_rls.sql` — RLS policies, grants, public catalogue views
4. `004_seed_plans.sql` — Free / Starter / Growth plans

---

## Entity relationships

```
auth.users 1──1 profiles
profiles 1──* businesses (owner_id)
businesses 1──* business_members *──1 profiles
businesses 1──* business_invites
businesses 1──* customers
businesses 1──* products
businesses 1──* orders 1──* order_items
orders 1──1 invoices
orders 1──* payments
customers 1──* orders / invoices / payments
businesses 1──* expenses
businesses 1──* subscription_requests *──1 subscription_plans
businesses 1──* business_counters
```

Every tenant-owned row has `business_id` (denormalised on `order_items` and
`invoices` for efficient RLS). Composite foreign keys guarantee that order items
and invoices belong to an order of the same business.

## Tables

### `profiles`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | FK → `auth.users.id`, cascade delete |
| `email` | text | copied from auth at signup |
| `full_name` | text | from signup metadata |
| `phone` | text | optional |
| `avatar_url` | text | optional |
| `is_super_admin` | boolean | platform admin flag; change-protected |
| `created_at` / `updated_at` | timestamptz | |

Created automatically by the `on_auth_user_created` trigger.

### `subscription_plans`
`id` (text PK: `free`, `starter`, `growth`), `name`, `tagline`,
`price_inr`, `interval`, `max_customers`, `max_products`, `max_staff`,
`expenses_enabled`, `catalogue_enabled`, `custom_branding`,
`priority_support`, `features` (jsonb), `sort_order`, `is_active`.
Publicly readable; only super admins can write.

### `businesses`
| Column | Notes |
| --- | --- |
| `id` | uuid PK |
| `owner_id` | FK profiles |
| `name`, `slug` | slug unique, URL-safe, used by `/b/:slug` |
| `category`, `description`, `phone`, `email`, `address`, `city`, `state`, `pincode`, `gstin`, `upi_id`, `logo_url`, `brand_color` | storefront profile |
| `plan_id` | FK plans; protected by trigger |
| `subscription_status` | `active` / `past_due` / `canceled` |
| `subscription_ends_at` | paid plans need a future timestamp to trade |
| `catalogue_enabled` | owner toggle, additionally requires plan feature |
| `currency` | `INR` |
| `default_language` | `en` / `te` |
| `order_prefix` / `invoice_prefix` | default `ORD` / `INV` |
| `is_archived` | soft archive; one active business per owner |

### `business_members`
`id`, `business_id`, `user_id`, `role` (`owner`/`staff`), `email`,
`full_name`, `created_at`. Unique per `(business_id, user_id)` and one
workspace per user (MVP). Owner membership is auto-created with the business.
Staff are added only by the invite RPC.

### `business_invites`
`id`, `business_id`, `token` (uuid), `role` (staff), `created_by`,
`expires_at` (7 days default), `used_by`, `used_at`, `revoked`.
Owners can generate/revoke; redemption happens via
`accept_business_invite(token)`.

### `business_counters`
`business_id`, `doc_type` (`order`/`invoice`), `last_value`. No client access.
`next_document_number()` atomically increments and returns `ORD-0001`-style IDs.

### `customers`
`id`, `business_id`, `name`, `phone`, `email`, `address`, `gstin`, `notes`,
timestamps. Customer limit enforced by trigger.

### `products`
`id`, `business_id`, `name`, `sku`, `description`,
`type` (`product`/`service`), `price`, `cost`, `stock` (null = untracked),
`unit`, `active`, timestamps. Unique SKU per business. Product limit enforced by
trigger.

### `orders`
`id`, `business_id`, `customer_id` (nullable after customer deletion; name is
snapshotted in `customer_name`), `order_number` (unique per business,
server-generated), `status` (`pending`/`confirmed`/`completed`/`cancelled`),
`subtotal`, `discount`, `tax_rate`, `tax_amount`, `total`, `paid_amount`,
generated `payment_status` (`unpaid`/`partial`/`paid`), `notes`, timestamps.
Checks ensure non-negative amounts and `paid_amount <= total`.

### `order_items`
`order_id`, `business_id`, `product_id` (nullable), snapshotted `name`,
`quantity`, `unit_price`, `total` (recomputed by trigger). Composite FK ensures
tenant consistency.

### `invoices`
`business_id`, `order_id` (unique — one invoice per order), `customer_id`,
`customer_name`, `invoice_number` (unique per business), `status`
(`draft`/`sent`/`paid`/`overdue`/`cancelled`), `issue_date`, `due_date`,
totals. A trigger copies trusted totals from the order and generates the number;
clients cannot choose amounts.

### `payments`
`business_id`, `customer_id`, `order_id`, `invoice_id`, `amount`,
`method` (`cash`/`upi`/`card`/`bank`/`other`), `reference`, `paid_on`, `notes`,
`created_by`. **No direct client insert** — inserted by `record_payment()`
which also updates order/invoice balances atomically.

### `expenses`
`business_id`, `category`, `vendor`, `description`, `amount`, `paid_on`,
`method`, `created_by`, timestamps. Owner-only and plan-gated (`expenses`).

### `subscription_requests`
`business_id`, `requested_by`, `plan_id`, `amount_inr` (server-snapshotted),
`payment_reference` (UTR/UPI ref), `note`, `status`
(`pending`/`approved`/`rejected`), `reviewed_by`, `reviewed_at`, `admin_note`.
One pending request per business. Owners insert; super admins review via RPC.

---

## Row Level Security matrix

`S` = select, `I` = insert, `U` = update, `D` = delete. All policies target
`authenticated` unless noted. Every policy is additionally tenant-scoped by
`business_id`.

| Table | Owner | Staff | Super admin | Anon |
| --- | --- | --- | --- | --- |
| profiles | S/U own | S/U own | S all | — |
| subscription_plans | S | S | S + write | S |
| businesses | S/U own business | S | S/U all | via catalogue view |
| business_members | S; D staff | S | S; D staff | — |
| business_invites | S/I/U/D own | — | all | — |
| customers | SIUD | SIU | S | — |
| products | SIUD | SIU | S | via catalogue view |
| orders | SIUD | SIU | S | — |
| order_items | SIUD | SIU | S | — |
| invoices | SIUD | SIU | S | — |
| payments | S via RPC | S via RPC | S | — |
| expenses | SIUD (plan-gated) | — | S | — |
| subscription_requests | S/I own | — | S + review RPC | — |
| business_counters | — | — | — | — |

Write policies additionally require `business_can_trade()`, which is false when
a paid plan has expired, when the business is archived or when the subscription
is not active. Reads stay available so data is never lost.

### Security-definer helpers

| Function | Purpose |
| --- | --- |
| `is_super_admin()` | profile flag lookup, no recursion |
| `is_business_member(bid)` | membership check used by tenant RLS |
| `is_business_owner(bid)` | owner-only checks |
| `business_can_trade(bid)` | active subscription and not archived |
| `business_has_feature(bid, feature)` | plan feature gate (`expenses`, `catalogue`, `custom_branding`) |

All use `set search_path = public` and are executable by `authenticated` only.

---

## Triggers

| Trigger | Table | Purpose |
| --- | --- | --- |
| `on_auth_user_created` | auth.users | create profile row |
| `on_business_created` | businesses | create owner membership |
| `protect_business_plan` | businesses | block owner-side plan/ownership changes |
| `protect_profile_fields` | profiles | block self-granted super admin |
| `enforce_customer_limit` / `enforce_product_limit` | customers / products | plan count limits + trading check |
| `set_order_number` | orders | `ORD-####` from counter |
| `prepare_invoice` | invoices | copy order totals, generate `INV-####` |
| `prepare_order_item` | order_items | tenant product check + line total |
| `validate_order_references` | orders | customer must belong to same business |
| `prepare_subscription_request` | subscription_requests | lock amount/status/requester |
| `set_updated_at` | mutable tables | timestamps |

## RPCs (SECURITY DEFINER)

| RPC | Who | Guarantees |
| --- | --- | --- |
| `record_payment(business, order, amount, method, reference, date, notes)` | members | validates outstanding, inserts payment, updates order + invoice atomically |
| `void_payment(payment_id)` | owner / super admin | reverses allocation before deleting |
| `accept_business_invite(token)` | any signed-in user | validates expiry/revocation, one-workspace rule, staff plan limit |
| `review_subscription_request(request, approve, note)` | super admin | requires pending, applies plan + 30-day window on approval |

`next_document_number()` is internal and revoked from clients.

---

## Public catalogue views

- `catalogue_businesses` — safe business columns only (no owner, plan internals)
- `catalogue_products` — active products of catalogue-enabled businesses

Both are `security_barrier` views filtered by `catalogue_enabled`,
`business_can_trade()` and `business_has_feature('catalogue')`. They are granted
to `anon` and `authenticated`; underlying tables remain RLS-protected.

---

## Business rules enforced in the database

1. **Tenant isolation** — users can only see/write rows for a business they
   belong to; super admins read all.
2. **Limits** — customers/products/staff cannot exceed the plan; limits are read
   from `subscription_plans` at write time.
3. **Feature gates** — expenses require the plan feature; public catalogue is
   served only when both the toggle and plan allow it.
4. **Trusted totals** — order item totals, invoice totals and invoice numbers are
   computed server-side from the order; payment amounts are validated against
   outstanding.
5. **Unique IDs** — `ORD-####` and `INV-####` are generated from an atomic
   per-business counter, unique per business.
6. **Manual upgrades** — only `review_subscription_request()` (super admin) can
   change a business's plan, and it extends the window by 30 days.
7. **One workspace per user** (MVP) and one active business per owner.
8. **No self-escalation** — profile admin flag and business plan columns are
   protected by triggers.

---

## Promoting a super admin

Register through the app, then run:

```sql
update public.profiles
set is_super_admin = true
where email = 'founder@example.com';
```

Only an existing super admin can change the flag through the API afterwards.

## Demo data

Demo mode is frontend-only (`src/data/demoSeed.ts`) and mirrors these rules in
`src/data/demoRepo.ts`. It never writes to Supabase and is clearly labelled in
the UI.
