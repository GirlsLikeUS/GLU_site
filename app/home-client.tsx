"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  SWATCH,
  FILTERS,
  SIZES,
  waLink,
  rupees,
  isSoldOut,
  stockBadge,
  isNew,
  IG_URL,
  type Product,
  type Size,
} from "./shop-data";
import { createClient } from "@/lib/supabase/browser";
import { fetchProducts, supabaseConfigured } from "@/lib/products";
import "./home.css";

/* Deterministic falling couture — no hydration mismatch */
// Falling decor. `kind` picks a bundled Twemoji SVG (consistent on every device — unlike
// OS emoji, which each platform renders in its own font). `left/size/dur/delay` set the
// position, scale, fall speed and stagger — kept exactly as the original emoji version.
type PetalKind = "flower" | "sparkle" | "bow" | "heart" | "butterfly" | "ballet";
const PETALS: { left: string; size: number; dur: number; delay: number; kind: PetalKind }[] = [
  { left: "4%", size: 24, dur: 19, delay: 0, kind: "flower" },
  { left: "13%", size: 16, dur: 24, delay: 5, kind: "sparkle" },
  { left: "22%", size: 28, dur: 20, delay: 9, kind: "bow" },
  { left: "33%", size: 18, dur: 26, delay: 2, kind: "heart" },
  { left: "45%", size: 22, dur: 18, delay: 12, kind: "butterfly" },
  { left: "56%", size: 15, dur: 23, delay: 6, kind: "sparkle" },
  { left: "66%", size: 26, dur: 20, delay: 1, kind: "flower" },
  { left: "76%", size: 19, dur: 25, delay: 10, kind: "ballet" },
  { left: "86%", size: 17, dur: 21, delay: 4, kind: "heart" },
  { left: "94%", size: 24, dur: 18, delay: 8, kind: "bow" },
];

/** Each falling-decor motif → its bundled Twemoji SVG (in public/decor/). These are the
    real emoji shapes as vectors, so they look identical on iOS / Android / TV, unlike the
    OS emoji they replace. Graphics: Twemoji (https://github.com/twitter/twemoji), CC BY 4.0. */
const DECOR: Record<PetalKind, string> = {
  flower: "/decor/flower.svg",
  sparkle: "/decor/sparkle.svg",
  bow: "/decor/bow.svg",
  heart: "/decor/heart.svg",
  butterfly: "/decor/butterfly.svg",
  ballet: "/decor/ballet.svg",
};

const WaIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a9.9 9.9 0 0 0-8.5 15l-1.3 4.8 4.9-1.3A9.9 9.9 0 1 0 12 2zm0 1.8a8.1 8.1 0 0 1 6.9 12.4l-.3.5.8 2.9-3-.8-.5.3A8.1 8.1 0 1 1 12 3.8zm-2.9 3.9c-.2 0-.5.1-.7.4-.3.3-1 .9-1 2.3s1 2.7 1.2 2.9c.1.2 2 3.2 5 4.4 2.4 1 2.9.8 3.5.8.6-.1 1.8-.7 2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4l-2-1c-.3-.1-.5-.2-.7.1l-.9 1.1c-.2.2-.3.2-.6.1a6.6 6.6 0 0 1-2-1.3 7.4 7.4 0 0 1-1.3-1.7c-.1-.3 0-.4.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.1z" />
  </svg>
);

const IgIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);

const Bow = ({ color }: { color: string }) => (
  <svg
    className="glu-bow"
    viewBox="0 0 64 64"
    fill="none"
    stroke={color}
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M32 30C22 16 8 16 8 26c0 10 14 10 24 4Z" />
    <path d="M32 30c10-14 24-14 24-4 0 10-14 10-24 4Z" />
    <circle cx="32" cy="30" r="3.5" />
    <path d="M30 33 22 54M34 33l8 21" />
  </svg>
);

/* Themed size filter — a custom dropdown so the open menu matches the site
   (a native <select>'s option list is drawn by the OS and can't be styled). */
