"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { Handshake, Megaphone, Play, Wallet } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { RATE, adsPerPlay, earns, full, k, pct, usd, type Row } from "@/lib/metrics";
import type { Live } from "@/lib/types";
import { Bars, Count, Cover, Tilt, Title, type Pick } from "./ui";

const byDay = (a: Row, b: Row) => (b.day1 ?? 0) - (a.day1 ?? 0);

/** One big poster and four small ones. */
function Posters({ items, big, small, flip, onPick }: { items: Row[]; big: (g: Row) => string; small: (g: Row) => string; flip?: boolean; onPick: Pick }) {
  return (
    <ol className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-2">
      {items.map((g, i) => (
        <motion.li key={g.slug} initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: i * 0.06, type: "spring", stiffness: 140, damping: 18 }}
          className={i ? "" : `col-span-2 lg:row-span-2 ${flip ? "lg:col-start-3 lg:row-start-1" : ""}`}>
          <Tilt max={i ? 9 : 5} className="h-full">
            <button onClick={() => onPick(g)} className={`group relative block h-full w-full overflow-hidden rounded-3xl text-left ${i ? "aspect-[4/5] sm:aspect-[4/3]" : "aspect-[4/3]"}`}>
              <Cover g={g} w={i ? 520 : 1100} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute inset-0 bg-[linear-gradient(0deg,#0c0724_4%,rgb(12_7_36/.78)_34%,transparent_72%)]" />
              <span className={`absolute inset-x-0 bottom-0 ${i ? "p-3.5 sm:p-4" : "p-5 sm:p-8"}`}>
                <span className={`num gold block ${i ? "text-3xl sm:text-4xl" : "text-6xl sm:text-8xl"}`}>{big(g)}</span>
                <span className={`line-clamp-2 font-bold leading-tight ${i ? "sm:text-lg" : "text-2xl sm:text-3xl"}`}>{g.name}</span>
                <span className="mt-0.5 block text-sm text-ink/75">{small(g)}</span>
              </span>
            </button>
          </Tilt>
        </motion.li>
      ))}
    </ol>
  );
}

export function Rising({ rows, day, onPick }: { rows: Row[]; day: number; onPick: Pick }) {
  const age = (g: Row) => (g.released ? day - Math.floor(Date.parse(g.released) / 864e5) : 1e5);
  const up = rows.filter((g) => g.perDay > 5000 && (g.growth ?? 0) > 0).sort((a, b) => b.growth! - a.growth!).slice(0, 5);
  const fresh = rows.filter((g) => age(g) <= 90 && g.day1).sort(byDay).slice(0, 5);
  return (
    <section id="rising" className="wrap grid gap-16 py-16 lg:gap-24 lg:py-24">
      <div><Title note="Biggest jump against the week before, among games with 5,000 or more plays a day.">Heating up this week</Title><Posters items={up} onPick={onPick} big={(g) => pct(g.growth)} small={(g) => `${k(g.perDay)} plays a day`} /></div>
      <div><Title note="Released in the last 90 days, ranked by plays in the last day.">Biggest new games</Title><Posters flip items={fresh} onPick={onPick} big={(g) => k(g.day1)} small={(g) => (age(g) < 2 ? "Just released" : `Released ${age(g)} days ago`)} /></div>
    </section>
  );
}

const RETURN: [string, number][] = [["Action", 8.1], ["Word", 7.6], ["Strategy", 7.5], ["Adventure", 7.4], ["Simulation", 7.4], ["Clicker", 6.6], ["Shooting", 6.5], ["Puzzle", 6.2], ["Hypercasual", 6], ["Driving", 5.7], [".io", 5.7]];

/** A card that shrinks back a little as the next one slides over it. */
function Card({ children, color, last }: { children: ReactNode; color: string; last?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, last ? 1 : 0.92]);
  return <motion.article ref={ref} style={{ scale }} className={`origin-top overflow-hidden rounded-[2rem] p-5 sm:p-8 lg:rounded-[2.5rem] lg:p-10 ${color}`}>{children}</motion.article>;
}

