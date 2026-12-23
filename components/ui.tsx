"use client";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { TrendingDown, TrendingUp } from "lucide-react";
import { useState, type PointerEvent, type ReactNode } from "react";
import { pct, type Row } from "@/lib/metrics";

export type Pick = (g: Row) => void;

export function Cover({ g, w = 320, className = "" }: { g: Row; w?: number; className?: string }) {
  const [bad, setBad] = useState(!g.img);
  const src = g.img.includes("imgs.crazygames.com") ? `${g.img}?format=auto&quality=80&metadata=none&width=${w}` : g.img;
  // An image can fail before React starts listening, so the ref below also checks once on mount.
  return bad
    ? <span aria-hidden className={`grid place-items-center bg-line font-display text-2xl text-lemon ${className}`}>{g.name.slice(0, 2)}</span>
    // eslint-disable-next-line @next/next/no-img-element
    : <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" ref={(el) => { if (el?.complete && !el.naturalWidth) setBad(true); }} onError={() => setBad(true)} className={`bg-line object-cover ${className}`} />;
}

export function Trend({ v }: { v: number | null }) {
  if (v == null) return <span className="text-soft">–</span>;
  const Icon = v < 0 ? TrendingDown : TrendingUp;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap font-semibold ${v < 0 ? "text-coral" : "text-mint"}`}><Icon size={15} aria-hidden />{pct(v)}</span>;
}

export function Spark({ g, days = 30 }: { g: Row; days?: number }) {
  const v = (g.hist?.vals ?? []).slice(-days).flatMap((y, x) => (y == null ? [] : [[x, y]]));
  if (v.length < 3) return <span className="text-sm text-soft">New</span>;
  const max = Math.max(...v.map((p) => p[1])) || 1, end = v.at(-1)![0] || 1;
  const pts = v.map(([x, y]) => `${((x / end) * 96 + 2).toFixed(1)},${(27 - (y / max) * 24).toFixed(1)}`).join(" ");
  return <svg viewBox="0 0 100 30" className="h-7 w-24" aria-hidden><polyline points={pts} fill="none" stroke="var(--color-sky)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

/** Leans gently toward the mouse. */
export function Magnetic({ children, pull = 0.25 }: { children: ReactNode; pull?: number }) {
  const still = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 16 }), y = useSpring(useMotionValue(0), { stiffness: 220, damping: 16 });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - b.left - b.width / 2) * pull); y.set((e.clientY - b.top - b.height / 2) * pull);
  };
  return <motion.div style={{ x, y }} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }} className="inline-block">{children}</motion.div>;
}

export function Bars({ rows, onPick }: { rows: { key: string; label: string; value: number; show: string; note?: string; g?: Row }[]; onPick?: Pick }) {
  const max = Math.max(...rows.map((r) => r.value), 1e-9);
  return (
    <ul className="grid gap-3">
      {rows.map((r) => {
        const name = <span className="truncate font-semibold">{r.label}</span>;
        return (
          <li key={r.key} title={`${r.label}: ${r.show}${r.note ? `, ${r.note}` : ""}`}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              {r.g && onPick ? <button onClick={() => onPick(r.g!)} className="flex min-w-0 hover:text-lemon">{name}</button> : name}
              <span className="shrink-0">{r.show}{r.note && <span className="ml-2 text-sm text-soft">{r.note}</span>}</span>
            </div>
            <div className="h-2.5"><motion.div initial={{ width: 0 }} whileInView={{ width: `${(r.value / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.7, ease: "easeOut" }} className="h-full min-w-1 rounded-r bg-sky" /></div>
          </li>
        );
      })}
    </ul>
  );
}
