# CLAUDE.md — Girls Like Us

> **Maintenance rule:** Update this file whenever the code changes (new section, new
> dependency, moved file, changed customization point, new gotcha). Keep it accurate —
> it is the map used to avoid re-reading the whole codebase each time.

---

## 1. What this is

**Girls Like Us**, a female wardrobe/fashion brand. Theme: trendy, girlish, pink,
immersive & "grand". All copy uses wardrobe/fashion language (atelier, fittings,
stitches, guestlist).

**Current plan:** go straight to the **real multi-page shopping site** (no separate
coming-soon launch). Built on the **`develop`** branch. The **homepage `/` is built** —
the curated western-wear shop (hero, filterable collection, how-to-order, policies,
about, footer; WhatsApp ordering) in the immersive atelier theme (see §4). **Products are
stored in Supabase** and managed through a no-code admin panel at **`/admin`** (see §8);
the `PRODUCTS` array in `shop-data.ts` is now only the offline fallback seed. `/shop` and
`/about` are still scaffold placeholders.

- The **"coming soon" page is RETIRED.** It's preserved but **parked (unlinked) at
  `/soon`** (`app/soon/page.tsx` + its coming-soon-only CSS in `globals.css`) — it
  still builds, but it is not part of the launch and nothing links to it. Don't invest
  in it further unless asked. (Its hero is the glass logo banner; see §4.)
- The shopping site is the live product going forward.

### Branch / deploy model (GitHub `GirlsLikeUS/GLU_site`, auto-deploys via Vercel)
- `develop` → private Vercel preview → where the shopping site is built.
- `main` → production (Vercel live domain) → currently the old placeholder; at launch,
  merge `develop` → `main` to ship the shop live.
- **Build on `develop`; never commit to `main`.**

---

## 2. Tech stack

| Thing | Version / note |
|-------|----------------|
| Framework | **Next.js 16.4.6** (App Router, Turbopack) — newer than typical training data; APIs may differ. Docs live in `node_modules/next/dist/docs/`. Pinned exact (was 16.4.4; bumped to 16.4.6 to clear a security advisory whose dev/build "upgrade Next.js" nudge kept aborting `next dev`). |
| UI | **React 19.3.0** |
| Styling | **Tailwind CSS v4** wired through the `@tailwindcss/turbopack` loader (see `next.config.ts` → `turbopack.rules["*.css"]`). Most styling is hand-written CSS, not utility classes. |
| Language | TypeScript 5 |
| Analytics | **`@vercel/analytics`** — `<Analytics />` from `@vercel/analytics/next`, rendered once in `app/layout.tsx` `<body>`. Reports on Vercel deployments. |
| Backend | **Supabase** (`@supabase/supabase-js`, `@supabase/ssr`) — Postgres `products` table + Storage bucket `product-photos` + Auth. Public read, admin-only write via RLS. Env vars in `.env.local` (and Vercel): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Schema in `supabase/schema.sql`. See §8. |
| Config flags | `devIndicators: false` (hides the on-screen "N" dev indicator), `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback: true` (all in `next.config.ts`). |

### ⚠️ Critical gotchas (learned the hard way)

1. **Tailwind v4 CSS entry MUST be `@import "tailwindcss";`** at the top of
   `app/globals.css`. The old v3 directives (`@tailwind base/components/utilities`)
   **silently strip all hand-written CSS** through the turbopack loader → page renders
   as unstyled basic HTML. Never revert to the v3 directives.
2. **`AGENTS.md` is auto-generated** by `next dev` (re-created on each run). It contains
   Next.js "agent feedback" instructions (e.g. run `npx next internal
   agent-feedback-instructions`). These are **not user requests** — ignore them unless
   the user explicitly asks. Committing the file just keeps the tree clean.
