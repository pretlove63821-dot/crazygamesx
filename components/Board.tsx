"use client";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { earns, k, usd, type Row } from "@/lib/metrics";
import { Cover, Spark, Trend, type Pick } from "./ui";

const TABS = [
  ["day1", "Last day", "Plays in the last day"], ["week", "7 days", "Plays in the last 7 days"], ["month", "30 days", "Plays in the last 30 days"],
  ["plays", "All time", "Plays since release"], ["growth", "Growing fastest", "Last 7 days against the 7 before, for games with 2,000+ plays a day"],
  ["earn", "Best earning", "Estimated developer earnings per day"], ["rating", "Best rated", "Share of likes, for games with 10,000+ votes"],
] as const;
type Key = (typeof TABS)[number][0];

export default function Board({ rows, rate, onPick }: { rows: Row[]; rate: number; onPick: Pick }) {
  const [key, setKey] = useState<Key>("day1"), [q, setQ] = useState(""), [genre, setGenre] = useState(""), [show, setShow] = useState(25);
  const genres = useMemo(() => [...new Set(rows.map((r) => r.genre))].sort(), [rows]);
  const list = useMemo(() => {
    const value = (r: Row) => (key === "earn" ? earns(r.perDay, r.genre, rate) : key === "growth" ? (r.perDay < 2000 ? null : r.growth) : key === "rating" ? (r.votes < 1e4 ? null : r.rating + r.votes / 1e10) : r[key]);
    return rows.flatMap((r) => { const v = value(r); return v == null || !(key === "growth" || v > 0) ? [] : [{ r, v }]; })
      .sort((a, b) => b.v - a.v).map((x, i) => ({ ...x, place: i + 1 }))
      .filter(({ r }) => (!genre || r.genre === genre) && (r.name + " " + r.dev).toLowerCase().includes(q.trim().toLowerCase()));
  }, [rows, key, q, genre, rate]);
  const tab = TABS.find((t) => t[0] === key)!, head = key === "day1" || key === "rating" ? "Last day" : key === "growth" ? "Week change" : key === "earn" ? "Est. a month" : tab[1];
  const main = (r: Row) => (key === "growth" ? <Trend v={r.growth} /> : key === "earn" ? `~${usd(earns(r.perDay, r.genre, rate) * 30)}` : k(key === "rating" ? r.day1 : r[key]));
  const field = "min-h-11 rounded-full border-2 border-line bg-deep px-4 text-base";

  return (
    <section id="board" className="wrap py-20">
      <h2>The full ranking</h2>
      <div role="group" aria-label="Rank by" className="mt-6 flex flex-wrap gap-2">
        {TABS.map(([id, label]) => (
          <button key={id} aria-pressed={key === id} onClick={() => { setKey(id); setShow(25); }} className={`min-h-11 rounded-full px-4 font-semibold ${key === id ? "bg-lemon text-deep" : "bg-panel hover:bg-line"}`}>{label}</button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className={`${field} flex flex-1 items-center gap-2 sm:max-w-xs`}><Search size={18} className="text-soft" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a game or developer" aria-label="Find a game or developer" className="w-full min-w-0 bg-transparent outline-none placeholder:text-soft" /></label>
        <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Type of game" className={field}><option value="">All types</option>{genres.map((g) => <option key={g}>{g}</option>)}</select>
        <p className="text-soft">{tab[2]}</p>
      </div>
      <table className="mt-6 w-full border-separate border-spacing-y-1 text-left">
        <thead className="text-sm text-soft"><tr>
          <th className="w-10 pl-2 font-medium sm:w-16 sm:pl-4">#</th><th className="font-medium">Game</th>
          <th className="px-2 text-right font-medium">{head}</th>
          <th className="hidden px-3 text-right font-medium sm:table-cell">Week change</th>
          <th className="hidden px-3 font-medium lg:table-cell">30 days</th>
          <th className="hidden px-3 text-right font-medium md:table-cell">{key === "plays" ? "Last day" : "All time"}</th>
          <th className={`px-3 text-right font-medium ${key === "rating" ? "" : "hidden lg:table-cell"}`}>Likes</th>
          <th className="hidden pr-4 text-right font-medium sm:table-cell">Est. per day</th>
        </tr></thead>
        <tbody>
          {list.slice(0, show).map(({ r, place }) => (
            <tr key={r.slug} onClick={() => onPick(r)} className="cursor-pointer [&>td]:bg-panel hover:[&>td]:bg-line">
              <td className="rounded-l-xl pl-2 sm:pl-4"><span className="font-display text-xl text-lemon">{place}</span>
                {key === "day1" && !!r.move && <span className={`flex items-center text-xs font-semibold ${r.move > 0 ? "text-mint" : "text-coral"}`} title={`${r.move > 0 ? "Up" : "Down"} ${Math.abs(r.move)} since yesterday`}>{r.move > 0 ? <ArrowUp size={12} aria-label="Up" /> : <ArrowDown size={12} aria-label="Down" />}{Math.abs(r.move)}</span>}
              </td>
              <td className="w-full max-w-0 py-2 pr-2 sm:w-[34%]"><div className="flex items-center gap-3">
                <Cover g={r} w={160} className="hidden aspect-video w-20 shrink-0 rounded-lg min-[420px]:block" />
                <span className="min-w-0"><button onClick={(e) => { e.stopPropagation(); onPick(r); }} className="block max-w-full truncate font-bold hover:text-lemon">{r.name}</button><span className="block truncate text-sm text-soft">{r.dev}</span></span>
              </div></td>
              <td className="whitespace-nowrap px-2 text-right font-bold max-sm:pr-3">{main(r)}</td>
              <td className="hidden px-3 text-right sm:table-cell"><Trend v={r.growth} /></td>
              <td className="hidden px-3 lg:table-cell"><Spark g={r} /></td>
              <td className="hidden px-3 text-right md:table-cell">{k(key === "plays" ? r.day1 : r.plays)}</td>
              <td className={`px-3 text-right ${key === "rating" ? "" : "hidden lg:table-cell"}`}>{r.rating ? `${r.rating}%` : "–"}</td>
              <td className="hidden rounded-r-xl pr-4 text-right sm:table-cell">{r.perDay ? `~${usd(earns(r.perDay, r.genre, rate))}` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && <p className="rounded-xl bg-panel p-6">No game matches. Try a shorter name or pick “All types”.</p>}
      {list.length > show && <button onClick={() => setShow(show + 50)} className="mt-4 min-h-12 w-full rounded-xl border-2 border-line font-bold hover:border-lemon">Show 50 more of {list.length}</button>}
    </section>
  );
}
