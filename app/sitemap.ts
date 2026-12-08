import type { MetadataRoute } from "next";

const SITE = "https://www.girlslikeus.in";

/**
 * /sitemap.xml — Next generates this from here.
 * Only the homepage is listed for now; it's the full shopping experience (the whole
 * collection renders on `/`). Add `/shop` and `/about` here once they hold real content
 * — listing thin placeholder pages can hurt rather than help ranking.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE}/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