function SizeFilter({
  value,
  onChange,
}: {
  value: "All" | Size;
  onChange: (v: "All" | Size) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const options: Array<"All" | Size> = ["All", ...SIZES];
  const label = (v: "All" | Size) => (v === "All" ? "All sizes" : v);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="glu-sizefilter" ref={ref}>
      <span className="glu-sizes-cap">Size</span>
      <div className="glu-sizedd">
        <button
          type="button"
          className={`glu-sizebtn${open ? " glu-sizebtn-open" : ""}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span>{label(value)}</span>
          <svg className="glu-sizecaret" viewBox="0 0 12 8" aria-hidden="true">
            <path
              d="M1 1.5 6 6.5 11 1.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {open && (
          <ul className="glu-sizemenu" role="listbox" aria-label="Filter by size">
            {options.map((o) => (
              <li key={o} role="option" aria-selected={value === o}>
                <button
                  type="button"
                  className={`glu-sizeopt${value === o ? " glu-sizeopt-on" : ""}`}
                  onClick={() => {
                    onChange(o);
                    setOpen(false);
                  }}
                >
                  <span>{label(o)}</span>
                  {value === o && (
                    <span className="glu-sizecheck" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* Product photo carousel — auto-advances every 3s, loops, and supports
   swipe / drag and tap dots or arrows. Falls back to nothing for 0–1 photos. */
/* Optimized product photo: next/image resizes to the display size, serves
   AVIF/WebP, lazy-loads and is CDN-cached. It fades in over the card's gradient
   so there's no blank flash. Parent must be position:relative (it uses `fill`). */
function Photo({
  src,
  alt,
  sizes,
  priority,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes ?? "(max-width: 820px) 50vw, 360px"}
      quality={82}
      priority={priority}
      draggable={false}
      onLoad={() => setLoaded(true)}
      className={`glu-img${loaded ? " glu-img-in" : ""}`}
    />
  );
}

function PhotoCarousel({
  images,
  alt,
  onZoom,
  priority,
}: {
  images: string[];
  alt: string;
  onZoom: (index: number) => void;
  priority?: boolean;
}) {
  const [i, setI] = useState(0);
  const [dragPx, setDragPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);
  const widthRef = useRef(1);
  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const n = images.length;

  const go = (next: number) => setI(((next % n) + n) % n);

  // autoplay: reschedules on every change, so manual nav also resets the 3s timer
  useEffect(() => {
    if (n <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const t = setTimeout(() => {
      if (!draggingRef.current) setI((p) => (p + 1) % n);
    }, 3000);
    return () => clearTimeout(t);
  }, [i, n]);

  const onDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    movedRef.current = false;
    setIsDragging(true);
    startX.current = e.clientX;
    widthRef.current = e.currentTarget.clientWidth || 1;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 8) movedRef.current = true;
    setDragPx(dx);
  };
  const onEnd = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    const dx = e.clientX - startX.current;
    const threshold = Math.max(40, widthRef.current * 0.15);
    if (dx <= -threshold) go(i + 1);
    else if (dx >= threshold) go(i - 1);
    setDragPx(0);
  };
  const stop = (e: React.PointerEvent) => e.stopPropagation();

  return (
    <div
      className="glu-carousel"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onEnd}
      onPointerCancel={onEnd}
      onClick={() => {
        if (!movedRef.current) onZoom(i);
      }}
    >
      <div
        className="glu-cartrack"
        style={{
          transform: `translateX(calc(${-i * 100}% + ${dragPx}px))`,
          transition: isDragging ? "none" : "transform 0.45s cubic-bezier(0.4, 0.1, 0.2, 1)",
        }}
      >
        {images.map((src, k) => (
          <div className="glu-carslide" key={k}>
            <Photo src={src} alt={`${alt} — photo ${k + 1}`} priority={priority && k === 0} />
          </div>
        ))}
      </div>
      <button
        type="button"
        className="glu-carnav glu-carprev"
        onPointerDown={stop}
        onClick={(e) => {
          e.stopPropagation();
          go(i - 1);
        }}
        aria-label="Previous photo"
      >
        ‹
      </button>
      <button
        type="button"
        className="glu-carnav glu-carnext"
        onPointerDown={stop}
        onClick={(e) => {
          e.stopPropagation();
          go(i + 1);
        }}
        aria-label="Next photo"
      >
        ›
      </button>
      <div className="glu-cardots">
        {images.map((_, k) => (
          <button
            type="button"
            key={k}
            className={`glu-cardot${k === i ? " glu-cardot-on" : ""}`}
            onPointerDown={stop}
            onClick={(e) => {
              e.stopPropagation();
              go(k);
            }}
            aria-label={`Go to photo ${k + 1}`}
            aria-current={k === i}
          />
        ))}
      </div>
      <button
        type="button"
        className="glu-zoombtn"
        onPointerDown={stop}
        onClick={(e) => {
          e.stopPropagation();
          onZoom(i);
        }}
        aria-label="Zoom photo"
      >
        <ZoomIcon />
      </button>
    </div>
  );
}

const ZoomIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
    <path
      d="M11 8v6M8 11h6M20.5 20.5 16 16"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/* Full-screen photo viewer with pinch-to-zoom + pan (touch), wheel-zoom + drag
   (desktop), swipe between photos, and Esc / × / backdrop-tap to close. It loads
   a larger, sharper variant of the SAME Supabase original on demand (quality 90) —
   no second copy is stored. Rendered to <body> via a portal so it sits above
   everything regardless of the card's stacking context. */
function Lightbox({
  images,
  startIndex,
  alt,
  onClose,
}: {
  images: string[];
  startIndex: number;
  alt: string;
  onClose: () => void;
}) {
  const n = images.length;
  const [i, setI] = useState(startIndex);
  const [t, setT] = useState({ s: 1, x: 0, y: 0 }); // scale + translate (px, around centre)
  const [swipeDx, setSwipeDx] = useState(0);
  const [dragging, setDragging] = useState(false); // suppress the transition mid-gesture
  const stageRef = useRef<HTMLDivElement>(null);
  const view = useRef({ s: 1, x: 0, y: 0 }); // synchronous mirror of t for gesture math
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const g = useRef<{
    mode: "pinch" | "pan" | "swipe";
    x: number;
    y: number;
    tx: number;
    ty: number;
    scale: number;
    dist: number;
    cx: number;
    cy: number;
    moved: boolean;
  } | null>(null);

  const clampXY = (s: number, x: number, y: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    const w = r?.width ?? 0;
    const h = r?.height ?? 0;
    const mx = ((s - 1) * w) / 2;
    const my = ((s - 1) * h) / 2;
    return { x: clamp(x, -mx, mx), y: clamp(y, -my, my) };
  };
  const setZoom = (s: number, x: number, y: number) => {
    const ns = clamp(s, 1, 4);
    const next = ns <= 1 ? { s: 1, x: 0, y: 0 } : { s: ns, ...clampXY(ns, x, y) };
    view.current = next;
    setT(next);
  };
  const go = (d: number) => {
    view.current = { s: 1, x: 0, y: 0 };
    setT(view.current);
    setSwipeDx(0);
    setI((p) => ((p + d) % n + n) % n);
  };

  // wheel-to-zoom (desktop) around the cursor — native listener so we can preventDefault
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const fx = e.clientX - r.left - r.width / 2;
      const fy = e.clientY - r.top - r.height / 2;
      const v = view.current;
      const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
      const ns = clamp(v.s * factor, 1, 4);
      const nx = fx - (ns / v.s) * (fx - v.x);
      const ny = fy - (ns / v.s) * (fy - v.y);
      setZoom(ns, nx, ny);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // lock body scroll + keyboard controls
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && n > 1) go(1);
      else if (e.key === "ArrowLeft" && n > 1) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setDragging(true);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = stageRef.current?.getBoundingClientRect();
    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const v = view.current;
      g.current = {
        mode: "pinch",
        x: midX,
        y: midY,
        tx: v.x,
        ty: v.y,
        scale: v.s,
        dist,
        cx: midX - (r?.left ?? 0) - (r?.width ?? 0) / 2,
        cy: midY - (r?.top ?? 0) - (r?.height ?? 0) / 2,
        moved: false,
      };
    } else {
      const v = view.current;
      g.current = {
        mode: v.s > 1 ? "pan" : "swipe",
        x: e.clientX,
        y: e.clientY,
        tx: v.x,
        ty: v.y,
        scale: v.s,
        dist: 1,
        cx: 0,
        cy: 0,
        moved: false,
      };
    }
  };

  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g0 = g.current;
    if (!g0) return;
    if (g0.mode === "pinch" && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const ns = clamp((g0.scale * dist) / g0.dist, 1, 4);
      const nx = g0.cx - (ns / g0.scale) * (g0.cx - g0.tx);
      const ny = g0.cy - (ns / g0.scale) * (g0.cy - g0.ty);
      setZoom(ns, nx, ny);
    } else if (g0.mode === "pan") {
      const dx = e.clientX - g0.x;
      const dy = e.clientY - g0.y;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) g0.moved = true;
      setZoom(g0.scale, g0.tx + dx, g0.ty + dy);
    } else if (g0.mode === "swipe") {
      const dx = e.clientX - g0.x;
      if (Math.abs(dx) > 6) g0.moved = true;
      setSwipeDx(dx);
    }
  };

  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const g0 = g.current;
    if (g0?.mode === "swipe" && pointers.current.size === 0) {
      const dx = swipeDx;
      setSwipeDx(0);
      const w = stageRef.current?.getBoundingClientRect().width ?? 0;
      const th = Math.max(50, w * 0.18);
      if (!g0.moved) {
        // a clean tap: zoom out if zoomed, otherwise dismiss
        if (view.current.s > 1) setZoom(1, 0, 0);
        else onClose();
      } else if (n > 1 && dx <= -th) go(1);
      else if (n > 1 && dx >= th) go(-1);
    }
    if (pointers.current.size === 1) {
      // one finger left after a pinch — continue as a pan/swipe from here
      const [[, p]] = [...pointers.current.entries()];
      const v = view.current;
      g.current = {
        mode: v.s > 1 ? "pan" : "swipe",
        x: p.x,
        y: p.y,
        tx: v.x,
        ty: v.y,
        scale: v.s,
        dist: 1,
        cx: 0,
        cy: 0,
        moved: false,
      };
    } else if (pointers.current.size === 0) {
      g.current = null;
      setDragging(false);
    }
  };

  const src = images[i];
  const zoomed = t.s > 1;

  return createPortal(
    <div
      className="glu-lb"
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} — photo viewer`}
    >
      <button
        type="button"
        className="glu-lb-close"
        onClick={onClose}
        aria-label="Close photo viewer"
      >
        ×
      </button>
      {n > 1 && (
        <span className="glu-lb-count" aria-hidden="true">
          {i + 1} / {n}
        </span>
      )}
      <div
        className="glu-lb-stage"
        ref={stageRef}
        style={{ cursor: zoomed ? "grab" : "zoom-out" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div
          className="glu-lb-trans"
          style={{
            transform: `translate(calc(-50% + ${t.x + (zoomed ? 0 : swipeDx)}px), -50%) scale(${t.s})`,
            transition: dragging ? "none" : "transform 0.3s cubic-bezier(0.4,0.1,0.2,1)",
          }}
        >
          <Image
            key={src}
            src={src}
            alt={`${alt}${n > 1 ? ` — photo ${i + 1}` : ""}`}
            fill
            sizes="100vw"
            quality={90}
            priority
            draggable={false}
            style={{ objectFit: "contain" }}
          />
        </div>
      </div>
      {n > 1 && (
        <>
          <button
            type="button"
            className="glu-lb-nav glu-lb-prev"
            onClick={() => go(-1)}
            aria-label="Previous photo"
          >
            ‹
          </button>
          <button
            type="button"
            className="glu-lb-nav glu-lb-next"
            onClick={() => go(1)}
            aria-label="Next photo"
          >
            ›
          </button>
          <div className="glu-lb-dots">
            {images.map((_, k) => (
              <button
                type="button"
                key={k}
                className={`glu-lb-dot${k === i ? " glu-lb-dot-on" : ""}`}
                onClick={() => go(k - i)}
                aria-label={`Go to photo ${k + 1}`}
                aria-current={k === i}
              />
            ))}
          </div>
        </>
      )}
      <span className="glu-lb-hint" aria-hidden="true">
        Pinch or scroll to zoom · tap to close
      </span>
    </div>,
    document.body
  );
}

function ProductCard({ p, priority }: { p: Product; priority?: boolean }) {
  const sold = isSoldOut(p); // manual "sold" OR every size at 0
  const badge = stockBadge(p); // "Sold out" | "Limited stock" | null
  // "New" depends on the current time, so compute it on the client after mount —
  // not during prerender, where Cache Components forbids Date.now() (it would
  // otherwise freeze a build-time timestamp into the static HTML).
  const [fresh, setFresh] = useState(false);
  useEffect(() => setFresh(isNew(p)), [p]);
  const [zoomAt, setZoomAt] = useState<number | null>(null); // open photo viewer at index
  // sizes that currently have stock, in the canonical XS→Free size order
  const availSizes = SIZES.filter((s) => (p.stock?.[s] ?? 0) > 0);
  // all photos for this piece (fall back to the single img field, then none)
  const images = p.images && p.images.length ? p.images : p.img ? [p.img] : [];
  const msg = sold
    ? `Hi! Could you tell me if ${p.name} will be restocked?`
    : `Hi! I'd like to order ${p.name}. Colour: `;
  return (
    <article
      className={`glu-card glu-reveal${sold ? " glu-sold" : ""}${
        p.exclusive ? " glu-lux" : ""
      }`}
    >
      <div
        className="glu-photo"
        style={{ background: `linear-gradient(160deg, ${p.tones[0]}, ${p.tones[1]})` }}
      >
        {images.length > 1 ? (
          <PhotoCarousel images={images} alt={p.name} onZoom={(idx) => setZoomAt(idx)} priority={priority} />
        ) : images.length === 1 ? (
          <button
            type="button"
            className="glu-zoomtap"
            onClick={() => setZoomAt(0)}
            aria-label={`Zoom ${p.name}`}
          >
            <Photo src={images[0]} alt={p.name} priority={priority} />
            <span className="glu-zoombtn" aria-hidden="true">
              <ZoomIcon />
            </span>
          </button>
        ) : (
          <Bow color={p.bow} />
        )}
        {badge && (
          <span className={`glu-ptag${sold ? " glu-ptag-sold" : ""}`}>{badge}</span>
        )}
      </div>
      {zoomAt !== null && (
        <Lightbox
          images={images}
          startIndex={zoomAt}
          alt={p.name}
          onClose={() => setZoomAt(null)}
        />
      )}
      <div className="glu-info">
        {(fresh || p.exclusive) && (
          <div className="glu-tags">
            {fresh && <span className="glu-new">New</span>}
            {p.exclusive && <span className="glu-lux-tag">Exclusive ✦</span>}
          </div>
        )}
        <h3>{p.name}</h3>
        <p className="glu-meta">{p.fit}</p>
        <p className="glu-desc">{p.desc}</p>
        <div className="glu-colours">
          {p.colours.map((c) => (
            <span
              key={c}
              className="glu-dot"
              title={c}
              style={{ background: SWATCH[c] || "#ddd" }}
            />
          ))}
          <span className="glu-names">{p.colours.join(", ")}</span>
        </div>
        {!sold && availSizes.length > 0 && (
          <p className="glu-sizes">
            <span className="glu-sizes-label">Available</span>
            {availSizes.map((s) => (
              <span key={s} className="glu-size-pill">
                {s}
              </span>
            ))}
          </p>
        )}
        <div className="glu-buy">
          <span className="glu-price">{rupees(p.price)}</span>
          <a
            className={`glu-btn glu-small${sold ? " glu-ghost" : ""}`}
            href={waLink(msg)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WaIcon />
            {sold ? "Ask about restock" : "Order on WhatsApp"}
          </a>
        </div>
      </div>
    </article>
  );
}

export default function HomeClient({ initialProducts }: { initialProducts: Product[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [size, setSize] = useState<"All" | Size>("All");
  // Products are server-rendered and passed in as `initialProducts` (fast first
  // paint, and crawlable by Google / AI). When Supabase is configured we still
  // refresh from the DB in the background on mount, so admin edits appear right
  // away and any stale cached list self-corrects; on failure we keep the server
  // list rather than clobbering it with the seed.
  const configured = supabaseConfigured();
  const [products, setProducts] = useState<Product[]>(initialProducts);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const supabase = createClient();
    fetchProducts(supabase)
      .then((rows) => {
        if (active) setProducts(rows); // live DB result, empty included
      })
      .catch((err) => {
        console.warn("[GLU] product refresh failed, keeping server list:", err?.message ?? err);
      });
    return () => {
      active = false;
    };
  }, [configured]);

  // mouse parallax (depth + cursor glow)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--mx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
        el.style.setProperty("--my", (e.clientY / window.innerHeight - 0.5).toFixed(3));
        el.style.setProperty("--cx", `${e.clientX}px`);
        el.style.setProperty("--cy", `${e.clientY}px`);
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // gentle reveal-on-scroll
  useEffect(() => {
    const root = stageRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>(".glu-reveal"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("glu-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("glu-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [filter, size, products]);

  const shown = products
    .filter((p) =>
      filter === "All"
        ? true
        : filter === "Exclusive"
        ? !!p.exclusive
        : p.type === filter
    )
    .filter((p) => size === "All" || (p.stock?.[size] ?? 0) > 0)
    .sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)));

  return (
    <div className="glu-root" ref={stageRef} id="top">
      {/* ---- living background ---- */}
      <div className="glu-bg" aria-hidden="true">
        <span className="glu-aurora glu-a1" />
        <span className="glu-aurora glu-a2" />
        <span className="glu-aurora glu-a3" />
        <span className="glu-aurora glu-a4" />
      </div>
      <div className="glu-wm" aria-hidden="true" />
      <div className="glu-grain" aria-hidden="true" />
      <div className="glu-vig" aria-hidden="true" />
      <div className="glu-cursor" aria-hidden="true" />
      <div className="glu-petals" aria-hidden="true">
        {PETALS.map((p, i) => (
          <span
            key={i}
            style={{
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={DECOR[p.kind]} alt="" />
          </span>
        ))}
      </div>

      {/* ---- header ---- */}
      <header className="glu-header">
        <div className="glu-wrap glu-bar">
          <a className="glu-brand" href="#top" aria-label="Girls Like Us, home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/GLU_Logo.jpg" alt="" />
            <span>Girls Like Us</span>
          </a>
          <nav aria-label="Main" className="glu-nav">
            <a href="#collection">Collection</a>
            <a href="#how">How to order</a>
            <a href="#details">Delivery</a>
            <a href="#about">About</a>
          </nav>
          <a
            className="glu-btn glu-small"
            href={waLink("Hi! I'd like to know more about Girls Like Us.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WaIcon />
            WhatsApp
          </a>
        </div>
      </header>

      <main>
        {/* ---- hero ---- */}
        <section className="glu-wrap glu-hero">
          <div className="glu-herogrid">
            <div>
              <p className="glu-eyebrow glu-reveal">Chosen by me, for that new-dress feeling</p>
              <h1 className="glu-h1 glu-reveal">
                Curated western wear, in <span className="glu-shimmer">limited pieces.</span>
              </h1>
              <div className="glu-cta glu-reveal">
                <a className="glu-btn" href="#collection">
                  Shop the collection
                </a>
                <a
                  className="glu-btn glu-ghost"
                  href={waLink("Hi! I'd like to order from Girls Like Us.")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Order on WhatsApp
                </a>
              </div>
              <ul className="glu-facts glu-reveal">
                <li>Hand-picked personally</li>
                <li>Limited pieces</li>
                <li>Delivery across India</li>
              </ul>
            </div>
            <div className="glu-med glu-reveal">
              <span className="glu-halo" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/GLU_Logo.jpg" alt="Girls Like Us logo" />
            </div>
          </div>
        </section>

        {/* ---- collection ---- */}
        <section className="glu-wrap glu-collection" id="collection">
          <div className="glu-head glu-reveal">
            <p className="glu-kicker">The collection</p>
            <h2 className="glu-h2">Pieces on the rack</h2>
            <p className="glu-sub">
              New pieces are added as they arrive. When a piece is gone, it&apos;s gone.
            </p>
          </div>
          <div className="glu-chips glu-reveal" role="group" aria-label="Filter by type and size">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`glu-chip${f === "Exclusive" ? " glu-chip-lux" : ""}${filter === f ? " glu-chip-on" : ""}`}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
            <SizeFilter value={size} onChange={setSize} />
          </div>
          {shown.length === 0 ? (
            <p className="glu-empty">
              {products.length === 0
                ? "New pieces are on their way — check back very soon. 🎀"
                : size === "All"
                ? "Nothing in this selection just yet. Try another category."
                : `No pieces in size ${size} right now. Try another size or category.`}
            </p>
          ) : (
            <div className="glu-products">
              {shown.map((p, i) => (
                <ProductCard key={p.id ?? p.name} p={p} priority={i === 0} />
              ))}
            </div>
          )}
        </section>

        {/* ---- styling band ---- */}
        <section className="glu-wrap glu-styling">
          <div className="glu-band glu-reveal">
            <h2 className="glu-h2">Not sure what to wear?</h2>
            <p>
              Tell us your occasion — a trip, a birthday, a concert — and we&apos;ll style it
              from the collection.
            </p>
            <a
              className="glu-btn"
              href={waLink("Hi! I need help styling an outfit. My occasion is: ")}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ask for styling
            </a>
          </div>
        </section>

        {/* ---- how to order ---- */}
        <section className="glu-wrap glu-how" id="how">
          <div className="glu-head glu-reveal">
            <p className="glu-kicker">Three little steps</p>
            <h2 className="glu-h2">How to order</h2>
          </div>
          <div className="glu-steps">
            {[
              { n: "01", t: "Pick your piece", d: "Choose from the collection, or tell us your occasion and we'll suggest options." },
              { n: "02", t: "Message us", d: "Send the piece, colour and your delivery address on WhatsApp or Instagram." },
              { n: "03", t: "Pay and we ship", d: "Pay by UPI and we'll pack it like a gift and send it your way." },
            ].map((s) => (
              <div className="glu-step glu-reveal" key={s.n}>
                <b>{s.n}</b>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---- details ---- */}
        <section className="glu-wrap glu-details" id="details">
          <div className="glu-head glu-reveal">
            <p className="glu-kicker">The practical bits</p>
            <h2 className="glu-h2">Fit, delivery &amp; policies</h2>
          </div>
          <dl className="glu-list">
            {[
              ["Fit", "Most pieces are free size, and each listing says how far it stretches. Not sure? Send us your bust measurement and we'll tell you honestly if it will fit."],
              ["Delivery", "Chennai in about 3 days. Most other places in 5–7 working days. Remote pincodes can take 10–15 working days."],
              ["Shipping", "₹70 per order."],
              ["Payment", "Prepaid by UPI. Currently not accepting cash on delivery."],
              ["Cancellations", "Orders can't be cancelled once confirmed."],
              ["Exchanges", "For damaged or wrong items only. Message us within 24 hours with an unboxing video."],
            ].map(([dt, dd]) => (
              <div className="glu-reveal" key={dt}>
                <dt>{dt}</dt>
                <dd>{dd}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---- about ---- */}
        <section className="glu-wrap glu-about" id="about">
          <div className="glu-inner glu-reveal">
            <p className="glu-script">Hi, I&apos;m Divyalakshmi.</p>
            <h2 className="glu-h2">The girl behind the rack</h2>
            <p>
              For years I was only the customer. Shopping was my happy place, and I loved the
              unboxing as much as the outfit. So I started Girls Like Us: a small collection
              where every piece is chosen by me and packed like a gift.
            </p>
            <p>
              You may also know me from{" "}
              <a href="https://instagram.com/glowthisway" target="_blank" rel="noopener noreferrer">
                @glowthisway
              </a>
              .
            </p>
          </div>
        </section>
      </main>

      {/* ---- footer ---- */}
      <footer className="glu-footer">
        <div className="glu-wrap glu-foot glu-reveal">
          <h2 className="glu-h2">Ready to order?</h2>
          <div className="glu-links">
            <a
              className="glu-btn"
              href={waLink("Hi! I'd like to place an order.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WaIcon />
              Message us on WhatsApp
            </a>
            <a className="glu-btn glu-ghost" href={IG_URL} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          </div>
          <p className="glu-fine">© 2026 Girls Like Us · Chennai · Hand picked by Divyalakshmi</p>
          <p className="glu-fine glu-credit">
            Decorative emoji graphics by{" "}
            <a href="https://github.com/twitter/twemoji" target="_blank" rel="noopener noreferrer">
              Twemoji
            </a>
            , licensed{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">
              CC&nbsp;BY&nbsp;4.0
            </a>
            .
          </p>
        </div>
      </footer>

      {/* ---- floating Instagram link ---- */}
      <a
        className="glu-btn glu-float"
        href={IG_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Follow Girls Like Us on Instagram"
      >
        <IgIcon />
        <span>Instagram</span>
      </a>
    </div>
  );
}
