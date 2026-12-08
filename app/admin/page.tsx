"use client";

// ===== Girls Like Us — admin panel (/admin) =====
// A single client-side page: sign in with Supabase Auth, then add / edit /
// delete products and upload their photos. Writes are allowed only for the
// signed-in admin (enforced by row-level security in the database), so this
// page is safe to ship publicly — visitors just see the login screen.
//
// Styling: app/admin/admin.css, all classes `adm-` prefixed (CSS Modules do
// NOT work in this project — see CLAUDE.md gotcha #4).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/browser";
import { fetchProducts, supabaseConfigured } from "@/lib/products";
import {
  rupees,
  SIZES,
  type Product,
  type ProductType,
  type ProductStatus,
  type Size,
} from "../shop-data";
import "./admin.css";

const CATEGORIES: ProductType[] = ["Dresses", "Tops", "Sets", "Shirts"];
const STATUSES: ProductStatus[] = ["available", "sold"];
const BUCKET = "product-photos";
const MAX_PHOTOS = 4;

/** Blank form state for a brand-new product. */
function emptyForm(): Product {
  return {
    name: "",
    type: "Dresses",
    exclusive: false,
    price: 0,
    status: "available",
    fit: "",
    colours: [],
    sizes: [],
    stock: {},
    tones: ["#F6CFC8", "#C4485E"],
    bow: "#7A2E48",
    img: "",
    images: [],
    desc: "",
  };
}

const toList = (s: string) =>
  s.split(",").map((x) => x.trim()).filter(Boolean);
const fromList = (a?: string[]) => (a ?? []).join(", ");

/** Total units across all sizes. */
function totalStock(stock?: Partial<Record<Size, number>>): number {
  return SIZES.reduce((n, s) => n + (stock?.[s] ?? 0), 0);
}
/** "S·2   M·1   Free size·3" — only sizes that have stock. */
function stockSummary(stock?: Partial<Record<Size, number>>): string {
  return SIZES.filter((s) => (stock?.[s] ?? 0) > 0)
    .map((s) => `${s}·${stock![s]}`)
    .join("   ");
}

/** Pull the storage path out of a public URL so we can delete the file. */
function storagePath(url: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : url.slice(i + marker.length);
}

export default function AdminPage() {
  const supabase = useMemo(() => (supabaseConfigured() ? createClient() : null), []);
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  // ---- auth bootstrap ----
  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  if (!supabase) {
    return (
      <Shell>
        <div className="adm-note">
          Supabase isn&apos;t configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>, then reload.
        </div>
      </Shell>
    );
  }

  if (checking) {
    return (
      <Shell>
        <div className="adm-note">Loading…</div>
      </Shell>
    );
  }

  return session ? (
    <Dashboard supabase={supabase} email={session.user.email ?? ""} />
  ) : (
    <Login supabase={supabase} />
  );
}

/* ---------------- shell / page frame ---------------- */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="adm-root">
      <div className="adm-bg" aria-hidden="true" />
      <main className="adm-wrap">{children}</main>
    </div>
  );
}

/* ---------------- login ---------------- */
function Login({ supabase }: { supabase: ReturnType<typeof createClient> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setBusy(false);
  };

  return (
    <Shell>
      <div className="adm-login">
        <p className="adm-kicker">Girls Like Us</p>
        <h1 className="adm-title">Studio sign-in</h1>
        <p className="adm-sub">Enter your admin email and password to manage the shop.</p>
        <form className="adm-form" onSubmit={submit}>
          <label className="adm-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label className="adm-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          {error && <p className="adm-error">{error}</p>}
          <button className="adm-btn" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </Shell>
  );
}

