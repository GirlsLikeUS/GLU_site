import type { NextConfig } from "next";

// Supabase Storage host (e.g. xyz.supabase.co) derived from the env var, so
// next/image is allowed to optimize product photos served from there.
const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return "";
  }
})();

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false, // hide the on-screen Next.js dev indicator ("N" button)
  images: {
    // modern formats; next/image resizes to the display size and Vercel's CDN caches the result
    formats: ["image/avif", "image/webp"],
    qualities: [75, 82], // allowed quality levels (we render product photos at 82)
    remotePatterns: supabaseHost
      ? [
          {
            protocol: "https",
            hostname: supabaseHost,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