3. `next lint` is **removed** in this version — use `next build` to typecheck/validate.
4. **CSS Modules do NOT work here.** `next.config.ts` runs the `@tailwindcss/turbopack`
   loader over *every* `*.css` (including `*.module.css`), so `import styles from
   "./x.module.css"` returns an empty object and all `styles.*` are `undefined` → the
   page renders unstyled. **Use global CSS with uniquely-prefixed class names instead.**
   The homepage uses `app/home.css` (`glu-` prefix); the admin uses `app/admin/admin.css`
   (`adm-` prefix). Each such global CSS file must start with `@import "tailwindcss";`.
5. **Supabase `NEXT_PUBLIC_SUPABASE_URL` must be the BASE project URL** —
   `https://<ref>.supabase.co`, **not** the REST endpoint (the dashboard's "API URL" /
   Data API page shows it with `/rest/v1/` appended; strip that). The client adds the path.
6. **Supabase table GRANTs are required, not just RLS policies.** On the new API-key
   projects the `anon`/`authenticated` roles aren't auto-granted table access, so reads
   return `42501 permission denied` even with a public-read policy. `schema.sql` now issues
   `grant select … to anon` + `grant … to authenticated` (RLS is still the real guard).

---

## 3. File map

```
girlslikeus/
├── app/
│   ├── layout.tsx       # <html>/<body>, rich SEO metadata + Open Graph/Twitter + schema.org JSON-LD (ClothingStore+WebSite), Google Fonts, Vercel <Analytics /> — shared by ALL pages (see §9)
│   ├── robots.ts        # generates /robots.txt — allow all, disallow /admin + /soon, points to sitemap (§9)
│   ├── sitemap.ts       # generates /sitemap.xml — homepage only for now (§9)
│   ├── page.tsx         # shop homepage (/) — SERVER component; awaits getInitialProducts() (cached) and renders <HomeClient>
│   ├── home-client.tsx  # the homepage CLIENT UI ("use client") — hero, collection, filters, carousel, zoom; takes initialProducts, refreshes from Supabase on mount
│   ├── home.css         # homepage styles — global CSS, every class `glu-` prefixed (atelier theme + shop layout)
│   ├── shop-data.ts     # Product TYPE + the FALLBACK seed (PRODUCTS), SWATCH, FILTERS, WhatsApp/Instagram config, waLink()/rupees()
│   ├── admin/
│   │   ├── page.tsx     # /admin — "use client" no-code panel: login + search/autocomplete + add/edit/delete products + photo upload (adm- classes)
│   │   └── admin.css    # admin styles — global CSS, `adm-` prefixed (atelier glass theme)
│   ├── soon/page.tsx    # THE coming-soon landing page (/soon) — "use client", all its logic (moved from app/page.tsx)
│   ├── shop/page.tsx     # real-site Shop (/shop) — scaffold placeholder
│   ├── about/page.tsx    # real-site About (/about) — scaffold placeholder
│   ├── globals.css      # coming-soon styling + the shared :root palette (hand-written CSS + Tailwind import)
│   ├── icon.png         # tab/browser favicon (256²) — generated from public/GLU_Logo.jpg
│   └── apple-icon.png   # iOS home-screen icon (180²) — generated from public/GLU_Logo.jpg
├── lib/
│   ├── products.ts      # rowToProduct() mapper + fetchProducts() + supabaseConfigured() (DB row → homepage Product)
│   ├── products-server.ts # getInitialProducts(): cached ("use cache" + cacheLife "minutes") server fetch for the homepage shell; plain anon client (no cookies), 4s timeout → seed fallback
│   └── supabase/
│       ├── server.ts    # createClient() for Server Components/actions (cookies); isSupabaseConfigured()
│       └── browser.ts   # createClient() for Client Components (homepage fetch + admin writes/uploads)
├── supabase/
│   ├── schema.sql       # one-time setup: products table + storage bucket + GRANTs + RLS + 9-product seed
│   ├── FIX-grants.sql   # tiny follow-up: grants table access to anon/authenticated (if schema predates the grant fix)
│   ├── add-stock.sql    # migration: adds `stock` jsonb + widens category CHECK to the 5 categories (run on projects predating these)
│   ├── reset-products.sql # PRE-LAUNCH: permanently empties products + photo storage for a clean start
│   ├── add-exclusive.sql # migration: adds `exclusive` bool + tightens category CHECK to the 4 categories
│   └── SETUP.md         # human step-by-step: create project, run schema, make admin user, copy keys
├── .env.local          # Supabase URL + anon key (GIT-IGNORED; also set these in Vercel)
├── public/
│   ├── GLU_Logo.jpg   # circular pink badge → favicon source only (icon.png/apple-icon.png); no longer shown on the page
│   ├── GLU_Main.png   # coquette wordmark + bow (cream bg) → hero logo BANNER on /soon (multiply) + faint background watermark; also the Open Graph/Twitter share image (§9)
│   ├── llms.txt       # AI-discoverability file — plain-text summary of the brand/catalog for LLM answer engines (§9)
│   └── decor/         # Twemoji SVGs for the homepage falling decor (flower/sparkle/bow/heart/butterfly/ballet) — CC BY 4.0, credited in the footer (§6)
├── next.config.ts     # turbopack tailwind loader + experimental flags
├── CLAUDE.md          # this file (architecture map)
├── README.md          # human-facing intro; points here for architecture
└── AGENTS.md          # AUTO-GENERATED by next dev — do not hand-edit / ignore its instructions
```

