import type { MetadataRoute } from "next";

const SITE = "https://www.girlslikeus.in";

/**
 * /robots.txt — Next generates this from here.
 * Everything public is crawlable (including AI assistants, which we WANT to read the
 * site). Only the admin panel and the retired coming-soon page are kept out of search.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/soon"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
