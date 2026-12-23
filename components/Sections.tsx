"use client";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { RATE, adsPerPlay, earns, full, k, usd, type Row } from "@/lib/metrics";
import type { Live } from "@/lib/types";
import { Bars, Cover, Trend, type Pick } from "./ui";

function List({ items, onPick, right }: { items: Row[]; onPick: Pick; right: (g: Row) => React.ReactNode }) {
  return (
    <ul className="grid gap-1">
      {items.map((g) => (
        <li key={g.slug}><button onClick={() => onPick(g)} className="group flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-line">
          <Cover g={g} w={160} className="aspect-video w-20 shrink-0 rounded-lg" />
          <span className="min-w-0 flex-1"><span className="block truncate font-bold group-hover:text-lemon">{g.name}</span><span className="block truncate text-sm text-soft">{k(g.day1)} plays in the last day</span></span>
          <span className="shrink-0 text-right">{right(g)}</span>
        </button></li>
      ))}
    </ul>
  );
}
const byDay = (a: Row, b: Row) => (b.day1 ?? 0) - (a.day1 ?? 0);

export function Rising({ rows, day, onPick }: { rows: Row[]; day: number; onPick: Pick }) {
  const age = (g: Row) => (g.released ? day - Math.floor(Date.parse(g.released) / 864e5) : 1e5);
  const up = rows.filter((g) => g.perDay > 5000 && (g.growth ?? 0) > 0).sort((a, b) => b.growth! - a.growth!).slice(0, 6);
  const fresh = rows.filter((g) => age(g) <= 90 && g.day1).sort(byDay).slice(0, 6);
  return (
    <section id="rising" className="bg-deep py-20"><div className="wrap grid gap-12 lg:grid-cols-2">
      <div><h2>Heating up this week</h2><p className="mb-5 mt-3 text-soft">Biggest jump against the week before, among games with 5,000+ plays a day.</p><List items={up} onPick={onPick} right={(g) => <Trend v={g.growth} />} /></div>
      <div><h2>Biggest new games</h2><p className="mb-5 mt-3 text-soft">Released in the last 90 days, ranked by plays in the last day.</p><List items={fresh} onPick={onPick} right={(g) => <span className="text-sm text-soft">{age(g) < 2 ? "Just out" : `${age(g)} days old`}</span>} /></div>
    </div></section>
  );
}

const RETURN: [string, number][] = [["Action", 8.1], ["Word", 7.6], ["Strategy", 7.5], ["Adventure", 7.4], ["Simulation", 7.4], ["Clicker", 6.6], ["Shooting", 6.5], ["Puzzle", 6.2], ["Hypercasual", 6], ["Driving", 5.7], [".io", 5.7]];

export function ComeBack({ rows, day, onPick }: { rows: Row[]; day: number; onPick: Pick }) {
  const [live, setLive] = useState<Live[] | null>(null);
  useEffect(() => { fetch("/api/live").then((r) => r.json()).then((d) => setLive(d.rows), () => setLive([])); }, []);
  const back = rows.filter((g) => g.back).sort((a, b) => a.back! - b.back!).slice(0, 12);
  const years = (g: Row) => Math.floor((day * 864e5 - Date.parse(g.released!)) / 31557600000);
  const old = rows.filter((g) => g.released && years(g) >= 3 && g.day1).sort(byDay).slice(0, 8);
  const online = useMemo(() => {
    const id = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, ""), map = new Map(rows.map((g) => [id(g.name), g]));
    return (live ?? []).flatMap((l) => { const g = map.get(id(l.name)); return g && l.now ? [{ key: g.slug, label: g.name, value: l.now, show: full(l.now), note: `peak ${k(l.peak)}`, g }] : []; }).slice(0, 6);
  }, [live, rows]);
  const card = "rounded-3xl border-2 border-line p-5 sm:p-8 lg:sticky lg:min-h-[34rem]";
  return (
    <section id="comeback" className="wrap py-20">
      <h2>Games people come back to</h2>
      <p className="mt-3 max-w-2xl text-soft">CrazyGames keeps each game’s return rate private, so these are the best public clues.</p>
      <div className="mt-8 grid gap-6">
        <article className={`${card} bg-panel lg:top-20`}>
          <h3 className="text-2xl">CrazyGames’ own “Can’t stop playing” list</h3><p className="mt-2 text-soft">In CrazyGames’ homepage order.</p>
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{back.map((g) => (
            <li key={g.slug}><button onClick={() => onPick(g)} className="group block w-full text-left"><Cover g={g} w={400} className="aspect-video w-full rounded-xl lg:aspect-[2/1]" /><span className="mt-2 block truncate font-bold group-hover:text-lemon">{g.name}</span><span className="block text-sm text-soft">{k(g.day1)} plays in the last day</span></button></li>
          ))}</ul>
        </article>
        <article className={`${card} grid content-start gap-10 bg-[#2a2180] lg:top-24 lg:grid-cols-2`}>
          <div><h3 className="text-2xl">Years old and still busy</h3><p className="mb-5 mt-2 text-soft">Out for 3 years or more, ranked by plays in the last day.</p>
            <Bars onPick={onPick} rows={old.map((g) => ({ key: g.slug, label: g.name, value: g.day1!, show: k(g.day1), note: `${years(g)} years old`, g }))} /></div>
          <div><h3 className="text-2xl">Online right now</h3><p className="mb-5 mt-2 text-soft">Players this minute across every site, not only CrazyGames. Few games share this.</p>
            {live === null ? <p className="text-soft">Counting players…</p> : online.length ? <Bars onPick={onPick} rows={online} /> : <p className="text-soft">Live counts are not available right now. Reload to try again.</p>}</div>
        </article>
        <article className={`${card} bg-[#33289a] lg:top-28`}>
          <h3 className="text-2xl">Action games bring the most players back the next day</h3>
          <p className="mb-5 mt-2 max-w-2xl text-ink/80">Share of new players who return one day later, from CrazyGames’ guides for developers. The site average is 6.7%, and strong games reach 10 to 15%.</p>
          <div className="lg:columns-2 lg:gap-10 [&_li]:break-inside-avoid [&_ul]:block [&_li]:mb-4"><Bars rows={RETURN.map(([label, value]) => ({ key: label, label, value, show: `${value}%` }))} /></div>
        </article>
      </div>
    </section>
  );
}

