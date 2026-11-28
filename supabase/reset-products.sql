-- ============================================================
-- Girls Like Us — reset the shop to EMPTY (pre-launch clean)
-- Run ONCE in Supabase → SQL Editor → New query → paste → Run.
--
-- ⚠️  PERMANENT. This removes EVERY product (and its sizes/stock, which
--     live on each product row) and EVERY uploaded photo. It cannot be
--     undone. After this the shop is empty and the admin adds real items.
--
-- Do NOT re-run supabase/schema.sql afterwards — its seed block would
-- re-insert the 9 demo products.
-- ============================================================

-- 1) delete all products (sizes + stock go with each row)
delete from public.products;

-- 2) delete all uploaded product photos from storage
--    (alternatively, clear them in the dashboard: Storage → product-photos → select all → Delete)
delete from storage.objects where bucket_id = 'product-photos';