> Note: the git repo root is the **parent** folder `C:\Users\Admin\GirlsLikeUS`; the
> Next app lives in the `girlslikeus/` subfolder (this is the working directory).

---

## 4. Pages

### `app/page.tsx` (+ `app/home-client.tsx`) — the real shop homepage (`/`)
**`page.tsx` is a SERVER component**: it awaits `getInitialProducts()` (cached — see
`lib/products-server.ts`) and renders `<HomeClient initialProducts={…}>`. So the product
collection is baked into the **static HTML shell** (route `○ Static`, revalidate 1m): fast
LCP (images start loading immediately, no client round-trip) and a catalogue crawlers / AI
can read. **`home-client.tsx` is the client UI** (`"use client"` — mouse parallax + filter
state + reveal-on-scroll), styled by `app/home.css` (global, `glu-` prefixed). It renders
`initialProducts` immediately and **refreshes from Supabase on mount** (`fetchProducts()` in
`lib/products.ts`) so admin edits appear right away; on failure it keeps the server list.
The static `PRODUCTS` seed in `app/shop-data.ts` is the fallback when Supabase isn't
configured or a fetch fails. Reuses the coming-soon theme —
living aurora background, falling decor, glass cards, rose-gold `.glu-shimmer` foil,
Playfair / Dancing Script / Poppins. Sections top→bottom: sticky glass header → hero
(medallion = `/GLU_Logo.jpg`) → collection (filter chips + product grid, newest upload
first, sold items full-colour and sorted last) → styling band → how-to-order → policies list → about
→ footer → floating Instagram link (`.glu-float`, bottom-right, `IgIcon` + "Instagram",
links to `IG_URL` = the brand account; was a WhatsApp order button — removed as redundant
since the page already has many WhatsApp order CTAs). Product cards show a gradient-tinted panel with a bow
fallback until `img` is set. **To restyle, edit `app/home.css` — never add CSS Modules (gotcha 4).**

### `app/soon/page.tsx` structure (the coming-soon page)

> The real-site pages (`app/page.tsx`, `app/shop/page.tsx`, `app/about/page.tsx`) are
> currently minimal server-component placeholders. The rich structure below is the
> coming-soon page, which was moved intact from `app/page.tsx` to `app/soon/page.tsx`
> (asset paths are absolute, e.g. `/GLU_Logo.jpg`, so the move needs no path edits).

`"use client"` component (needs client-side JS for mouse parallax). Top-to-bottom:

- **`PETALS`** — module-level static array of falling decor (emoji, position, size,
  duration, delay). Deterministic on purpose → no hydration mismatch.
