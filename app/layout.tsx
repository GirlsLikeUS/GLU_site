import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

/** Canonical production origin. Used for metadata, Open Graph, canonical URLs and JSON-LD. */
const SITE = "https://www.girlslikeus.in";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default:
      "Girls Like Us — Women's Western Wear Boutique in Chennai | Dresses, Party Wear, Tops",
    template: "%s | Girls Like Us",
  },
  description:
    "Girls Like Us is a curated women's western-wear boutique in Chennai, India — the latest dresses, party wear, co-ord sets, tops and shirts, hand-picked and wrapped like a gift. Browse the collection and order easily on WhatsApp.",
  keywords: [
    "women's western wear Chennai",
    "dresses Chennai",
    "party wear Chennai",
    "latest dresses",
    "best dresses",
    "party wear dresses India",
    "co-ord sets",
    "tops and shirts for women",
    "boutique Chennai",
    "online dress shopping India",
    "western wear India",
    "women's fashion Chennai",
    "Girls Like Us",
  ],
  applicationName: "Girls Like Us",
  authors: [{ name: "Girls Like Us" }],
  creator: "Girls Like Us",
  publisher: "Girls Like Us",
  category: "shopping",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE,
    siteName: "Girls Like Us",
    title: "Girls Like Us — Women's Western Wear Boutique in Chennai",
    description:
      "Curated women's western wear from Chennai — the latest dresses, party wear, co-ord sets and tops, hand-picked and wrapped like a gift. Order on WhatsApp.",
    images: [
      {
        url: "/GLU_Main.png",
        alt: "Girls Like Us — curated women's western wear, Chennai",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Girls Like Us — Women's Western Wear Boutique in Chennai",
    description:
      "Curated women's western wear from Chennai — latest dresses, party wear, co-ord sets and tops. Order on WhatsApp.",
    images: ["/GLU_Main.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

/**
 * Structured data (schema.org JSON-LD) describing the business and site. This is what
 * lets Google show rich results AND lets AI assistants (ChatGPT, Perplexity, Google AI,
 * Claude) understand that Girls Like Us is a women's western-wear boutique in Chennai,
 * so they can surface/recommend it for relevant queries. Rendered server-side on every
 * page, so it's visible to crawlers that don't run JavaScript.
 */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ClothingStore",
      "@id": `${SITE}/#store`,
      name: "Girls Like Us",
      description:
        "Curated women's western-wear boutique in Chennai — the latest dresses, party wear, co-ord sets, tops and shirts, hand-picked and wrapped like a gift.",
      url: SITE,
      image: `${SITE}/GLU_Main.png`,
      logo: `${SITE}/GLU_Logo.jpg`,
      telephone: "+91-6383929959",
      priceRange: "₹895–₹2,599",
      currenciesAccepted: "INR",
      paymentAccepted: "UPI, WhatsApp order",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Chennai",
        addressRegion: "Tamil Nadu",
        addressCountry: "IN",
      },
      areaServed: { "@type": "Country", name: "India" },
      sameAs: [
        "https://instagram.com/girlslikeus.store",
        "https://wa.me/916383929959",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        telephone: "+91-6383929959",
        url: "https://wa.me/916383929959",
        availableLanguage: ["English", "Tamil"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      name: "Girls Like Us",
      url: SITE,
      inLanguage: "en-IN",
      publisher: { "@id": `${SITE}/#store` },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Poppins:wght@300;400;500;600&family=Dancing+Script:wght@600;700&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
