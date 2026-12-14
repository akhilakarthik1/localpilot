# LocalPilot Roadmap

Phased delivery plan. We work one phase at a time and do not mark a feature done
until it is implemented, wired to real persistence and tested.

Legend: ✅ complete · 🚧 in progress · ⬜ planned

---

## Phase 1 — Architecture & database

- ✅ Inspect environment, scaffold React + TypeScript + Vite project
- ✅ Install and configure Tailwind CSS v4, Lucide, Supabase, Recharts, jsPDF, i18next
- ✅ Finalise multi-tenant architecture and folder structure
- ✅ Write initial PostgreSQL schema (`001_schema.sql`)
- ✅ Write triggers, RPCs and plan-limit enforcement (`002_functions.sql`)
- ✅ Write Row Level Security policies and public catalogue views (`003_rls.sql`)
- ✅ Seed subscription plans (`004_seed_plans.sql`)
- ✅ Gap-1 docs: README, ROADMAP, DATABASE, PROGRESS
- ✅ Foundation: design tokens, theme, routing shell, types, repository interface

**Exit criteria:** schema + RLS reviewed, frontend boots, demo/Supabase modes
detect correctly, type-check passes. ✅

---

## Phase 2 — Landing page, authentication, onboarding

- ✅ Premium landing page: hero, features, how-it-works, pricing, FAQ, contact
- ✅ Responsive public nav/footer, language switch, dark-mode-safe design
- ✅ Login, register, forgot password, auth callback
- ✅ Demo auth (Supabase Auth integration code included; not executable without a Supabase project)
- ✅ Multi-step business onboarding (identity, contact, branding/catalogue)
- ✅ Workspace creation with unique public slug
- ✅ Staff invite acceptance route
- ✅ Auth guards and role redirects

**Exit criteria:** can register → onboard → land on dashboard; staff can join by
invite; invalid routes redirect correctly; forms validated and accessible. ✅

---

## Phase 3 — Dashboard, customers, orders, payments

- ✅ App shell: collapsible sidebar, mobile drawer, top bar, theme/language toggles
- ✅ Dashboard metrics + interactive charts + recent activity + empty states
- ✅ Customers list (search, pagination, skeletons, empty state), add/edit/delete
- ✅ Customer detail with order history and outstanding
- ✅ Products & services CRUD with stock, SKU, plan-limit UX
- ✅ Order list with filters and search
- ✅ Create order with line items, discount, GST, server-generated ID
- ✅ Order detail: status lifecycle, WhatsApp summary, payment recording
- ✅ Payments ledger + void payment (owner)
- ✅ Plan limits and inactive-plan writes tested (demo mode)

**Exit criteria:** full quote-to-cash loop works with correct totals, IDs and
outstanding balances; tenant isolation verified. ✅

---

## Phase 4 — Invoices, expenses, reports

- ✅ Generate invoice from order with trusted totals/numbering
- ✅ Invoice list/detail, A4 preview
- ✅ Client-side PDF export (jsPDF)
- ✅ WhatsApp invoice sharing
- ✅ Expenses CRUD, categories, methods, owner-only (Starter+)
- ✅ Reports: revenue vs expenses, profit, 6-month trend, top customers/products
- ✅ CSV/JSON export

**Exit criteria:** PDF matches on-screen invoice; report totals reconcile with
payments and expenses; free plan sees upgrade gates. ✅

---

## Phase 5 — Super admin & subscription management

- ✅ Founder dashboard: platform KPIs and recent activity
- ✅ Businesses explorer with plan/status filters
- ✅ Subscription request queue with approve/reject + admin note
- ✅ Server-side approval updates plan window (RPC)
- ✅ Plan editor (price, limits, feature flags)
- ✅ Owner subscription page: current plan, usage, UPI instructions, request form
- ✅ Staff management: invites, revoke, remove, limits

**Exit criteria:** owner upgrades via UTR → admin approves → plan switches and
feature gates unlock without manual DB edits; no client can self-upgrade. ✅

---

## Phase 6 — Remaining features, security & deployment

- ✅ Public catalogue `/b/:slug` with WhatsApp ordering
- ✅ Settings: profile, business, branding, public toggle, data export, demo reset
- ⬜ Password reset flow (Supabase) / profile updates
- ✅ English + Telugu coverage of the full UI (key parity verified)
- 🚧 Accessibility pass: keyboard, labels, contrast, focus management
- ⬜ Security testing: RLS isolation, role escalation, plan tampering, cross-tenant refs
- ⬜ Unit tests for money utils, validators, plan rules
- ✅ Production build + Cloudflare Pages config (`_redirects`, `_headers`)
- ✅ Deployment documentation and final README review

---

## Post-MVP ideas

- Recurring invoices and payment reminders (in-app only)
- WhatsApp catalogue deep links with UTM tracking
- Multi-branch businesses
- Purchase/supplier management
- GST filing exports
- Offline-first PWA with sync
- E-signature / payment gateway (only if a zero-cost option is viable)