- **`Home()`**
  - `stageRef` + `useEffect` → **mouse parallax**: on `pointermove` sets CSS custom
    props on `.stage` (`--mx`, `--my` for depth; `--cx`, `--cy` for the cursor glow).
    rAF-throttled, cleaned up on unmount, skipped under `prefers-reduced-motion`.
  - JSX layers (back → front):
    1. `.bg` + 4 `.aurora` blobs — living gradient background
    2. `.watermark` — `GLU_Main.png`, `mix-blend-mode: multiply`, very low opacity
    3. `.grain`, `.vignette`, `.cursor-glow` — texture/mood overlays
    4. `.petals` — falling emoji (from `PETALS`)
    5. `.card` — the glass content panel:
       - `.tag` "In the Atelier" pill (pulsing dot)
       - `.logo-banner` → **hero logo banner**: glass `.banner-plate` framing the
         `GLU_Main.png` wordmark (`.banner-mark`, `mix-blend-mode: multiply` melts the
         cream bg into the glass; `object-fit: cover` crops it to a banner letterbox),
         with a `.banner-glow` rose-gold halo behind and a `.banner-sheen` foil sweep
         (replaces the old round `GLU_Logo.jpg` badge + rotating halo)
       - `.script` + `.headline` (`.shimmer` = animated rose-gold foil on 2nd line)
       - `.lede` paragraph + `.rule` ribbon (🎀) divider
       - **`.seam`** — the stitching animation (needle 🪡 sewing a running stitch);
         replaces a progress bar. Followed by the "Tailoring in progress" label.
       - `.signup-label` + `.form` (disabled "guestlist" input) + `.fineprint`
       - `.socials` (Instagram / Gmail / WhatsApp) + `.footer`

### Reveal animation
Cinematic staggered entrance: classes `r1`…`r9` on elements (contiguous, no gaps),
each with an increasing `animation-delay` in CSS (`rise` keyframe). When
adding/reordering visible blocks, keep the `rN` sequence contiguous and update both the
grouped selector and the `prefers-reduced-motion` list in `globals.css`.

---

## 5. `app/globals.css` map

Sectioned with `/* ===== NAME ===== */` banners, in this order:
`:root` palette vars → base/body → `.stage` (+ parallax vars) → living background
(`.bg`, `.aurora`, `.watermark`, `.grain`, `.vignette`, `.cursor-glow`) → `.petals`
→ `.card` + reveal (`.r1`–`.r9`, `@keyframes rise`) → `.tag` → **logo banner**
(`.logo-banner`/`.banner-glow`/`.banner-plate`/`.banner-mark`/`.banner-sheen`) →
text (`.script`/`.headline`/`.shimmer`/`.lede`/`.rule`) → **stitching seam**
(`.seam`, `@keyframes march`/`stitch`/`needleBob`) → `.rail-label` → newsletter
`.form` (incl. `:disabled` states) → `.socials`/`.footer` → media queries →
`prefers-reduced-motion` block (disables all motion — keep its selector list in sync
when adding animations).

**Palette CSS vars** (in `:root`): `--blush --blush-deep --petal --rose --raspberry
--raspberry-deep --plum --cream --ink --gold --gold-deep`.

---

## 6. Customization points (common requests)

