-- ============================================================
-- Girls Like Us — reset the shop to EMPTY (pre-launch clean)
-- Run ONCE in Supabase → SQL Editor → New query → paste → Run.
--
-- ⚠️  PERMANENT. This removes EVERY product (and its sizes/stock, which
--     live on each product row). It cannot be undone. After this the shop
--     is empty and the admin adds real items.
--
-- Do NOT re-run supabase/schema.sql afterwards — its seed block would
-- re-insert the 9 demo products.
-- ============================================================

delete from public.products;

-- ---- Photos ----
-- Supabase blocks deleting storage files via SQL ("Direct deletion from
-- storage tables is not allowed"). Clear the uploaded photos from the
-- dashboard instead:
--   Storage → product-photos → select all files → Delete.
-- (Optional — orphaned photos aren't shown anywhere once their products
--  are gone, but clearing them keeps storage tidy.)
