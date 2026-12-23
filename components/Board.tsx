"use client";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { earns, full, k, pct, usd, type Row } from "@/lib/metrics";
import { Cover, Spark, Title, Trend, type Pick } from "./ui";

const TABS = [
  ["day1", "Last day", "Plays in the last day"], ["week", "7 days", "Plays in the last 7 days"], ["month", "30 days", "Plays in the last 30 days"],
  ["plays", "All time", "Plays since release"], ["growth", "Growing fastest", "Last 7 days against the 7 before, for games with 2,000+ plays a day"],
  ["earn", "Best earning", "Estimated earnings per month. Games without daily counts use their average since release"], ["rating", "Best rated", "Share of likes, for games with 10,000+ votes"],
] as const;
const STEP = 12;
type Key = (typeof TABS)[number][0];

export default function Board({ rows, loading, rate, onPick }: { rows: Row[]; loading: boolean; rate: number; onPick: Pick }) {
  const [key, setKey] = useState<Key>("day1"), [q, setQ] = useState(""), [genre, setGenre] = useState(""), [show, setShow] = useState(STEP), find = useDeferredValue(q.trim().toLowerCase());
  const genres = useMemo(() => [...new Set(rows.map((r) => r.genre))].sort(), [rows]);
  const list = useMemo(() => {
    const value = (r: Row) => (key === "earn" ? (r.pace.how === "old" ? null : earns(r.pace.perDay, r.genre, rate)) : key === "growth" ? (r.perDay < 2000 ? null : r.growth) : key === "rating" ? (r.votes < 1e4 ? null : r.rating + r.votes / 1e10) : r[key]);
    const wanted = (r: Row) => (!genre || r.genre === genre) && (r.name + " " + r.dev).toLowerCase().includes(find);
    const found = rows.flatMap((r) => { const v = value(r); return v == null || !(key === "growth" || v > 0) ? [] : [{ r, v }]; })
      .sort((a, b) => b.v - a.v).map((x, i) => ({ ...x, place: i + 1 }))
      .filter(({ r }) => wanted(r));
    // A search also finds games that have no number for this list. They come last, without a place.
    const have = new Set(found.map((x) => x.r)), rest = find ? rows.filter((r) => wanted(r) && !have.has(r)).sort((a, b) => b.plays - a.plays).map((r) => ({ r, v: 0, place: 0 })) : [];
    // The game you typed comes first, then names that start with it, then the rest in their usual order.
    const near = (r: Row) => { const n = r.name.toLowerCase(); return n === find ? 0 : n.startsWith(find) ? 1 : 2; };
    return find ? [...found, ...rest].sort((a, b) => near(a.r) - near(b.r)) : found;
  }, [rows, key, find, genre, rate]);
  const tab = TABS.find((t) => t[0] === key)!, max = list.reduce((m, x) => Math.max(m, x.v), 1e-9), money = (r: Row, days = 1) => (r.pace.perDay ? `~${usd(earns(r.pace.perDay, r.genre, rate) * days)}` : "–");
  const main = (r: Row) => (key === "growth" ? pct(r.growth) : key === "earn" ? money(r, 30) : key === "rating" ? `${r.rating}%` : k(r[key]));
  // The one column that would repeat the headline number shows the last day instead.
  const side: [string, string, (r: Row) => React.ReactNode][] = [
    key === "growth" ? ["Last day", "w-24", (r) => k(r.day1)] : ["Week", "w-24", (r) => <Trend v={r.growth} />],
    key === "rating" ? ["Last day", "w-16", (r) => k(r.day1)] : ["Likes", "w-16", (r) => (r.rating ? `${r.rating}%` : "–")],
    key === "plays" ? ["Last day", "w-20", (r) => k(r.day1)] : ["All time", "w-20", (r) => k(r.plays)],
    key === "earn" ? ["Last day", "w-20", (r) => k(r.day1)] : ["Est. a day", "w-20", (r) => money(r)],
  ];
  const field = "min-h-12 rounded-full bg-panel px-5 text-base";

  return (
    <section id="board" className="wrap py-16 lg:py-24">
      <Title note={loading ? "Loading all the games…" : `${full(rows.length)} CrazyGames games. The busiest are counted every day, the rest at least once a week.`}>The full ranking</Title>
      <div role="group" aria-label="Rank by" className="scroll-x -mx-4 mt-7 flex gap-1.5 px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {TABS.map(([id, label]) => (
          <button key={id} aria-pressed={key === id} onClick={() => { setKey(id); setShow(STEP); }} className={`relative min-h-12 shrink-0 rounded-full px-5 font-bold ${key === id ? "text-black" : "bg-panel hover:bg-line"}`}>
            {key === id && <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-lemon" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}<span className="relative">{label}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className={`${field} flex w-full items-center gap-2.5 focus-within:outline-3 focus-within:outline-lemon sm:w-80`}><Search size={18} className="shrink-0 text-soft" aria-hidden /><input value={q} onChange={(e) => { setQ(e.target.value); setShow(STEP); }} placeholder="Find a game or developer" aria-label="Find a game or developer" className="w-full min-w-0 bg-transparent outline-none placeholder:text-soft" /></label>
        <select value={genre} onChange={(e) => { setGenre(e.target.value); setShow(STEP); }} aria-label="Type of game" className={`${field} w-full sm:w-auto`}><option value="">All types</option>{genres.map((g) => <option key={g}>{g}</option>)}</select>
        <p className="mt-1 text-soft sm:ml-3 sm:mt-0">{tab[2]}</p>
      </div>
      <div aria-hidden className="mb-2 mt-8 hidden items-center gap-5 pr-6 text-right text-sm text-soft lg:flex">
        <span className="flex-1" /><span className="w-32 text-left">30 days</span>{side.map(([t, w]) => <span key={t} className={w}>{t}</span>)}<span className="w-28 font-semibold text-ink">{tab[1]}</span>
      </div>
      <ol className="mt-5 grid gap-1.5 lg:mt-0 lg:gap-2">
        {list.slice(0, show).map(({ r, v, place }) => (
          <motion.li key={r.slug} layout="position" transition={{ type: "spring", stiffness: 320, damping: 34 }}>
            <button onClick={() => onPick(r)} className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl bg-panel pr-3.5 text-left transition-colors hover:bg-[#222] [--c:min(34%,10rem)] sm:gap-5 lg:pr-6 lg:[--c:11rem]">
              <span aria-hidden className="absolute inset-y-0 left-[var(--c)] right-0"><span style={{ width: `${Math.max(0, (v / max) * 100)}%` }} className="absolute inset-y-0 left-0 border-b-4 border-lemon bg-[linear-gradient(90deg,#262626,#4a4a4a)] transition-[width] duration-700" /></span>
              <span className="relative w-[var(--c)] shrink-0 self-stretch overflow-hidden">
                <Cover g={r} w={360} className="aspect-video h-full w-full transition-transform duration-500 group-hover:scale-110" />
                {place > 0 && <span className={`num absolute bottom-0 left-0 rounded-tr-xl px-2.5 py-1 text-lg sm:text-2xl ${place < 4 ? "bg-lemon text-black" : "bg-black text-white"}`}><span className="sr-only">Number </span>{place}</span>}
              </span>
              <span className="relative min-w-0 flex-1 py-2.5">
                <span className="line-clamp-2 font-bold leading-tight sm:text-xl">{r.name}</span>
                <span className="mt-0.5 flex items-center gap-2 text-sm text-ink/70"><span className="truncate">{r.dev}</span>
                  {key === "day1" && !!r.move && <span className={`inline-flex shrink-0 items-center font-semibold ${r.move > 0 ? "text-mint" : "text-coral"}`} title={`${r.move > 0 ? "Up" : "Down"} ${Math.abs(r.move)} since the day before`}>{r.move > 0 ? <ArrowUp size={14} aria-label="Up" /> : <ArrowDown size={14} aria-label="Down" />}{Math.abs(r.move)}</span>}
                </span>
              </span>
              <span className="relative hidden lg:block"><Spark g={r} /></span>
              {side.map(([t, w, show]) => <span key={t} className={`relative hidden text-right lg:block ${w}`}><span className="sr-only">{t}: </span>{show(r)}</span>)}
              <span className="relative shrink-0 text-right lg:w-28"><span className="num block text-xl sm:text-3xl">{main(r)}</span>
                <span className="text-sm lg:hidden">{key === "growth" || key === "rating" ? <span className="text-ink/70">{k(r.day1)} plays</span> : <Trend v={r.growth} />}</span></span>
            </button>
          </motion.li>
        ))}
      </ol>
      {!list.length && <p className="mt-4 rounded-2xl bg-panel p-6">{loading ? "Still loading the rest of the games. One moment…" : "No game matches. Try a shorter name or pick “All types”."}</p>}
      {list.length > show && <button onClick={() => setShow(show + Math.min(200, Math.max(40, show)))} className="mt-4 min-h-14 w-full rounded-2xl bg-panel text-lg font-bold hover:bg-line">Show more ({full(list.length - show)} left)</button>}
    </section>
  );
}