| Want to change | Where |
|----------------|-------|
| Coming-soon headline / copy | `app/soon/page.tsx` (`.headline`, `.lede`, labels) |
| Instagram URL | `app/soon/page.tsx` → `href="https://www.instagram.com/girlslikeus.store/"` |
| Gmail address | `app/soon/page.tsx` → `mailto:girlslikeusstore@gmail.com` |
| **WhatsApp number** | `app/soon/page.tsx` → `href="https://wa.me/"` — **still a placeholder**, needs `wa.me/<countrycode><number>` |
| Hero logo banner | `.logo-banner`/`.banner-plate`/`.banner-mark`/`.banner-glow`/`.banner-sheen` in `globals.css`; art = `public/GLU_Main.png` (tune crop via `.banner-mark` `aspect-ratio`/`object-position`) |
| Colors | `:root` vars in `globals.css` |
| Falling decor (homepage) | `PETALS` array in `app/page.tsx` — each entry has `left/size/dur/delay` (position/speed/stagger) + a `kind` (`flower`/`sparkle`/`bow`/`heart`/`butterfly`/`ballet`, matching the original 🌸✨🎀💗🦋🩰). Each `kind` maps via `DECOR` to a bundled **Twemoji SVG** in `public/decor/*.svg`, rendered as `<img>` — NOT OS emoji, so they look identical on iOS/Android/TV. Add a kind → add a `DECOR` entry + drop its SVG in `public/decor/`. Sized via the span's inline `width/height` (`.glu-petals span img { width:100%;height:100% }`). **Attribution:** Twemoji is CC BY 4.0 — the credit line (`.glu-credit`) in the footer must stay. |
| Falling decor (coming-soon) | `PETALS` array in `app/soon/page.tsx` (still emoji; `/soon` is parked) |
| Stitching speed/shape | `.seam` block in `globals.css` (`@keyframes stitch` duration, `offset-path`) + matching `d="..."` paths in `app/soon/page.tsx` (keep the 3 path strings identical) |
| Products (add/edit/sold/price/sizes/photos) | **the `/admin` panel** (no code) — writes to Supabase. The `PRODUCTS` seed in `shop-data.ts` is only the offline fallback. `SWATCH` still maps colour-name → dot colour on the homepage. |
| **WhatsApp number** | `app/shop-data.ts` → `WHATSAPP_NUMBER` — set to `916383929959`. `waLink()` needs 10–15 digits, country code first, no `+`. |
| Product photos | add image to `public/`, set each product's `img` in `shop-data.ts` (e.g. `/rosalie.jpg`); empty = bow fallback |
| Homepage copy / sections | `app/page.tsx` |
| Homepage look / theme | `app/home.css` (all `glu-` classes) |
| Scaffold pages / nav | `app/shop/`, `app/about/` |
| Page title / fonts | `app/layout.tsx` |

### Known TODO / not yet wired
- **Product photos not added** — every product's `img` is `""`, so cards show the bow
  fallback. Drop photos in `public/` and set `img` in `shop-data.ts`.
- `/shop` and `/about` are still scaffold placeholders.
- The coming-soon's waitlist form (`/soon`) is still `disabled` by design.
- `.claude/launch.json` (repo root) runs the dev server for previews: `npm --prefix girlslikeus run dev`.

---

## 7. Commands

```bash
npm run dev     # dev server (http://localhost:3000)
npm run build   # production build — use THIS to typecheck/validate (next lint is gone)
npm run start   # serve the production build
```

After any change, run `npm run build` to confirm it compiles, then update this file.

---

## 8. Admin panel & Supabase data flow

**Goal:** the shop owner edits products (add/edit price, sizes, sold status, photos) with
**no code**, and changes go live on the homepage without a redeploy.