export function ComeBack({ rows, day, onPick }: { rows: Row[]; day: number; onPick: Pick }) {
  const [live, setLive] = useState<Live[] | null>(null);
  useEffect(() => { fetch("/api/live").then((r) => r.json()).then((d) => setLive(d.rows), () => setLive([])); }, []);
  const back = rows.filter((g) => g.back).sort((a, b) => a.back! - b.back!).slice(0, 12);
  const years = (g: Row) => Math.floor((day * 864e5 - Date.parse(g.released!)) / 31557600000);
  const old = rows.filter((g) => g.released && years(g) >= 3 && g.day1).sort(byDay).slice(0, 7);
  const online = useMemo(() => {
    const id = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, ""), map = new Map(rows.map((g) => [id(g.name), g]));
    return (live ?? []).flatMap((l) => { const g = map.get(id(l.name)); return g && l.now ? [{ key: g.slug, label: g.name, value: l.now, show: full(l.now), g }] : []; }).slice(0, 7);
  }, [live, rows]);
  const head = "text-3xl sm:text-4xl", text = "mt-3 text-ink/80";
  return (
    <section id="comeback" className="wrap py-16 lg:py-24">
      <Title note="CrazyGames keeps each game’s return rate private, so these are the best public clues.">Games people come back to</Title>
      <div className="stack mt-10 grid gap-5 lg:gap-8">
        <Card color="bg-[linear-gradient(150deg,#4a1fb8,#1c1050_70%)]">
          <div className="grid gap-6 lg:grid-cols-[17rem_1fr] lg:gap-10">
            <div><h3 className={head}>CrazyGames’ own “Can’t stop playing” list</h3><p className={text}>In the same order as their homepage, with plays in the last day.</p></div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 lg:gap-x-4">{back.map((g, i) => (
              <li key={g.slug} className={i > 7 ? "max-sm:hidden" : ""}><button onClick={() => onPick(g)} className="group block w-full text-left"><span className="block overflow-hidden rounded-2xl"><Cover g={g} w={400} className="aspect-video w-full transition-transform duration-500 group-hover:scale-110" /></span><span className="mt-2 block truncate font-bold">{g.name}</span><span className="block text-sm text-ink/75">{k(g.day1)} plays</span></button></li>
            ))}</ul>
          </div>
        </Card>
        <Card color="bg-[linear-gradient(150deg,#0d5a8f,#0f1a4d_70%)]">
          <div className="grid gap-12 lg:grid-cols-2">
            <div><h3 className={head}>Years old and still busy</h3><p className={`${text} mb-5`}>Out for 3 years or more, by plays in the last day.</p>
              <Bars tone="bg-[linear-gradient(90deg,#0e4d86,#1687c9)]" onPick={onPick} rows={old.map((g) => ({ key: g.slug, label: g.name, value: g.day1!, show: k(g.day1), note: `${years(g)} years old`, g }))} /></div>
            <div><h3 className={`${head} flex items-center gap-3`}>Online right now<span aria-hidden className="relative size-3.5 rounded-full bg-mint before:absolute before:inset-0 before:animate-ping before:rounded-full before:bg-mint motion-reduce:before:hidden" /></h3><p className={`${text} mb-5`}>Players this minute on every site, not only CrazyGames.</p>
              {live === null ? <p>Counting players…</p> : online.length ? <Bars tone="bg-[linear-gradient(90deg,#0d6b57,#14a37c)]" onPick={onPick} rows={online} /> : <p>Live counts are not available right now. Reload to try again.</p>}</div>
          </div>
        </Card>
        <Card last color="bg-[linear-gradient(150deg,#a32a55,#3b1145_70%)]">
          <div className="grid gap-8 lg:grid-cols-[17rem_1fr] lg:gap-10">
            <div><h3 className={head}>Action games bring the most players back the next day</h3><p className={text}>Share of new players who return one day later, from CrazyGames’ guides for developers.</p>
              <p className="num mt-7 text-6xl">6.7%</p><p className="mt-1 text-ink/80">is the site average. Strong games reach 10 to 15%.</p></div>
            <Bars tone="fill-hot" rows={RETURN.map(([label, value]) => ({ key: label, label, value, show: `${value}%` }))} />
          </div>
        </Card>
      </div>
    </section>
  );
}

