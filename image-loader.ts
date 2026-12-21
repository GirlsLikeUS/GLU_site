// Custom next/image loader — routes remote (Supabase) product photos through
// wsrv.nl, a free image CDN, for on-the-fly resize + WebP. This BYPASSES Vercel's
// metered Image Optimization, whose monthly quota was exhausted (it returned
// 402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED and every photo went blank).
//
// Local/static assets (paths starting with "/") are returned untouched. Only
// public http(s) sources (our Supabase Storage URLs) are proxied. wsrv fetches
// the original, resizes to the requested width, re-encodes as WebP, and caches
// it on its own CDN — so the heavy 1–2.5 MB originals are never sent to visitors.
type LoaderArgs = { src: string; width: number; quality?: number };

export default function wsrvLoader({ src, width, quality }: LoaderArgs): string {
  if (!src.startsWith("http")) return src;
  const q = quality ?? 75;
  // `we` = without enlargement (never upscale past the source).
  return `https://wsrv.nl/?url=${encodeURIComponent(src)}&w=${width}&q=${q}&output=webp&we`;
}