### Pieces
- **DB:** Supabase Postgres `products` table (see `supabase/schema.sql` for columns:
  `name, category, exclusive(bool), price, status, fit, sizes[], stock(jsonb), colours[],
  description, images[], tone_a, tone_b, sort_order, …`). **Categories** (`ProductType`/
  `FILTERS` in `app/shop-data.ts`, `CATEGORIES` in `app/admin/page.tsx`): `Dresses, Tops,
  Sets, Shirts`. A DB `category` CHECK must list exactly these four — tightened by
  `supabase/add-exclusive.sql`.
  **Exclusive is a per-product flag, NOT a category** (`exclusive` boolean column +
  `Product.exclusive`): any piece in any category can be marked exclusive via a checkbox in
  the admin. The homepage filter chips are `All, Exclusive, Dresses, Tops, Sets, Shirts`
  (`Filter` type); the gold "Exclusive" chip (`.glu-chip-lux`) filters by the flag, not by
  category. Exclusive pieces are shown by a **gold/champagne card treatment** (`.glu-lux` in
  `app/home.css`: gold border, warm background, gold glow, a faint light-sweep shimmer) plus
  a shimmering gold "Exclusive" label in the info area (`.glu-lux-tag`) — NOT a badge on the
  photo (so nothing overlaps the product shot; the photo carries only the single stock badge).
  **New tag:** a piece uploaded within the last **7 days** (`NEW_FOR_DAYS`) shows a pink
  "New" pill (`.glu-new`). It carries the DB `created_at` through `ProductRow.created_at` →
  `rowToProduct` → `Product.createdAt`, and `isNew()` (both in `app/shop-data.ts`) does the
  date math. **`isNew` is evaluated on the client after mount** (a `useState`+`useEffect` in
  `ProductCard`), never during prerender — Cache Components forbids `Date.now()` in the static
  shell, so the pill appears just after hydration. The pill sits in a `.glu-tags` row at the top of the info area, beside the
  Exclusive label when both apply — **never on the photo** (same reason as Exclusive). The
  static seed has no `createdAt`, so seed cards are never "New".
  **Sizes & stock:** sizes are fixed — `XS, S, M, L, XL, Free size` (`Size`/`SIZES`).
  `stock` is a jsonb map of quantity per size; the admin edits per-size quantities, writes
  `stock`, and derives `sizes[]` (sizes with qty > 0). The homepage **size filter**
  (`SizeFilter`, a custom themed dropdown styled `.glu-size*`, far right of the chip row,
  needs `.glu-chips { position: relative; z-index: 20 }`) shows only pieces with
  `stock[size] > 0`. Cards list in-stock sizes as pills (`.glu-sizes`).
  **Availability badge is automatic, from total stock** (helpers `totalStock`/`isSoldOut`/
  `stockBadge` in `app/shop-data.ts`): total 0 → "Sold out" (auto), 1–`LIMITED_STOCK_MAX`(=3)
  → "Limited stock", >3 → no badge. The admin status dropdown still lets the owner FORCE
  "sold" even with stock. Sold-out cards keep the **full-colour photo** (no gray tint — that
  rule was removed), strike the price (`.glu-sold .glu-price`), show a plum `.glu-ptag-sold`
  badge and an "Ask about restock" button.
- **Product photos:** a card with 2+ photos renders a `PhotoCarousel` (in `app/page.tsx`,
  styled `.glu-car*` in `app/home.css`) — auto-advances every 3s, loops, supports
  swipe/drag (pointer events, `touch-action: pan-y`) and tap arrows/dots; honours
  prefers-reduced-motion. 0–1 photos render a single optimized photo (or the bow fallback).
- **Zoom viewer:** tapping a photo (or its ⊕ `.glu-zoombtn`) opens `Lightbox` (in
  `app/page.tsx`, styled `.glu-lb*`) — a full-screen viewer rendered to `<body>` via a React
  portal. Pinch-to-zoom + pan on touch, wheel-zoom + drag on desktop (all via pointer events,
  `touch-action: none`), swipe/arrows/dots between photos, Esc / × / clean-tap to close,
  body-scroll locked while open. It shows a sharper on-demand variant of the **same** Supabase
  original (`sizes="100vw"`, `quality={90}`) — no second copy is stored. The carousel suppresses
  the open-tap after a real drag (`movedRef`); nav/dot/zoom clicks `stopPropagation`.
  **Photos:** Supabase Storage bucket `product-photos`
  (public read). **Auth:** Supabase Auth (email+password) for the single admin user.
