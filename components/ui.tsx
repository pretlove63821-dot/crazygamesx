"use client";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { RATE, pct, type Row } from "@/lib/metrics";

export type Pick = (g: Row) => void;

export function Cover({ g, w = 320, className = "", eager }: { g: Row; w?: number; className?: string; eager?: boolean }) {
  const [bad, setBad] = useState(!g.img);
  const src = g.img.includes("imgs.crazygames.com") ? `${g.img}?format=auto&quality=72&metadata=none&width=${w}` : g.img;
  // An image can fail before React starts listening, so the ref below also checks once on mount.
  return bad
    ? <span aria-hidden className={`num grid place-items-center overflow-hidden bg-lemon text-2xl text-black ${className}`}>{g.name.slice(0, 2)}</span>
    // eslint-disable-next-line @next/next/no-img-element
    : <img src={src} alt="" loading={eager ? "eager" : "lazy"} referrerPolicy="no-referrer" ref={(el) => { if (el?.complete && !el.naturalWidth) setBad(true); }} onError={() => setBad(true)} className={`bg-line object-cover ${className}`} />;
}

export function Trend({ v, className = "", plain }: { v: number | null; className?: string; plain?: boolean }) {
  if (v == null) return <span className="text-soft">–</span>;
  const Icon = v < 0 ? TrendingDown : TrendingUp;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap font-semibold ${plain ? "" : v < 0 ? "text-coral" : "text-mint"} ${className}`}><Icon size="1.1em" aria-hidden />{pct(v)}</span>;
}

/** Plays per day as a small filled line, starting from zero. */
export function Spark({ g, days = 30, className = "h-9 w-32", color = "var(--color-ink)" }: { g: Row; days?: number; className?: string; color?: string }) {
  const id = useId(), v = (g.hist?.vals ?? []).slice(-days).flatMap((y, x) => (y == null ? [] : [[x, y]]));
  if (v.length < 3) return <span className={`grid place-items-center text-sm text-soft ${className}`}>New</span>;
  const max = Math.max(...v.map((p) => p[1])) || 1, a = v[0][0], end = v.at(-1)![0] - a || 1;
  const pts = v.map(([x, y]) => `${(((x - a) / end) * 100).toFixed(1)},${(29 - (y / max) * 27).toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className} aria-hidden>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity="0.45" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient>
      <polygon points={`0,30 ${pts} 100,30`} fill={`url(#${id})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const mouse = (e: PointerEvent) => e.pointerType === "mouse";

/** Leans gently toward the mouse. */
export function Magnetic({ children, pull = 0.25 }: { children: ReactNode; pull?: number }) {
  const still = useReducedMotion();
  const x = useSpring(0, { stiffness: 220, damping: 16 }), y = useSpring(0, { stiffness: 220, damping: 16 });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (still || !mouse(e)) return;
    const b = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - b.left - b.width / 2) * pull); y.set((e.clientY - b.top - b.height / 2) * pull);
  };
  return <motion.div style={{ x, y }} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }} className="inline-block">{children}</motion.div>;
}

/** Turns in 3D to follow the mouse. */
export function Tilt({ children, className = "", max = 12 }: { children: ReactNode; className?: string; max?: number }) {
  const still = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 180, damping: 18 }), rotateY = useSpring(0, { stiffness: 180, damping: 18 });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (still || !mouse(e)) return;
    const b = e.currentTarget.getBoundingClientRect();
    rotateY.set(((e.clientX - b.left) / b.width - 0.5) * max * 2); rotateX.set((0.5 - (e.clientY - b.top) / b.height) * max * 2);
  };
  return <div className={`[perspective:1000px] ${className}`} onPointerMove={move} onPointerLeave={() => { rotateX.set(0); rotateY.set(0); }}><motion.div style={{ rotateX, rotateY }} className="h-full">{children}</motion.div></div>;
}

/** Text that arrives letter by letter, the first time it is seen. */
export function Letters({ text, step = 0.012, tone = "pearl" }: { text: string; step?: number; tone?: string }) {
  let i = 0;
  return <>{text.split(" ").map((word, w) => (
    <span key={w} aria-hidden className="inline-block whitespace-nowrap pr-[0.22em]">
      {[...word].map((c) => (
        <motion.span key={i} className={`-my-[0.2em] inline-block py-[0.2em] ${tone}`} initial={{ opacity: 0, y: "0.45em" }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i++ * step, type: "spring", stiffness: 280, damping: 22 }}>{c}</motion.span>
      ))}
    </span>
  ))}</>;
}

export function Title({ children, note, tone = "pearl" }: { children: string; note?: string; tone?: string }) {
  return <div><h2 aria-label={children}><Letters text={children} tone={tone} /></h2>{note && <p className={`mt-3 max-w-2xl text-lg ${tone === "pearl" ? "text-soft" : "font-medium"}`}>{note}</p>}</div>;
}

/** Counts up to its value when it first comes into view, then follows changes. */
export function Count({ to, show }: { to: number; show: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null), seen = useInView(ref, { once: true }), v = useMotionValue(to), first = useRef(true), still = useReducedMotion();
  useEffect(() => {
    if (!seen || still) { if (ref.current) ref.current.textContent = show(to); return; }
    if (first.current) { v.set(to * 0.6); first.current = false; }
    const run = animate(v, to, { duration: 0.9, ease: [0.16, 1, 0.3, 1], onUpdate: (n) => { if (ref.current) ref.current.textContent = show(n); } });
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, seen, still]);
  return <span ref={ref}>{show(to)}</span>;
}

export type Bar = { key: string; label: string; sub?: string; value: number; show: string; note?: string; g?: Row };

/** A list where each row is its own bar, measured against the biggest, or against `top` if that is bigger. On colour blocks the bars turn white, through `--bar`. */
export function Bars({ rows, onPick, top = 0, className = "" }: { rows: Bar[]; onPick?: Pick; top?: number; className?: string }) {
  const max = Math.max(top, ...rows.map((r) => r.value), 1e-9);
  return (
    <ul className={`grid grid-cols-[minmax(0,1fr)] gap-1.5 ${className}`}>
      {rows.map((r) => {
        const g = r.g, inside = (
          <>
            <span aria-hidden className={`absolute inset-y-0 right-0 ${g ? "left-[4.9rem]" : "left-0"}`}><motion.span initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} style={{ width: `${(r.value / max) * 100}%` }} className="absolute inset-y-0 left-0 origin-left bg-[var(--bar,#505050)]" /></span>
            {g && <Cover g={g} w={160} className="relative aspect-video w-[4.9rem] shrink-0 self-stretch" />}
            <span className={`relative min-w-0 flex-1 font-semibold ${g ? "" : "pl-4"}`}><span className="block truncate leading-tight">{r.label}</span>{r.sub && <span className="block truncate text-sm font-medium leading-tight opacity-80">{r.sub}</span>}</span>
            <span className="relative shrink-0 text-right leading-tight sm:flex sm:items-baseline sm:gap-2.5"><span className="block text-lg font-bold sm:order-2">{r.show}</span>{r.note && <span className="block text-xs opacity-75 sm:text-sm">{r.note}</span>}</span>
          </>
        );
        const row = "relative flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-xl bg-current/10 pr-3 text-left sm:pr-4";
        return <li key={r.key}>{g && onPick ? <button onClick={() => onPick(g)} className={`${row} transition-transform hover:translate-x-1.5`}>{inside}</button> : <div className={row}>{inside}</div>}</li>;
      })}
    </ul>
  );
}

/** What a developer earns per 1,000 plays. One setting for the whole site. */
export function RateSlider({ rate, setRate, className = "" }: { rate: number; setRate: (n: number) => void; className?: string }) {
  return (
    <label className={`grid font-semibold ${className}`}><span className="text-lg">Developer earns <span className="num text-3xl">${rate.toFixed(2)}</span> per 1,000 plays</span>
      <input type="range" min={RATE.low} max={RATE.high} step={0.1} value={rate} onChange={(e) => setRate(+e.target.value)} style={{ ["--p" as string]: `${((rate - RATE.low) / (RATE.high - RATE.low)) * 100}%` }} className="w-full" /></label>
  );
}

/** A full-width colour block that grows to the edges as it scrolls in. */
export function Block({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null), { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.35"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  return <motion.section id={id} ref={ref} style={{ scale }} className={`origin-top rounded-[2.25rem] text-black [--bar:rgb(255_255_255/.5)] lg:rounded-[4rem] ${className}`}>{children}</motion.section>;
}
