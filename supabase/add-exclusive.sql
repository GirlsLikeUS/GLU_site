-- ============================================================
-- Girls Like Us — migration: "Exclusive" becomes a per-product flag
-- Run ONCE in Supabase → SQL Editor → New query → paste → Run. Safe to re-run.
--
-- Exclusive is no longer a category. Any product (any category) can be flagged
-- exclusive via a checkbox in the admin; the gold "Exclusive" filter shows them.
-- ============================================================

-- 1) the flag (defaults to not-exclusive for every existing product)
alter table public.products
  add column if not exists exclusive boolean not null default false;

-- 2) drop "Exclusive" from the allowed categories (no rows use it, so this is safe)
alter table public.products drop constraint if exists products_category_check;
alter table public.products
  add constraint products_category_check
  check (category in ('Dresses','Tops','Sets','Shirts'));