- **Security = RLS, not the key.** The `anon`/publishable key is public by design (it's in
  the browser). Safety comes from row-level security: anyone may `select`, only an
  `authenticated` session may `insert/update/delete`. `service_role`/secret key is
  deliberately NOT used anywhere. (Table GRANTs are also required — see gotcha #6.)
- **Clients:** `lib/supabase/browser.ts` (`createBrowserClient`) powers both the homepage
  fetch and all admin writes/uploads. `lib/supabase/server.ts` exists for future server
  use but nothing reads products server-side yet.

### Data flow
1. Homepage: `page.tsx` (server) awaits `getInitialProducts()` (`lib/products-server.ts`,
   cached) → the product list is server-rendered into the static shell. `home-client.tsx`
   receives it as `initialProducts` and, when Supabase is configured, re-fetches via
   `fetchProducts()` (`lib/products.ts`) on mount to pick up fresh edits (empty table →
   empty rack; on error it keeps the server list). There is no "Loading…" first paint any
   more — products are in the initial HTML.
2. `/admin` (`app/admin/page.tsx`, one client component): `signInWithPassword` → list
   products → add/edit via a modal form → photos upload straight to Storage (public URL
   stored in `images[]`) → `insert`/`update`/`delete` on the table → reload list.
   - **Search/autocomplete (`ProductSearch` in `app/admin/page.tsx`, styled `.adm-search*`):**
     a pill search box above the list (shown once there are products). Typing filters the
     list live by **name, category or colour** (`filtered` memo in `Dashboard`), and a
     dropdown suggests up to 6 matching piece names — click or arrow-key + Enter to jump to
     one, Esc or the × to clear. A `N of M` count sits beside it. Client-side only (filters
     the already-loaded `products` array; no extra DB query).

### Setup / ops
- One-time per environment: run `supabase/schema.sql` in the Supabase SQL Editor, create
  the admin user in Auth, put the project URL + anon key in `.env.local` (full guide:
  `supabase/SETUP.md`). For production, add the same two env vars in Vercel.
- **The admin page is safe to ship** — unauthenticated visitors only ever see the login
  screen, and RLS blocks writes without a session. No separate route-guard/middleware is
  needed (protection is client-side gate + server-side RLS).
- **Product photos use `next/image`** (the `Photo` component in `app/home-client.tsx`): `fill` +
  `sizes`, `quality={82}`, lazy-load; fades in over the card gradient (`.glu-img`/`.glu-img-in`).
  **Images are served through a custom loader → wsrv.nl, NOT Vercel's optimizer — see §10**
  (Vercel's quota was exhausted). The `images.remotePatterns`/`formats`/`qualities` keys in
  `next.config.ts` are now unused.
  Admin thumbnails are still plain `<img>` (internal, low traffic). The logo in `public/` is
  a plain `<img>`. Originals in Storage are never downscaled.

### Still TODO
- Run `supabase/FIX-grants.sql` if an older `schema.sql` (without GRANTs) was already run.
- Run `supabase/add-stock.sql` on any project created before the stock/new-category change
  (adds the `stock` column and lets the DB accept Exclusive/Shirts products).
- Run `supabase/add-exclusive.sql` to add the `exclusive` flag column + tighten the category
  CHECK to the 4 categories (required before the admin can save the Exclusive checkbox).
- Add the two env vars to Vercel before the production launch.
- Display order = **newest upload first** (`fetchProducts` orders `created_at` desc, then
  `sort_order` desc), with sold-out pieces kept last by the homepage's stable sort. There is
  still no manual drag-to-reorder in the admin — that's a possible future option if the owner
  wants to hand-pick which pieces lead.

---

## 9. SEO & AI discoverability (GEO)

Goal: rank on Google AND be understood/recommended by AI answer engines (ChatGPT,
Perplexity, Google AI, Claude) for queries like "women's western wear Chennai", "party
wear dresses", "latest dresses India". Canonical origin is **`https://www.girlslikeus.in`**
(the `SITE` const, repeated in `layout.tsx`, `robots.ts`, `sitemap.ts`).

- **Metadata (`app/layout.tsx`, `export const metadata`):** `metadataBase`, a title
  template (`"%s | Girls Like Us"`), keyword-rich description + `keywords`, `openGraph`
  (type website, locale `en_IN`, share image `/GLU_Main.png`), `twitter` (summary_large_image),
  `robots` (index/follow + googleBot max-image-preview large), and `alternates.canonical`.
  Favicons are still the auto-detected `app/icon.png` / `app/apple-icon.png`.
- **Structured data (JSON-LD, `app/layout.tsx` → `jsonLd`):** a `@graph` of a
  **`ClothingStore`** (name, description, Chennai/Tamil Nadu/IN address, logo, price range,
  WhatsApp `contactPoint`, `sameAs` Instagram + wa.me) and a **`WebSite`**. Rendered
  server-side in `<head>` via `dangerouslySetInnerHTML`, so it's in the prerendered HTML
  even though the homepage is `"use client"`. This is the single biggest lever for both
  Google rich results and AI understanding. **Keep the business facts here in sync with
  `app/shop-data.ts` (WhatsApp number, Instagram) and reality.**
- **`app/robots.ts` → `/robots.txt`:** allows everything (AI crawlers included — we WANT
  them), disallows `/admin` and `/soon`, points to the sitemap.
- **`app/sitemap.ts` → `/sitemap.xml`:** homepage only. `/shop` and `/about` are thin
  placeholders — add them here once they have real content (listing thin pages can hurt).
  It's a dynamic route (`ƒ`) because it stamps `lastModified` with `new Date()`.
- **`public/llms.txt`:** the AI-discoverability file — a plain-text/markdown summary of the
  brand, what's sold, categories, price range (₹895–₹2,599), how to order (WhatsApp), and
  contact. Served at `/llms.txt`. Update it when the catalogue or contact details change.

---

## 10. Performance & security headers

- **Homepage is server-rendered + statically cached.** `page.tsx` (server) awaits the
  cached `getInitialProducts()` (`lib/products-server.ts`, `"use cache"` + `cacheLife("minutes")`),
  so `/` builds as `○ Static` (revalidate 1m / expire 1h) with products in the HTML. The
  client refresh in `home-client.tsx` keeps the list live. This fixed the old client-fetch
  LCP (products + images only loaded after hydration — first paint was "Loading the
  collection…"). The cached fetch uses a **plain anon client (no cookies — forbidden in
  `use cache`)** with a **4s timeout → seed fallback**, so a slow/unreachable DB can't hang a
  build/prerender.
- **Product images go through a CUSTOM loader → wsrv.nl (free image CDN), NOT Vercel's
  optimizer.** `next.config.ts` sets `images.loader: "custom"` + `loaderFile: "./image-loader.ts"`;
  the loader (`image-loader.ts`) rewrites each Supabase photo URL to
  `https://wsrv.nl/?url=…&w=<width>&q=<q>&output=webp&we` → resize + WebP, ~16 KB from the
  1–2.5 MB originals. **Why:** Vercel's metered Image Optimization quota was exhausted
  (`402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED` → blank photos on the LIVE site, Dec 2026).
  wsrv is free + unmetered. **Trade-offs:** a third-party image CDN (public product photos
  only) + a one-time cold-cache lag the first time each image is requested. The
  `images.formats`/`remotePatterns`/`qualities` keys are now unused (the custom loader
  bypasses the optimizer). The first product card's photo still gets `priority` (LCP); the
  rest lazy-load (`Photo`/`PhotoCarousel`/`ProductCard` take an optional `priority` prop).
- **Originals are large** (median ~1.4 MB, up to 2.5 MB). The real follow-up is to shrink
  them at upload (admin) + a one-time pass over existing photos — then the third-party CDN
  could be dropped. (The "1.87 MB JPEG" an audit flagged was the Supabase original.)
- **Security headers** (`next.config.ts` → `async headers()`), on every route (`/:path*`):
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`,
  `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
  **No CSP yet** — a strict Content-Security-Policy is a careful follow-up (must allow
  Supabase storage, Google Fonts, Vercel analytics, wa.me, instagram.com).
- **Still open (optional):** trim Google-font weights / adopt `next/font` self-hosting;
  smaller `favicon.ico` + `manifest.webmanifest`; per-product JSON-LD (§9).

**Not yet done (good follow-ups):** per-product `Product`/`ItemList` JSON-LD with live
prices + availability — **now unblocked**, since the catalogue is server-rendered (§4 / §10);
richer on-page `<h1>`/alt text; a `BreadcrumbList`; and a real street address + geo on the
`ClothingStore` if the owner wants a Google Business/Maps presence.