/* ---------------- product search (autocomplete) ---------------- */
function SearchIcon() {
  return (
    <svg
      className="adm-search-icon"
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

/**
 * Search box that filters the product list and offers name autocomplete drawn from the
 * current inventory. Typing narrows the list live (by name, category or colour); the
 * dropdown suggests matching piece names — click one (or arrow + Enter) to jump to it.
 */
function ProductSearch({
  products,
  query,
  setQuery,
}: {
  products: Product[];
  query: string;
  setQuery: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();

  // Up to 6 name suggestions matching what's typed (de-duped by name).
  const suggestions = useMemo(() => {
    if (!q) return [];
    const seen = new Set<string>();
    const out: Product[] = [];
    for (const p of products) {
      const key = p.name.toLowerCase();
      if (key.includes(q) && !seen.has(key)) {
        seen.add(key);
        out.push(p);
        if (out.length >= 6) break;
      }
    }
    return out;
  }, [products, q]);

  // Close the dropdown when clicking outside the box.
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const choose = (name: string) => {
    setQuery(name);
    setOpen(false);
    setActive(-1);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setQuery("");
      setOpen(false);
      setActive(-1);
      return;
    }
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? suggestions.length - 1 : a - 1));
    } else if (e.key === "Enter" && active >= 0 && active < suggestions.length) {
      e.preventDefault();
      choose(suggestions[active].name);
    }
  };

  return (
    <div className="adm-search" ref={boxRef}>
      <SearchIcon />
      <input
        className="adm-search-input"
        type="text"
        value={query}
        placeholder="Search by name, category or colour…"
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-autocomplete="list"
        aria-label="Search products"
      />
      {query && (
        <button
          type="button"
          className="adm-search-clear"
          onClick={() => {
            setQuery("");
            setOpen(false);
            setActive(-1);
          }}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
      {open && suggestions.length > 0 && (
        <ul className="adm-search-list" role="listbox">
          {suggestions.map((p, i) => (
            <li
              key={p.id ?? p.name}
              role="option"
              aria-selected={i === active}
              className={"adm-search-opt" + (i === active ? " adm-search-opt-on" : "")}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(p.name);
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span className="adm-search-opt-name">{p.name}</span>
              <span className="adm-search-opt-meta">
                {p.type} · {rupees(p.price)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- dashboard ---------------- */
function Dashboard({
  supabase,
  email,
}: {
  supabase: ReturnType<typeof createClient>;
  email: string;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  // Live filter: match name, category or any colour (case-insensitive).
  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        (p.colours ?? []).some((c) => c.toLowerCase().includes(q))
    );
  }, [products, q]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchProducts(supabase);
      setProducts(rows);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (p: Product) => {
    if (!p.id) return;
    if (!confirm(`Delete “${p.name}”? This can't be undone.`)) return;
    // best-effort: drop its photos from storage too
    const paths = (p.images ?? []).map(storagePath).filter(Boolean) as string[];
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) {
      setError(error.message);
      return;
    }
    load();
  };

  return (
    <Shell>
      <header className="adm-top">
        <div>
          <p className="adm-kicker">Girls Like Us</p>
          <h1 className="adm-title">The rack</h1>
        </div>
        <div className="adm-top-actions">
          <span className="adm-who">{email}</span>
          <button className="adm-btn adm-ghost" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </header>

      <div className="adm-toolbar">
        <button className="adm-btn" onClick={() => setEditing(emptyForm())}>
          + Add product
        </button>
        <a className="adm-link" href="/" target="_blank" rel="noreferrer">
          View live site ↗
        </a>
      </div>

      {!loading && products.length > 0 && (
        <div className="adm-searchbar">
          <ProductSearch products={products} query={query} setQuery={setQuery} />
          <span className="adm-count">
            {filtered.length === products.length
              ? `${products.length} ${products.length === 1 ? "piece" : "pieces"}`
              : `${filtered.length} of ${products.length}`}
          </span>
        </div>
      )}

      {error && <p className="adm-error">{error}</p>}

      {loading ? (
        <div className="adm-note">Loading products…</div>
      ) : products.length === 0 ? (
        <div className="adm-note">No products yet. Click “Add product” to create the first one.</div>
      ) : filtered.length === 0 ? (
        <div className="adm-note">
          No pieces match “{query}”.{" "}
          <button type="button" className="adm-inline-clear" onClick={() => setQuery("")}>
            Clear search
          </button>
        </div>
      ) : (
        <ul className="adm-list">
          {filtered.map((p) => (
            <li className="adm-row" key={p.id}>
              <div
                className="adm-thumb"
                style={{ background: `linear-gradient(160deg, ${p.tones[0]}, ${p.tones[1]})` }}
              >
                {p.img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.img} alt="" />
                ) : (
                  <span className="adm-thumb-empty">no photo</span>
                )}
              </div>
              <div className="adm-row-main">
                <p className="adm-row-name">
                  {p.name}
                  {p.exclusive && (
                    <span className="adm-badge adm-badge-lux">Exclusive</span>
                  )}
                  {(p.status === "sold" || totalStock(p.stock) === 0) && (
                    <span className="adm-badge">Sold out</span>
                  )}
                </p>
                <p className="adm-row-meta">
                  {p.type} · {rupees(p.price)}
                  {totalStock(p.stock) > 0 && <> · {stockSummary(p.stock)}</>}
                </p>
              </div>
              <div className="adm-row-actions">
                <button className="adm-btn adm-small" onClick={() => setEditing(p)}>
                  Edit
                </button>
                <button className="adm-btn adm-small adm-danger" onClick={() => remove(p)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ProductForm
          supabase={supabase}
          initial={editing}
          existingCount={products.length}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </Shell>
  );
}

/* ---------------- add / edit form ---------------- */
function ProductForm({
  supabase,
  initial,
  existingCount,
  onClose,
  onSaved,
}: {
  supabase: ReturnType<typeof createClient>;
  initial: Product;
  existingCount: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isNew = !initial.id;
  const [f, setF] = useState<Product>(initial);
  const [coloursText, setColoursText] = useState(fromList(initial.colours));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Product>(k: K, v: Product[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const setQty = (size: Size, v: number) =>
    setF((prev) => ({
      ...prev,
      stock: { ...(prev.stock ?? {}), [size]: Math.max(0, Math.round(v) || 0) },
    }));

  const images = f.images ?? [];

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const room = MAX_PHOTOS - images.length;
    if (room <= 0) {
      setError(`Up to ${MAX_PHOTOS} photos per product.`);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setUploading(true);
    setError("");
    const added: string[] = [];
    for (const file of files.slice(0, room)) {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });
      if (upErr) {
        setError(upErr.message);
        break;
      }
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      added.push(data.publicUrl);
    }
    if (added.length) set("images", [...images, ...added]);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removePhoto = async (url: string) => {
    const path = storagePath(url);
    if (path) await supabase.storage.from(BUCKET).remove([path]);
    set("images", images.filter((u) => u !== url));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) {
      setError("Please give the piece a name.");
      return;
    }
    setBusy(true);
    setError("");
    const stock = f.stock ?? {};
    const row = {
      name: f.name.trim(),
      category: f.type,
      exclusive: f.exclusive ?? false,
      price: Math.max(0, Math.round(Number(f.price) || 0)),
      status: f.status,
      fit: f.fit,
      stock,
      sizes: SIZES.filter((s) => (stock[s] ?? 0) > 0),
      colours: toList(coloursText),
      description: f.desc,
      images,
      tone_a: f.tones[0],
      tone_b: f.tones[1],
    };
    const res = initial.id
      ? await supabase.from("products").update(row).eq("id", initial.id)
      : await supabase.from("products").insert({ ...row, sort_order: existingCount + 1 });
    if (res.error) {
      setError(res.error.message);
      setBusy(false);
      return;
    }
    onSaved();
  };

  return (
    <div className="adm-modal" role="dialog" aria-modal="true">
      <div className="adm-backdrop" onClick={onClose} />
      <div className="adm-dialog">
        <div className="adm-dialog-head">
          <h2>{isNew ? "Add a product" : `Edit ${initial.name}`}</h2>
          <button className="adm-x" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form className="adm-form" onSubmit={save}>
          <label className="adm-field">
            <span>Name</span>
            <input value={f.name} onChange={(e) => set("name", e.target.value)} required />
          </label>

          <div className="adm-two">
            <label className="adm-field">
              <span>Category</span>
              <select value={f.type} onChange={(e) => set("type", e.target.value as ProductType)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="adm-field">
              <span>Price (₹)</span>
              <input
                type="number"
                min={0}
                value={f.price}
                onChange={(e) => set("price", Number(e.target.value))}
              />
            </label>
          </div>

          <label className="adm-check">
            <input
              type="checkbox"
              checked={!!f.exclusive}
              onChange={(e) => set("exclusive", e.target.checked)}
            />
            <span>
              Mark as <b>Exclusive</b> ✦ — any piece, any category, shows under the gold
              Exclusive filter
            </span>
          </label>

          <div className="adm-two">
            <label className="adm-field">
              <span>Availability</span>
              <select
                value={f.status}
                onChange={(e) => set("status", e.target.value as ProductStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === "available" ? "In stock" : "Sold out"}
                  </option>
                ))}
              </select>
            </label>
            <label className="adm-field">
              <span>Fit note</span>
              <input
                value={f.fit}
                onChange={(e) => set("fit", e.target.value)}
                placeholder="Free size, fits bust up to 38&quot;"
              />
            </label>
          </div>

          <div className="adm-field">
            <span>Stock by size (quantity available)</span>
            <div className="adm-stock">
              {SIZES.map((s) => (
                <label className="adm-stock-cell" key={s}>
                  <span>{s}</span>
                  <input
                    type="number"
                    min={0}
                    value={f.stock?.[s] ?? 0}
                    onChange={(e) => setQty(s, Number(e.target.value))}
                  />
                </label>
              ))}
            </div>
            <p className="adm-hint">
              Enter how many of each size you have. A size with 0 won&apos;t appear when
              shoppers filter by that size. 1–3 total shows “Limited stock”; if every size is
              0 the piece shows as “Sold out” automatically (no need to set it below).
            </p>
          </div>

          <label className="adm-field">
            <span>Colours (comma separated)</span>
            <input
              value={coloursText}
              onChange={(e) => setColoursText(e.target.value)}
              placeholder="Black, Ivory, Pink"
            />
          </label>

          <label className="adm-field">
            <span>Description</span>
            <textarea rows={3} value={f.desc} onChange={(e) => set("desc", e.target.value)} />
          </label>

          <div className="adm-field">
            <span>
              Photos ({images.length}/{MAX_PHOTOS})
            </span>
            <div className="adm-photos">
              {images.map((url) => (
                <div className="adm-photo" key={url}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" />
                  <button
                    type="button"
                    className="adm-photo-x"
                    onClick={() => removePhoto(url)}
                    aria-label="Remove photo"
                  >
                    ×
                  </button>
                </div>
              ))}
              {images.length < MAX_PHOTOS && (
                <button
                  type="button"
                  className="adm-photo-add"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? "Uploading…" : "+ Photo"}
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={onPick}
            />
          </div>

          <div className="adm-two">
            <label className="adm-field">
              <span>Backdrop tone A</span>
              <input
                type="color"
                value={f.tones[0]}
                onChange={(e) => set("tones", [e.target.value, f.tones[1]])}
              />
            </label>
            <label className="adm-field">
              <span>Backdrop tone B</span>
              <input
                type="color"
                value={f.tones[1]}
                onChange={(e) => set("tones", [f.tones[0], e.target.value])}
              />
            </label>
          </div>
          <p className="adm-hint">
            The backdrop tones show as a soft gradient behind pieces with no photo yet.
          </p>

          {error && <p className="adm-error">{error}</p>}

          <div className="adm-actions">
            <button type="button" className="adm-btn adm-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="adm-btn" disabled={busy || uploading}>
              {busy ? "Saving…" : isNew ? "Add product" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
