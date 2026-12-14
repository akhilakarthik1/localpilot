# LocalPilot

**Run your local business like a pro.** LocalPilot is a zero-investment, multi-tenant SaaS for small businesses across India — customers, orders, invoices, payments, expenses, reports and a public WhatsApp-ready catalogue in one affordable app.

Built with React + TypeScript + Vite, Tailwind CSS, Lucide icons, and Supabase (PostgreSQL + Auth + Row Level Security). Deploys free on Cloudflare Pages.

---

## Contents

- [Product overview](#product-overview)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Modes: Demo vs Supabase](#modes-demo-vs-supabase)
- [Getting started](#getting-started)
- [Supabase setup](#supabase-setup)
- [Demo accounts](#demo-accounts)
- [Roles & permissions](#roles--permissions)
- [Subscription plans](#subscription-plans)
- [Security model](#security-model)
- [Deployment on Cloudflare Pages](#deployment-on-cloudflare-pages)
- [Scripts](#scripts)
- [Zero-investment policy](#zero-investment-policy)
- [Documentation](#documentation)

---

## Product overview

LocalPilot gives a shop, studio, clinic or service business the tools that used to
require expensive software:

| Module | What it does |
| --- | --- |
| Landing site | Marketing, pricing, FAQ and contact with WhatsApp/email links |
| Auth | Email + password signup, login, password reset (Supabase Auth) |
| Onboarding | 3-step business profile setup with public URL slug |
| Dashboard | Revenue, outstanding, orders, customers, interactive charts |
| Customers | Add, search, edit, delete; per-customer order history |
| Products & services | Catalogue with pricing, stock, SKU and plan limits |
| Orders | Unique server-generated IDs (`ORD-0001`), line items, discounts, GST |
| Invoices | Generated from orders, A4 PDF download, WhatsApp sharing |
| Payments | Full/partial payments, methods, outstanding tracking, receipts |
| Expenses | Category-based expense tracking (Starter plan+) |
| Reports | Revenue vs expenses, profit, top customers/products, 6-month trends |
| Public catalogue | Shareable `/b/:slug` page with WhatsApp ordering |
| Subscriptions | Manual UPI upgrade requests with founder approval |
| Super admin | Platform metrics, business list, plan management, request review |
| Settings | Profile, branding, team invites, JSON/CSV export, demo reset |
| UX | Light/dark mode, English/Telugu, INR formatting, skeletons, toasts, a11y |

## Tech stack

- **Frontend:** React 19, TypeScript, Vite 8, React Router 7
- **Styling:** Tailwind CSS v4, Manrope + Inter + Noto Sans Telugu
- **Icons:** lucide-react
- **Charts:** Recharts
- **Forms & validation:** React Hook Form + Zod
- **Notifications:** Sonner toasts
- **PDF:** jsPDF + jspdf-autotable (client-side, no paid API)
- **i18n:** i18next + react-i18next (English, Telugu)
- **Backend:** Supabase PostgreSQL, Supabase Auth, Row Level Security
- **Hosting:** Cloudflare Pages (free tier)
- **All dependencies are open source. No paid APIs or services.**

## Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        Cloudflare Pages (static)                     │
│  React SPA                                                           │
│  ┌──────────────┐ ┌───────────────┐ ┌──────────────────────────────┐ │
│  │ Public pages │ │ Auth pages    │ │ Protected app shell          │ │
│  │ landing      │ │ login/register│ │ owner / staff / super admin  │ │
│  │ catalogue    │ │ reset         │ │ dashboard, CRM, billing ...  │ │
│  └──────┬───────┘ └──────┬────────┘ └───────────────┬──────────────┘ │
│         │                │                          │                │
│         └────────────────┴──────────┬───────────────┘                │
│                                     │                                │
│                         ┌───────────▼───────────┐                    │
│                         │  Repository layer     │                    │
│                         │  demoRepo | supabase  │                    │
│                         └───────────┬───────────┘                    │
└─────────────────────────────────────┼────────────────────────────────┘
                                      │ HTTPS (anon key only)
                       ┌──────────────▼───────────────┐
                       │           Supabase           │
                       │  Auth (JWT)                  │
                       │  PostgreSQL + RLS            │
                       │  SECURITY DEFINER functions  │
                       │  (payments, invites, review) │
                       └──────────────────────────────┘
```

**Key decisions**

1. **All tenant data is scoped by `business_id`.** RLS policies use
   `SECURITY DEFINER` membership helpers to avoid recursive policies.
2. **Trusted enforcement lives in PostgreSQL.** Plan limits (customers,
   products, staff) are trigger-enforced, premium features are RLS-gated,
   payment allocation is an atomic RPC, and subscription upgrades require a
   super-admin review RPC. Frontend checks are UX only.
3. **One repository interface, two implementations.** The demo implementation
   mirrors the SQL business rules against `localStorage` so the whole product
   is testable without any account or credit card. The Supabase implementation
   talks to the real backend. The mode is determined by env vars, and demo
   mode is always explicitly labelled in the UI.
4. **No server of our own.** Cloudflare Pages static hosting + Supabase free
   tier + client-side PDF generation + `wa.me` click-to-chat = ₹0 running cost.
5. **Document numbers are server-generated** from per-business counters
   (`ORD-0001`, `INV-0001`), so order and invoice IDs are unique and sequential
   per business.

### Frontend layers

```
pages/        route screens (public, auth, onboarding, app, admin)
components/   ui primitives, layout shell, charts
contexts/     Auth, Business workspace, Theme, preferences
data/         repository interface + Supabase/demo implementations + seed
lib/          utils, validators, PDF, CSV, permissions
i18n/         English + Telugu dictionaries
config/       plan fallbacks, categories, constants
types/        shared domain types
```

## Project structure

```
localpilot/
├── supabase/
│   └── migrations/
│       ├── 001_schema.sql       # tables, constraints, indexes
│       ├── 002_functions.sql    # triggers, RPCs, plan enforcement
│       ├── 003_rls.sql          # RLS policies, public catalogue views
│       └── 004_seed_plans.sql   # Free / Starter / Growth plans
├── public/
│   ├── _redirects               # SPA fallback for Cloudflare Pages
│   ├── _headers                 # security headers
│   └── favicon.svg
├── src/
│   ├── components/              # UI kit, app shell, charts
│   ├── config/                  # plans, business categories
│   ├── contexts/                # Auth, Business, Theme
│   ├── data/                    # repository, demo seed, Supabase mapper
│   ├── hooks/                   # useAsyncData, useMediaQuery, etc.
│   ├── i18n/                    # en.ts, te.ts
│   ├── lib/                     # utils, validators, PDF, permissions
│   ├── pages/                   # route screens
│   ├── types/                   # domain types
│   ├── App.tsx                  # router + providers
│   ├── index.css                # Tailwind theme & base styles
│   └── main.tsx
├── README.md
├── ROADMAP.md
├── DATABASE.md
├── PROGRESS.md
├── .env.example
└── package.json
```

## Modes: Demo vs Supabase

### Demo mode (default, no setup)

If `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not set, LocalPilot boots in
**Demo Mode**:

- A persistent, fully interactive sample workspace is seeded in `localStorage`.
- Login screen lists demo accounts; a persistent "Demo mode — sample data" badge
  is shown in the app.
- All CRUD, payments, invoices, PDFs, charts, exports, plan limits, invites and
  the super-admin review flow work.
- No data leaves the browser. This is sample data only and is never presented
  as real customer data.
- A "Reset demo data" action restores the seed.

### Supabase mode (production)

Set the two public env vars and run the SQL migrations. Real authentication and
multi-tenant RLS are used. The anon key is public by design; **the service-role
key is never used in the frontend.**

## Getting started

Requirements: Node.js 20+, npm.

```bash
npm install
npm run dev            # http://localhost:5173 — starts in demo mode
```

Production build:

```bash
npm run build
npm run preview
```

## Supabase setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run, in order:
   1. `supabase/migrations/001_schema.sql`
   2. `supabase/migrations/002_functions.sql`
   3. `supabase/migrations/003_rls.sql`
   4. `supabase/migrations/004_seed_plans.sql`
3. In **Authentication → Providers**, keep Email enabled. For quick testing you
   can disable "Confirm email"; for production keep it enabled.
4. In **Authentication → URL Configuration**, set your site URL and add
   `https://<your-domain>/auth/callback` as a redirect URL.
5. Copy `.env.example` to `.env` and fill:

   ```bash
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon-public-key>
   ```

6. Restart `npm run dev`. The app is now in Supabase mode.
7. **Create the first super admin:** register normally, then run once in the
   SQL editor:

   ```sql
   update public.profiles
   set is_super_admin = true
   where email = 'founder@yourdomain.com';
   ```

   Log out and back in. The `/admin` dashboard is now available.

> Demo seed accounts exist only in demo mode. They are not created in Supabase.

## Demo accounts

| Role | Email | Password | Workspace |
| --- | --- | --- | --- |
| Business Owner | `owner@demo.localpilot.app` | `Demo@1234` | Sri Lakshmi Sweets — Growth plan |
| Business Staff | `staff@demo.localpilot.app` | `Demo@1234` | Sri Lakshmi Sweets — staff view |
| Business Owner (Free) | `free@demo.localpilot.app` | `Demo@1234` | Srija Tailoring Studio — Free plan |
| Super Admin | `admin@demo.localpilot.app` | `Demo@1234` | LocalPilot founder dashboard |

Use the **Fill demo login** buttons on the sign-in page. Demo passwords are
hashed in localStorage; this is sample authentication only — production
authentication is Supabase Auth.

## Roles & permissions

| Capability | Owner | Staff | Super Admin |
| --- | :---: | :---: | :---: |
| Dashboard | ✅ | ✅ (no expense/profit) | platform dashboard |
| Customers | CRUD | create/read/update | read all |
| Products | CRUD | create/read/update | read all |
| Orders | CRUD | create/read/update | read all |
| Invoices | create/read | create/read/update status | read all |
| Payments | record/void | record | read all |
| Expenses | ✅ | — | read all |
| Reports | ✅ | limited sales view | platform metrics |
| Public catalogue | manage | view | view |
| Team invites | ✅ | — | — |
| Subscription | request/upgrade | — | review/approve |
| Business settings | ✅ | — | — |
| Data export | ✅ | — | — |
| Plans & platform | — | — | ✅ |

Role checks are enforced in the database: `is_business_member()` gates tenant
reads/writes, `is_business_owner()` gates sensitive modules, and
`is_super_admin()` gates platform administration.

## Subscription plans

| | Free ₹0 | Starter ₹299/mo | Growth ₹799/mo |
| --- | --- | --- | --- |
| Customers | 50 | 500 | 5,000 |
| Products | 15 | 100 | 500 |
| Team members | owner only | 3 staff | 10 staff |
| Orders, invoices, payments | ✅ | ✅ | ✅ |
| WhatsApp sharing | ✅ | ✅ | ✅ |
| Public catalogue | — | ✅ | ✅ |
| Expenses & profit reports | — | ✅ | ✅ |
| Custom branding | — | — | ✅ |
| Priority support | — | — | ✅ |

**Manual payments:** the owner pays via UPI, submits the plan + UTR on the
Subscription page, and the founder approves it in the super-admin dashboard.
Prices/limits are snapshotted server-side; the client cannot grant itself a
plan. The last 7 days of an inactive paid plan still allow read access; writes
are blocked until renewal (enforced by RLS + triggers).

## Security model

- **Supabase Auth** handles passwords (bcrypt), sessions and JWT rotation.
- **RLS enabled on every table.** No cross-business reads or writes; helper
  functions are `SECURITY DEFINER` with pinned `search_path`.
- **Plan rules enforced in the database:** customer/product triggers,
  owner-only expense RLS with plan feature checks, staff invite limits in the
  acceptance RPC, trading-status gates on writes.
- **Server-side money math:** order item totals, invoice totals/numbering and
  payment allocation are computed by PostgreSQL; payment insertion is RPC-only.
- **Subscription fields protected:** a trigger blocks owners from changing
  `plan_id`, `subscription_status`, `subscription_ends_at` or `owner_id`.
  Upgrades only happen via the super-admin review RPC.
- **Super admin** is a profile flag that only an existing super admin can
  modify; it cannot be self-assigned through the API.
- **Tenant reference checks:** orders cannot attach another tenant's customer;
  order items cannot attach another tenant's product.
- **Input validation** with Zod on every form plus database `CHECK` constraints.
- **No secrets in the repo.** Only the Supabase URL and anon key are used, both
  safe to expose. The service-role key never appears in frontend code.
- **Public catalogue** is exposed through curated, security-barrier views with
  only safe columns, gated by plan + catalogue toggle.
- **Accessible forms** with labels, `aria-*` on dialogs/toggles, focus styles,
  keyboard-dismissable modals, and semantic buttons.
- Security-headers file for Cloudflare Pages (`public/_headers`).

## Deployment on Cloudflare Pages

1. Push the repo to GitHub/GitLab.
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Build settings:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
4. Deploy. `public/_redirects` provides SPA routing:
   `/* /index.html 200`.
5. Add the Pages URL (and custom domain) to Supabase **Auth → URL Configuration**
   redirect URLs.

Free plan includes static hosting and generous bandwidth; Supabase free tier
covers auth and database for an early-stage SaaS. No credit card is required for
either free tier.

## Scripts

```bash
npm run dev       # start dev server
npm run build     # type-check + production build
npm run preview   # preview production build
npm run lint      # oxlint
```

## Zero-investment policy

- No paid APIs, AI services, SMS or WhatsApp Business API.
- WhatsApp sharing uses `https://wa.me/...` click-to-chat links only.
- Invoices are PDFs generated in the browser with open-source jsPDF.
- Manual UPI subscription payments, confirmed by the founder.
- Free-tier Supabase + Cloudflare Pages deployment.
- Demo mode requires no account, card or backend.

## Documentation

- [ROADMAP.md](./ROADMAP.md) — phased delivery plan and status
- [DATABASE.md](./DATABASE.md) — schema, RLS matrix, functions and setup
- [PROGRESS.md](./PROGRESS.md) — build log, tests and known limitations
