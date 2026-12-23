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
        <linearGradient id="plays" x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--color-lemon)" stopOpacity="0.4" /><stop offset="1" stopColor="var(--color-lemon)" stopOpacity="0" /></linearGradient>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={w - 10} y1={y((max / 1.08) * f)} y2={y((max / 1.08) * f)} stroke="var(--color-line)" /><text x={L - 8} y={y((max / 1.08) * f) + 4} textAnchor="end" fontSize="12" fill="var(--color-soft)">{k((max / 1.08) * f)}</text></g>)}
        <polygon points={`${x(a)},${y(0)} ${line} ${x(pts.at(-1)!.d)},${y(0)}`} fill="url(#plays)" />
        <polyline points={line} fill="none" stroke="var(--color-lemon)" strokeWidth="2.5" strokeLinejoin="round" />
        {[a, Math.round((a + z) / 2), z].map((d, i) => <text key={i} x={x(d)} y={H - 6} textAnchor={(["start", "middle", "end"] as const)[i]} fontSize="12" fill="var(--color-soft)">{date(d)}</text>)}
        {on && <><line x1={x(on.d)} x2={x(on.d)} y1={T} y2={H - B} stroke="var(--color-ink)" strokeWidth="1" /><circle cx={x(on.d)} cy={y(on.v)} r="5" fill="var(--color-lemon)" stroke="var(--color-night)" strokeWidth="2" /></>}
      </svg>
      {on && <p aria-live="polite" className="pointer-events-none absolute whitespace-nowrap top-0 rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-black" style={{ left: Math.min(Math.max(x(on.d) - 85, 0), w - 180) }}>{date(on.d)}: {full(on.v)} plays</p>}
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
    ["Last day", g.day1 == null ? "–" : k(g.day1)], ["Last 7 days", k(g.week)], ["Last 30 days", k(g.month)], ["All time", k(g.plays)],
    ["Week change", <Trend key="t" v={g.growth} />], ["Rank today", g.rank ? `#${g.rank}` : "–"], [g.votes ? `Likes, ${k(g.votes)} votes` : "Likes", g.rating ? `${g.rating}%` : "–"], ["Released", year ?? "–"],
  ];
  return (
    <dialog ref={ref} aria-label={g.name} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current!.close()} className="m-0 ml-auto h-dvh max-h-none w-full max-w-2xl bg-transparent p-0 text-ink backdrop:bg-black/80 backdrop:backdrop-blur-sm">
      <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 28 }} className="min-h-full bg-night pb-10">
        <button onClick={() => ref.current!.close()} aria-label="Close" className="fixed right-4 top-4 z-10 grid size-12 place-items-center rounded-full bg-deep/80 backdrop-blur-md hover:bg-lemon hover:text-black"><X aria-hidden /></button>
        <div className="relative">
          {/* The small cover is already loaded, so it fills in while the big one arrives. */}
          <Cover g={g} w={360} className="absolute inset-0 h-full w-full" />
          <Cover g={g} w={1100} eager className="relative aspect-[4/3] w-full !bg-transparent text-6xl sm:aspect-video" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#000_2%,rgb(0_0_0/.55)_40%,transparent_75%)]" />
          <div className="absolute inset-x-0 bottom-0 px-5 sm:px-8"><h2 className="pearl !text-5xl sm:!text-6xl">{g.name}</h2><p className="text-ink/80">{g.genre} game by {g.dev}</p></div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-7 px-5 pt-5 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <a href={g.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-13 items-center gap-2 rounded-full bg-lemon px-6 font-bold text-black">Play on CrazyGames<ExternalLink size={18} aria-hidden /></a>
            {g.back && <p className="text-soft">Number {g.back} on CrazyGames’ own “Can’t stop playing” list.</p>}
          </div>
          {g.about && <p className="text-lg text-ink/85">{g.about.length > 255 ? g.about.replace(/\s\S*$/, "…") : g.about}</p>}
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">{facts.map(([t, v]) => <div key={t} className="rounded-2xl bg-panel p-4"><dt className="text-sm text-soft">{t}</dt><dd className="num mt-1 text-2xl">{v}</dd></div>)}</dl>
          <div><h3 className="mb-4 text-2xl">Plays per day</h3>{g.hist && g.hist.vals.filter((v) => v != null).length > 1 ? <History g={g} /> : <p className="text-soft">Too new to show. Daily numbers appear after a few days of tracking.</p>}</div>
          {g.perDay > 0 && <div className="rounded-3xl bg-panel p-6"><h3 className="text-xl">Estimated developer earnings</h3><p className="num money mt-2 text-6xl">~{usd(mid * 30)}</p><p className="font-semibold">a month</p><p className="mt-3 text-soft">It could be anywhere from {usd(low * 30)} to {usd(high * 30)}. This is a guess from play counts, not a real figure. CrazyGames does not publish earnings, and purchases inside the game are not included.</p></div>}
        </div>
      </motion.div>
    </dialog>
  );
}