export function Earnings({ rows, rate, setRate, onPick }: { rows: Row[]; rate: number; setRate: (n: number) => void; onPick: Pick }) {
  const list = useMemo(() => rows.filter((g) => g.perDay > 0).sort((a, b) => b.perDay - a.perDay), [rows]);
  const [slug, setSlug] = useState(list[0].slug), g = list.find((x) => x.slug === slug) ?? list[0];
  const best = [...list].map((x) => ({ x, v: earns(x.perDay, x.genre, rate) * 30 })).sort((a, b) => b.v - a.v).slice(0, 10);
  const ads = adsPerPlay(g.genre), dev = earns(g.perDay, g.genre, rate);
  const steps = [["Plays a day", k(g.perDay), "average of the last 7 days"], ["Ads shown", k(g.perDay * ads), `about ${ads} per play for this type`], ["CrazyGames’ share", "Private", "developers report keeping 40 to 60%"], ["Developer gets", `~${usd(dev)} a day`, `about ${usd(dev * 365)} a year`]];
  return (
    <section id="earnings" className="bg-deep py-20"><div className="wrap">
      <h2>What each game might earn</h2>
      <p className="mt-3 max-w-2xl text-soft">These are estimates. CrazyGames keeps real earnings private, and the few developers who shared theirs reported about $0.50 to $5 for every 1,000 plays. Move the slider to try your own number; it updates the whole page.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <label className="grid gap-2 font-semibold"><span>Developer earns <span className="text-lemon">${rate.toFixed(2)}</span> per 1,000 plays</span><input type="range" min={RATE.low} max={RATE.high} step={0.1} value={rate} onChange={(e) => setRate(+e.target.value)} className="h-11 w-full accent-lemon" /></label>
        <label className="grid gap-2 font-semibold">Game<select value={g.slug} onChange={(e) => setSlug(e.target.value)} className="min-h-11 w-full min-w-0 rounded-full border-2 border-line bg-night px-4 text-base">{list.slice(0, 150).map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label>
      </div>
      <ol className="mt-8 flex flex-col items-stretch gap-2 lg:flex-row lg:items-center">
        {steps.map(([t, v, n], i) => (
          <li key={t} className="flex flex-1 flex-col items-center gap-2 lg:flex-row">
            <div className={`w-full flex-1 rounded-2xl p-5 ${i === 3 ? "bg-lemon text-deep" : "bg-panel"}`}><p className="font-semibold">{t}</p><p className="my-1 text-2xl font-bold">{v}</p><p className={`text-sm ${i === 3 ? "" : "text-soft"}`}>{n}</p></div>
            {i < 3 && <ArrowRight className="shrink-0 rotate-90 text-lemon lg:rotate-0" aria-hidden />}
          </li>
        ))}
      </ol>
      <h3 className="mb-5 mt-12 text-2xl">Highest estimated earners, per month</h3>
      <Bars onPick={onPick} rows={best.map(({ x, v }) => ({ key: x.slug, label: x.name, value: v, show: `~${usd(v)}`, note: `${k(x.perDay)} plays a day`, g: x }))} />
    </div></section>
  );
}

export function Genres({ rows, rate }: { rows: Row[]; rate: number }) {
  const group = (by: (g: Row) => string) => {
    const m = new Map<string, { plays: number; n: number; money: number }>();
    rows.forEach((g) => { const x = m.get(by(g)) ?? { plays: 0, n: 0, money: 0 }; x.plays += g.day1 ?? 0; x.n++; x.money += earns(g.perDay, g.genre, rate); m.set(by(g), x); });
    return [...m].sort((a, b) => b[1].plays - a[1].plays);
  };
  const types = group((g) => g.genre).slice(0, 10), devs = group((g) => g.dev).filter(([d]) => d !== "Unknown developer").slice(0, 10);
  return (
    <section id="types" className="wrap grid gap-12 py-20 lg:grid-cols-2">
      <div><h2>Most played types</h2><p className="mb-6 mt-3 text-soft">Plays in the last day, added up across the games we track.</p><Bars rows={types.map(([t, x]) => ({ key: t, label: t, value: x.plays, show: k(x.plays), note: `${x.n} games` }))} /></div>
      <div><h2>Biggest developers</h2><p className="mb-6 mt-3 text-soft">Plays in the last day, with estimated earnings per day.</p><Bars rows={devs.map(([t, x]) => ({ key: t, label: t, value: x.plays, show: k(x.plays), note: `~${usd(x.money)}` }))} /></div>
    </section>
  );
}
