-- =============================================================================
-- LocalPilot — 004 Seed subscription plans
-- Manual UPI subscriptions. Prices are in INR per month.
-- Safe to re-run: existing plan rows are not overwritten (admins can tune plans
-- from the founder dashboard).
-- =============================================================================

insert into public.subscription_plans (
  id, name, tagline, price_inr, interval,
  max_customers, max_products, max_staff,
  expenses_enabled, catalogue_enabled, custom_branding, priority_support,
  features, sort_order, is_active
)
values
  (
    'free', 'Free', 'Everything you need to get organised',
    0, 'month',
    50, 15, 0,
    false, false, false, false,
    '[]'::jsonb, 1, true
  ),
  (
    'starter', 'Starter', 'For shops that are growing',
    299, 'month',
    500, 100, 3,
    true, true, false, false,
    '[]'::jsonb, 2, true
  ),
  (
    'growth', 'Growth', 'For busy businesses and teams',
    799, 'month',
    5000, 500, 10,
    true, true, true, true,
    '[]'::jsonb, 3, true
  )
on conflict (id) do nothing;
