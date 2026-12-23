"use client";
import { motion } from "framer-motion";
import { ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RATE, date, earns, full, k, usd, type Row } from "@/lib/metrics";
import { Cover, Trend } from "./ui";

function History({ g }: { g: Row }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(560), [hit, setHit] = useState<number | null>(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect(); }, []);
  const pts = g.hist!.vals.flatMap((v, i) => (v == null ? [] : [{ d: g.hist!.from + i, v }]));
  const H = 230, L = 46, B = 26, T = 14, max = Math.max(...pts.map((p) => p.v)) * 1.08 || 1, a = pts[0].d, z = Math.max(pts.at(-1)!.d, a + 1);
  const x = (d: number) => L + ((d - a) / (z - a)) * (w - L - 10), y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = pts.map((p) => `${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join(" "), on = hit == null ? null : pts[hit];
  const near = (px: number) => setHit(pts.reduce((best, p, i) => (Math.abs(x(p.d) - px) < Math.abs(x(pts[best].d) - px) ? i : best), 0));
  return (
    <div ref={box} className="relative min-w-0 overflow-hidden">
      <svg width={w} height={H} role="img" tabIndex={0} aria-label={`Plays per day for ${g.name}, ${date(a)} to ${date(z)}. Use the arrow keys to read each day.`} className="touch-pan-y"
        onPointerMove={(e) => near(e.clientX - e.currentTarget.getBoundingClientRect().left)} onPointerLeave={() => setHit(null)} onBlur={() => setHit(null)}
        onKeyDown={(e) => { const s = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (s) { e.preventDefault(); setHit((h) => Math.min(pts.length - 1, Math.max(0, (h ?? pts.length) + s))); } }}>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={w - 10} y1={y((max / 1.08) * f)} y2={y((max / 1.08) * f)} stroke="var(--color-line)" /><text x={L - 8} y={y((max / 1.08) * f) + 4} textAnchor="end" fontSize="12" fill="var(--color-soft)">{k((max / 1.08) * f)}</text></g>)}
        <polygon points={`${x(a)},${y(0)} ${line} ${x(pts.at(-1)!.d)},${y(0)}`} fill="var(--color-sky)" opacity="0.14" />
        <polyline points={line} fill="none" stroke="var(--color-sky)" strokeWidth="2" strokeLinejoin="round" />
        {[a, Math.round((a + z) / 2), z].map((d, i) => <text key={i} x={x(d)} y={H - 6} textAnchor={(["start", "middle", "end"] as const)[i]} fontSize="12" fill="var(--color-soft)">{date(d)}</text>)}
        {on && <><line x1={x(on.d)} x2={x(on.d)} y1={T} y2={H - B} stroke="var(--color-ink)" strokeWidth="1" /><circle cx={x(on.d)} cy={y(on.v)} r="5" fill="var(--color-sky)" stroke="var(--color-panel)" strokeWidth="2" /></>}
      </svg>
      {on && <p aria-live="polite" className="pointer-events-none absolute whitespace-nowrap top-0 rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-deep" style={{ left: Math.min(Math.max(x(on.d) - 85, 0), w - 180) }}>{date(on.d)}: {full(on.v)} plays</p>}
    </div>
  );
}

export default function Detail({ g, rate, onClose }: { g: Row; rate: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!; d.showModal(); document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, []);
  const year = g.released?.slice(0, 4), low = earns(g.perDay, g.genre, RATE.low), high = earns(g.perDay, g.genre, RATE.high), mid = earns(g.perDay, g.genre, rate);
  const facts: [string, React.ReactNode][] = [
    ["Last day", g.day1 == null ? "–" : full(g.day1)], ["Last 7 days", k(g.week)], ["Last 30 days", k(g.month)], ["All time", k(g.plays)],
    ["Week change", <Trend key="t" v={g.growth} />], ["Rank today", g.rank ? `#${g.rank}` : "–"], ["Likes", g.rating ? `${g.rating}% of ${k(g.votes)}` : "–"], ["Released", year ?? "–"],
  ];
  return (
    <dialog ref={ref} aria-label={g.name} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current!.close()} className="m-0 ml-auto h-dvh max-h-none w-full max-w-2xl bg-transparent p-0 text-ink backdrop:bg-deep/80">
      <motion.div initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 28 }} className="min-h-full bg-panel pb-8">
        <div className="relative">
          <Cover g={g} w={960} className="aspect-video w-full text-6xl" />
          <button onClick={() => ref.current!.close()} aria-label="Close" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-deep text-ink hover:text-lemon"><X aria-hidden /></button>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 p-5 sm:p-7">
          <div><h2>{g.name}</h2><p className="mt-2 text-soft">{g.genre} game by {g.dev}{g.back && <>. It is number {g.back} on CrazyGames’ own “Can’t stop playing” list</>}.</p>{g.about && <p className="mt-3">{g.about.length > 255 ? g.about.replace(/\s\S*$/, "…") : g.about}</p>}</div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">{facts.map(([t, v]) => <div key={t}><dt className="text-sm text-soft">{t}</dt><dd className="text-lg font-bold">{v}</dd></div>)}</dl>
          <div><h3 className="mb-3 text-xl">Plays per day</h3>{g.hist && g.hist.vals.filter((v) => v != null).length > 1 ? <History g={g} /> : <p className="text-soft">Too new to show. Daily numbers appear after a few days of tracking.</p>}</div>
          {g.perDay > 0 && <div className="rounded-2xl bg-deep p-5"><h3 className="text-xl">Estimated developer earnings</h3><p className="mt-2 text-3xl font-bold">~{usd(mid * 30)} a month</p><p className="mt-2 text-soft">It could be anywhere from {usd(low * 30)} to {usd(high * 30)}. This is a guess from play counts, not a real figure. CrazyGames does not publish earnings, and purchases inside the game are not included.</p></div>}
          <a href={g.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-lemon px-6 font-bold text-deep">Play on CrazyGames<ExternalLink size={18} aria-hidden /></a>
        </div>
      </motion.div>
    </dialog>
  );
}