export function Earnings({ rows, rate, setRate, onPick }: { rows: Row[]; rate: number; setRate: (n: number) => void; onPick: Pick }) {
  const list = useMemo(() => rows.filter((g) => g.perDay > 0).sort((a, b) => b.perDay - a.perDay), [rows]);
  const [slug, setSlug] = useState(list[0].slug), g = list.find((x) => x.slug === slug) ?? list[0];
  const best = list.map((x) => ({ x, v: earns(x.perDay, x.genre, rate) * 30 })).sort((a, b) => b.v - a.v).slice(0, 10);
  const ads = adsPerPlay(g.genre), dev = earns(g.perDay, g.genre, rate);
  const steps = [
    { Icon: Play, t: "Plays a day", v: <Count to={g.perDay} show={k} />, n: "average of the last 7 days" },
    { Icon: Megaphone, t: "Ads shown", v: <Count to={g.perDay * ads} show={k} />, n: `about ${ads} per play for this type` },
    { Icon: Handshake, t: "CrazyGames takes a share", v: "Private", n: "developers report keeping 40 to 60%" },
  ];
  return (
    <section id="earnings" className="bg-deep py-16 lg:py-24"><div className="wrap">
      <Title note="These are estimates. CrazyGames keeps real earnings private, and the few developers who shared theirs reported about $0.50 to $5 for every 1,000 plays.">What each game might earn</Title>
      <div className="mt-10 grid gap-3">
        <p className="font-semibold">Pick a game</p>
        <div className="scroll-x -mx-4 flex gap-3 px-4 py-1.5 sm:mx-0 sm:px-1.5">
          {list.slice(0, 12).map((x) => <button key={x.slug} aria-label={x.name} aria-pressed={x.slug === g.slug} onClick={() => setSlug(x.slug)} className="w-32 shrink-0 overflow-hidden rounded-2xl opacity-60 outline-offset-2 hover:opacity-100 aria-pressed:opacity-100 aria-pressed:outline-4 aria-pressed:outline-lemon sm:w-40"><Cover g={x} w={320} className="aspect-video w-full" /></button>)}
        </div>
        <select aria-label="Or pick from more games" value={g.slug} onChange={(e) => setSlug(e.target.value)} className="min-h-12 w-full min-w-0 rounded-full bg-panel px-5 text-base sm:w-80">{list.slice(0, 150).map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select>
      </div>
      <label className="mt-8 grid font-semibold"><span className="text-lg">Developer earns <span className="num text-2xl text-lemon">${rate.toFixed(2)}</span> per 1,000 plays</span>
        <input type="range" min={RATE.low} max={RATE.high} step={0.1} value={rate} onChange={(e) => setRate(+e.target.value)} style={{ ["--p" as string]: `${((rate - RATE.low) / (RATE.high - RATE.low)) * 100}%` }} className="w-full" /></label>
      <ol className="mt-6 flex flex-col lg:flex-row lg:items-stretch">
        {steps.map(({ Icon, t, v, n }) => (
          <li key={t} className="flex flex-1 flex-col lg:flex-row lg:items-center">
            <div className="flex h-full w-full flex-1 items-center gap-4 rounded-3xl bg-panel p-4 lg:flex-col lg:items-start lg:p-6"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-violet"><Icon aria-hidden /></span><span><span className="block font-semibold text-soft">{t}</span><span className="num my-1 block text-3xl lg:text-4xl">{v}</span><span className="block text-sm text-soft">{n}</span></span></div>
            <span aria-hidden className="flow down ml-9 h-7 w-3 shrink-0 lg:hidden" /><span aria-hidden className="flow hidden h-3 w-11 shrink-0 lg:block" />
          </li>
        ))}
        <li className="relative overflow-hidden rounded-3xl p-5 lg:flex-[1.5] lg:p-6">
          <Cover key={g.slug} g={g} w={640} className="absolute inset-0 h-full w-full" /><span className="absolute inset-0 bg-[linear-gradient(100deg,rgb(7_3_24/.93)_35%,rgb(7_3_24/.55))]" />
          <div className="relative"><span className="flex items-center gap-2 font-semibold"><Wallet size={20} className="text-lemon" aria-hidden />{g.name}’s developer gets about</span><span className="num gold mt-1 block text-6xl lg:text-7xl"><Count to={dev * 30} show={usd} /></span><span className="block text-ink/85">a month. That is {usd(dev)} a day, or {usd(dev * 365)} a year.</span></div>
        </li>
      </ol>
      <h3 className="mb-6 mt-20 text-3xl sm:text-4xl">Highest estimated earners, per month</h3>
      <Bars onPick={onPick} className="lg:grid-flow-col lg:!grid-cols-2 lg:grid-rows-5 lg:gap-x-6" rows={best.map(({ x, v }) => ({ key: x.slug, label: x.name, value: v, show: `~${usd(v)}`, note: `${k(x.perDay)} plays a day`, g: x }))} />
    </div></section>
  );
}

type Tile = { t: string; x: number; y: number; w: number; h: number };
/** Splits a box into tiles whose areas match the numbers. `ratio` is the box's width over its height; a lower one favours wide tiles. */
function tiles(items: [string, number][], ratio: number, x = 0, y = 0, w = 100, h = 100): Tile[] {
  if (items.length < 2) return items.map(([t]) => ({ t, x, y, w, h }));
  const sum = items.reduce((s, i) => s + i[1], 0);
  let n = 1, part = items[0][1];
  while (n < items.length - 1 && part + items[n][1] / 2 < sum / 2) part += items[n++][1];
  const f = part / sum, a = items.slice(0, n), b = items.slice(n);
  return w * ratio >= h
    ? [...tiles(a, ratio, x, y, w * f, h), ...tiles(b, ratio, x + w * f, y, w * (1 - f), h)]
    : [...tiles(a, ratio, x, y, w, h * f), ...tiles(b, ratio, x, y + h * f, w, h * (1 - f))];
}

export function Types({ rows, rate }: { rows: Row[]; rate: number }) {
  const group = (by: (g: Row) => string) => {
    const m = new Map<string, { plays: number; n: number; money: number; top: Row }>();
    rows.forEach((g) => { const x = m.get(by(g)) ?? { plays: 0, n: 0, money: 0, top: g }; x.plays += g.day1 ?? 0; x.n++; x.money += earns(g.perDay, g.genre, rate); if (byDay(g, x.top) < 0) x.top = g; m.set(by(g), x); });
    return [...m].sort((a, b) => b[1].plays - a[1].plays);
  };
  const types = group((g) => g.genre), all = types.reduce((s, [, x]) => s + x.plays, 0), map = new Map(types), main = types.filter(([, x]) => x.plays / all > 0.02);
  const devs = group((g) => g.dev).filter(([d]) => d !== "Unknown developer").slice(0, 10);
  const box = (count: number, ratio: number, className: string) => (
    <ul className={`relative ${className}`}>{tiles(main.slice(0, count).map(([t, x]) => [t, x.plays]), ratio).map(({ t, x, y, w, h }) => {
      const d = map.get(t)!, size = Math.sqrt(w * h);
      return (
        <li key={t} className="absolute p-1" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}>
          <div className="relative flex h-full flex-col justify-end overflow-hidden rounded-2xl p-3 sm:p-4"><Cover g={d.top} w={640} className="absolute inset-0 h-full w-full" /><span className="absolute inset-0 bg-[linear-gradient(0deg,rgb(12_7_36/.95)_6%,rgb(12_7_36/.6)_45%,rgb(12_7_36/.12))]" />
            <span className={`num relative ${size > 42 ? "text-4xl sm:text-7xl" : size > 30 ? "text-2xl sm:text-5xl" : "text-xl sm:text-3xl"}`}>{Math.round((d.plays / all) * 100)}%</span><span className="relative text-sm font-bold leading-tight sm:text-base">{t}</span><span className="relative hidden text-sm text-ink/75 sm:block">{k(d.plays)} plays</span></div>
        </li>
      );
    })}</ul>
  );
  return (
    <section id="types" className="wrap py-16 lg:py-24">
      <Title note="Each picture is a type of game. The bigger it is, the more plays it had in the last day. Types under 2% are left out.">What everyone plays</Title>
      {box(9, 0.4, "-mx-1 mt-8 aspect-[0.72] sm:hidden")}
      {box(11, 1.9, "-mx-1 mt-8 hidden aspect-[1.9] sm:block")}
      <h3 className="mb-6 mt-20 text-3xl sm:text-4xl">Biggest developers, by plays in the last day</h3>
      <Bars className="lg:grid-flow-col lg:!grid-cols-2 lg:grid-rows-5 lg:gap-x-6" rows={devs.map(([t, x]) => ({ key: t, label: t, value: x.plays, show: k(x.plays), note: `about ${usd(x.money)} a day`, g: { ...x.top, name: t } }))} />
    </section>
  );
}
