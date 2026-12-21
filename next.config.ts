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
  // Security headers on every response (safe set — no CSP yet; see CLAUDE.md §10).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  images: {
    // Product photos are served through a custom loader (image-loader.ts -> wsrv.nl),
    // NOT Vercel's metered optimizer (its monthly quota was exhausted -> 402 and blank
    // photos). The formats/remotePatterns below are unused while the loader is custom.
    loader: "custom",
    loaderFile: "./image-loader.ts",
    // modern formats; next/image resizes to the display size and Vercel's CDN caches the result
    formats: ["image/avif", "image/webp"],
    qualities: [75, 82, 90], // allowed levels: cards at 82, the zoom viewer at 90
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
