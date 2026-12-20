// ===== Server-side product loader (homepage) =====
// Runs inside a cached Server Component scope (`use cache`), so the product list
// is baked into the static HTML shell: fast first paint (images start loading
// immediately, no client round-trip) and a catalogue that Google / AI answer
// engines can read. The client component still refreshes from Supabase on mount
// (see app/home-client.tsx) so admin edits appear right away.
//
// NOTE: uses a PLAIN anon client (no cookies). Request APIs like cookies() are
// forbidden inside `use cache`, and public product reads don't need a session —
// RLS already allows anon SELECT. Do not switch this to lib/supabase/server.ts.

import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";
import { fetchProducts } from "./products";
import { PRODUCTS, type Product } from "@/app/shop-data";

/**
 * The initial product list for the homepage, cached and revalidated on the
 * `minutes` profile. Falls back to the static seed when Supabase isn't
 * configured or the query fails (the client refresh then corrects it).
 */
export async function getInitialProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return PRODUCTS; // not configured yet → offline seed

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // Guard prerender/build against a slow or unreachable DB: if the query
    // doesn't resolve quickly, fall back to the seed and let ISR + the client
    // refresh fill in the live list. On Vercel the query is fast, so this never
    // bites; it just stops a network-restricted build from hanging.
    return await Promise.race([
      fetchProducts(supabase),
      new Promise<Product[]>((_, reject) =>
        setTimeout(() => reject(new Error("product fetch timed out")), 4000)
      ),
    ]);
  } catch (err) {
    console.warn(
      "[GLU] server product fetch failed, using seed:",
      err instanceof Error ? err.message : err
    );
    return PRODUCTS;
  }
}
