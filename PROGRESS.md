# LocalPilot Progress

A running log of what is implemented and verified. Updated at the end of every
phase. Anything not listed as done is not claimed to work.

---

## Current status

**Phase 1 — Phase 6: complete in Demo Mode.**

Last updated: 2026-12-10

All planned modules are implemented: landing, auth (login/register/forgot/reset
plus demo auth), onboarding, app shell with collapsible sidebar, dashboard,
customers, products, orders, payments, invoices + PDF export, expenses,
reports, settings (business/team/subscription/data/profile), super-admin
dashboard/businesses/requests/plans, and the public catalogue. The app runs in
explicitly labelled Demo Mode; Supabase mode is available once the SQL
migrations are executed against a Supabase project.

## Completed

### Phase 1 — Architecture & database
- Vite + React 19 + TypeScript, Tailwind CSS v4, Lucide, React Router,
  React Hook Form + Zod, Sonner, jsPDF, i18next, Recharts
- Path alias `@/`, design tokens, dark mode, focus states
- `supabase/migrations/001_schema.sql` — 13 tables, constraints, indexes
- `002_functions.sql` — triggers, plan limits, counters, payment/invite/review
  RPCs, server-generated `ORD-####` / `INV-####`
- `003_rls.sql` — RLS on every table, policy matrix, curated catalogue views
- `004_seed_plans.sql` — Free / Starter / Growth plans

### Phase 2 — Landing, auth, onboarding
- Landing page, public nav/footer, contact + WhatsApp support, dark-mode aware
- Login, register, forgot/reset password, auth callback, join invite route
- Onboarding wizard; one workspace per user; one active business per owner
- Demo accounts: `owner@demo.localpilot.app`, `staff@demo.localpilot.app`,
  `free@demo.localpilot.app`, `admin@demo.localpilot.app` (password
  `Demo@1234`)

### Phase 3 — Dashboard, customers, products, orders, payments
- App shell with collapsible sidebar, top bar, theme/language toggles
- Dashboard metrics, charts (Recharts), recent activity
- Customers CRUD + detail (orders, outstanding balance)
- Products/services CRUD with SKU, price, stock, plan-limit UX
- Orders: list/search/filter, create with line items, discount, GST,
  server-generated IDs, detail with status/payment/WhatsApp actions
- Payments: record, void, ledger; payments page

### Phase 4 — Invoices, expenses, reports
- Invoice generation from order (trusted totals), list/detail, A4 preview
- Client-side PDF export (jsPDF), WhatsApp sharing
- Expenses CRUD (Starter+), categories, methods
- Reports: revenue vs expenses, profit, 6-month trend, top lists
- CSV/JSON export of business data

### Phase 5 — Super admin & subscriptions
- Founder dashboard: platform KPIs, plan distribution, recent activity
- Businesses explorer (search, plan/status filters, detail modal)
- Subscription request queue: search/filter, approve/reject with admin note
- Plan editor (price, limits, feature flags, active toggle)
- Owner subscription page: current plan, usage bars, UPI instructions,
  request history
- Team settings: members, invites (7-day expiry, one use), revoke, remove,
  staff limit per plan

### Phase 6 — Remaining
- Public catalogue `/b/:slug` (search, type filter, WhatsApp ordering,
  share, business header with contact/address)
- Settings tabs: business (profile, branding/catalogue toggle, UPI, slug,
  numbering), team, subscription, data (JSON + CSV exports, demo reset),
  profile (edit name/phone, change password, theme/language preferences)
- 404 page; route guards with role redirects

## Verification log

| Check | Result |
| --- | --- |
| `npm run build` (tsc + vite) | ✅ passes (2026-12-10) |
| `npm run lint` (oxlint) | ✅ passes (warnings only) |
| Landing, catalogue, 404 pages render | ✅ (headless Chrome) |
| Login as each demo account, role redirects | ✅ (owner/staff/free/admin) |
| App routes render (dashboard, customers, products, orders, order create, invoices, payments, expenses, reports, settings tabs) | ✅ |
| Add customer / add product / create order / record payment | ✅ (headless Chrome) |
| Invoice PDF download | ✅ (`*.pdf`) |
| JSON + CSV exports (customers, orders, payments, invoices, expenses) | ✅ |
| Subscription request → admin approve → plan switches to Starter | ✅ (demo db check) |
| Invite creation + join via `/join/:token` | ✅ (invite marked used, staff member added) |
| i18n key parity EN/TE and no missing-key console warnings | ✅ |
| Dark mode toggle, language switch (Telugu) | ✅ |
| WhatsApp links use `wa.me` | ✅ |
| SQL migrations executed on Supabase | ⏳ requires user's Supabase project |

## Known limitations (current)
- No Supabase project credentials are configured in this environment, so the
  app runs in explicitly labelled Demo Mode. SQL migrations are provided and
  must be executed by the project owner to switch to production mode.
- Email delivery features (Supabase confirmation/reset emails) depend on the
  Supabase project's email settings and free-tier limits.
- Placeholder contact constants (`WHATSAPP_SUPPORT_NUMBER`,
  `SUPPORT_EMAIL`, `SUPPORT_UPI_ID`) must be replaced before launch.

## Next up
1. Execute SQL migrations on a Supabase project and verify RLS/isolation in
   production mode.
2. Run the accessibility audit (keyboard, labels, contrast, focus).
3. Add unit tests for money utils, validators and plan rules.
4. Security testing: RLS isolation, role escalation, plan tampering,
   cross-tenant references.
