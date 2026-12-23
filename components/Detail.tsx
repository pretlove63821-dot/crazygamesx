"use client";
import { motion } from "framer-motion";
import { ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { RATE, RETURN_ALL, boost, date, daysOld, earns, epoch, full, k, returns, usd, type Row } from "@/lib/metrics";
import type { Extra, Game, Live } from "@/lib/types";
import { Count, Cover, RateSlider, Trend, type Pick } from "./ui";

function History({ g, money }: { g: Row; money: (plays: number) => string }) {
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
      {on && <p aria-live="polite" className="pointer-events-none absolute whitespace-nowrap top-0 rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-black" style={{ left: Math.max(0, Math.min(x(on.d) - 120, w - 250)) }}>{date(on.d)}: {full(on.v)} plays, ~{money(on.v)}</p>}
    </div>
  );
}

type Fact = [label: string, value: ReactNode, note?: string];
type Maybe<T> = T | false | null | undefined | 0 | "";

function Facts({ items }: { items: Maybe<Fact>[] }) {
  if (!items.some(Boolean)) return null;
  return <dl className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">{items.map((f) => f && <div key={f[0]} className="rounded-2xl bg-panel p-4"><dt className="text-sm text-soft">{f[0]}</dt><dd><span className="num mt-1 block text-2xl leading-tight">{f[1]}</span>{f[2] && <span className="mt-0.5 block text-sm leading-snug text-soft">{f[2]}</span>}</dd></div>)}</dl>;
}

function Part({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return <section><h3 className="text-3xl">{title}</h3>{note && <p className="mt-1.5 text-soft">{note}</p>}<div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4">{children}</div></section>;
}

const small = (n: number) => (n < 1 ? `$${n.toFixed(2)}` : usd(n));
const nice = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const ago = (days: number) => { const [n, unit] = days < 60 ? [days, "day"] : days < 730 ? [Math.round(days / 30.4), "month"] : [Math.floor(days / 365.25), "year"]; return n < 1 ? "today" : `${n} ${unit}${n === 1 ? "" : "s"} ago`; };

type Props = { row: Row; one: (g: Game) => Row; rows: Row[]; day: number; live?: Live; rate: number; setRate: (n: number) => void; onPick: Pick; onClose: () => void };

export default function Detail({ row, one, rows, day, live, rate, setRate, onPick, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null), [extra, setExtra] = useState<Extra | null>(null);
  // Games from the weekly list open with their last known numbers, then load today's numbers and every day so far.
  const [fresh, setFresh] = useState<Row | null>(null), [loading, setLoading] = useState(!row.hist), g = fresh ?? row;
  useEffect(() => {
    const d = ref.current!; d.showModal(); document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, []);
  useEffect(() => {
    const stop = new AbortController();
    const load = <T,>(url: string): Promise<T | null> => fetch(url, { signal: stop.signal }).then((r) => (r.ok ? r.json() : null));
    load<Extra>(`/api/game/${row.url.split("/").pop()}`).then(setExtra, () => {});
    if (!row.hist) load<Game>(`/api/stats/${row.slug}`).then((n) => { if (n) setFresh(one({ ...n, img: row.img })); setLoading(false); }, () => { if (!stop.signal.aborted) setLoading(false); });
    return () => stop.abort();
  }, [row, one]);

  const p = g.pace, earn = (plays: number, r = rate) => earns(plays, g.genre, r);
  const days = (g.hist?.vals ?? []).flatMap((v, i) => (v == null ? [] : [{ v, d: g.hist!.from + i }])), best = days.length > 6 ? days.reduce((a, b) => (b.v > a.v ? b : a)) : null;
  const place = (list: Row[], by: (r: Row) => number) => { const mine = by(g), rest = list.filter((r) => r.slug !== g.slug && by(r) > 0); return mine > 0 ? { at: rest.filter((r) => by(r) > mine).length + 1, of: rest.length + 1 } : null; };
  const last = (r: Row) => r.day1 ?? 0, today = place(rows, last), type = place(rows.filter((r) => r.genre === g.genre), last), money = place(rows, (r) => (r.pace.how === "old" ? 0 : earns(r.pace.perDay, r.genre, rate)));
  const known = g.dev !== "Unknown developer", busy = (a: Row, b: Row) => b.perDay - a.perDay || b.plays - a.plays, other = (r: Row) => r.slug !== g.slug;
  const same = known ? rows.filter((r) => r.dev === g.dev && other(r)).sort(busy).slice(0, 10) : [], like = rows.filter((r) => r.genre === g.genre && other(r) && !same.includes(r)).sort(busy).slice(0, 10);
  const ranks: Maybe<Fact>[] = [
    today && ["Most played today", `#${today.at}`, `of ${today.of}${g.move ? `, ${g.move > 0 ? "up" : "down"} ${Math.abs(g.move)}` : ""}`], type && [g.genre, `#${type.at}`, `of ${type.of}`], money && ["Highest earning", `#${money.at}`, `of ${money.of}`],
    g.top && ["CrazyGames’ top games", `#${g.top}`, "on their homepage"], g.back && ["“Can’t stop playing”", `#${g.back}`, "on their homepage"],
  ];
  const age = g.released ? day - epoch(g.released) : 0, times = boost(g.genre), back = returns(g.genre), about = extra?.about || g.about;
  const how = {
    week: `Based on ${k(p.perDay)} plays a day, the average of the last 7 days.`,
    old: `The tracker last counted this game on ${date(p.day ?? day)}, so this uses its last known week: ${k(p.perDay)} plays a day.`,
    life: `There are no daily counts for this game yet, so this uses its average since release: ${k(p.perDay)} plays a day.`,
    none: "",
  }[p.how];
  const more = (title: string, list: Row[]) => list.length > 0 && (
    <Part title={title}><ul className="scroll-x -mx-5 flex gap-3 px-5 sm:-mx-8 sm:px-8">{list.map((r) => { const m = earns(r.pace.perDay, r.genre, rate) * 30; return (
      <li key={r.slug} className="w-40 shrink-0"><button onClick={() => onPick(r)} className="group block w-full text-left"><span className="block overflow-hidden rounded-2xl"><Cover g={r} w={320} className="aspect-video w-full transition-transform duration-500 group-hover:scale-110" /></span><span className="mt-2 block truncate font-bold">{r.name}</span><span className="block text-sm text-soft">{m ? `~${small(m)} a month` : "No play count yet"}</span></button></li>
    ); })}</ul></Part>
  );

  return (
    <dialog ref={ref} aria-label={g.name} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current!.close()} className="m-0 ml-auto h-dvh max-h-none w-full max-w-2xl bg-transparent p-0 text-ink backdrop:bg-black/80 backdrop:backdrop-blur-sm">
      <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 28 }} className="min-h-full bg-night pb-12">
        <button onClick={() => ref.current!.close()} aria-label="Close" className="fixed right-4 top-4 z-10 grid size-12 place-items-center rounded-full bg-black ring-1 ring-line hover:bg-lemon hover:text-black"><X aria-hidden /></button>
        <div className="relative">
          {/* The small cover is already loaded, so it fills in while the big one arrives. */}
          <Cover g={g} w={360} className="absolute inset-0 h-full w-full" />
          <Cover g={g} w={1100} eager className="relative aspect-video w-full !bg-transparent text-6xl sm:aspect-[2/1]" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#000_1%,transparent_38%)]" />
        </div>
        <div className="relative -mt-5 px-5 sm:-mt-9 sm:px-8"><h2 className="pearl !text-[2.6rem] sm:!text-6xl">{g.name}</h2><p className="text-ink/80">{g.genre} game{known && ` by ${g.dev}`}</p></div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-12 px-5 pt-5 sm:px-8">
          <section className="rounded-3xl bg-cash p-3 text-black sm:p-5">
            <h3 className="px-2 pt-2 text-3xl sm:px-1 sm:pt-0">What it might earn</h3>
            {p.perDay > 0 ? <>
              <dl className="mt-4 grid gap-2 sm:grid-cols-3">{([["A day", 1], ["A month", 30], ["A year", 365]] as const).map(([t, n]) => (
                <div key={t} className="flex items-center justify-between gap-3 rounded-2xl bg-black px-4 py-3 text-white sm:block sm:p-4"><dt className="font-semibold">{t}</dt><dd className="text-right sm:text-left"><span className="num money block text-5xl sm:mt-1 sm:text-[2.6rem]"><Count to={earn(p.perDay) * n} show={small} /></span><span className="block text-sm text-soft">{small(earn(p.perDay, RATE.low) * n)} to {small(earn(p.perDay, RATE.high) * n)}</span></dd></div>
              ))}
                {g.plays > 0 && <div className="flex items-center justify-between gap-3 rounded-2xl bg-black px-4 py-3 text-white sm:col-span-3 sm:p-4"><dt className="font-semibold">All time<span className="block text-sm font-normal text-soft">{k(g.plays)} plays{g.released && ` since ${g.released.slice(0, 4)}`}</span></dt><dd className="text-right"><span className="num money block text-5xl sm:text-6xl"><Count to={earn(g.plays)} show={small} /></span><span className="block text-sm text-soft">{small(earn(g.plays, RATE.low))} to {small(earn(g.plays, RATE.high))}</span></dd></div>}
              </dl>
              <div className="grid gap-3 px-2 pb-2 pt-4 sm:px-1 sm:pb-0">
                <RateSlider rate={rate} setRate={setRate} />
                <p className="font-medium">{how} {times !== 1 && `${g.genre} games show ${times > 1 ? "more" : "fewer"} ads than most, so we count ${+times.toFixed(1)} times the rate above. `}These are estimates, not real figures, a year means the game keeps this pace, and all time counts every play so far at the same rate. CrazyGames keeps earnings private.{extra?.shop ? " This game also sells things inside, which is not counted here, so it may earn more." : extra ? "" : " Anything sold inside the game is not counted."}</p>
              </div>
            </> : <p className="px-2 pb-2 pt-3 font-medium sm:px-1">CrazyGames does not show how often this game was played yet, so there is nothing to estimate from.</p>}
          </section>

          <Part title="Plays">
            <Facts items={[
              g.day1 != null && ["Last day", full(g.day1), g.seen < day ? date(g.seen) : undefined], g.week != null && ["Last 7 days", k(g.week)], g.month != null && ["Last 30 days", k(g.month)], g.plays > 0 && ["All time", k(g.plays)],
              p.perDay > 0 && ["Average day", k(p.perDay), { week: "last 7 days", old: "last known week", life: "since release", none: "" }[p.how]], g.growth != null && ["Week change", <Trend key="t" v={g.growth} />, "against the week before"],
              best && ["Best day", k(best.v), date(best.d)], live && ["Playing right now", full(live.now), "on every site"],
            ]} />
            {days.length > 1 ? <div><p className="mb-3 font-semibold">Plays per day</p><History g={g} money={(n) => small(earn(n))} /></div> : <p className="text-soft">{loading ? "Loading the day by day graph…" : g.line ? "The day by day graph could not be loaded. Close the game and open it again." : "There are no daily numbers for this game yet, so there is no day by day graph."}</p>}
          </Part>

          {ranks.some(Boolean) && <Part title="Where it ranks" note={`Among the ${full(rows.length)} games we follow.`}><Facts items={ranks} /></Part>}

          <Part title="Players">
            <Facts items={[
              g.rating > 0 && ["Like it", `${g.rating}%`, `of ${k(g.votes)} votes`], ["Come back next day", `${back ?? RETURN_ALL}%`, back ? "typical for this type, the game’s own number is private" : "the site average, the game’s own number is private"],
              live && ["Most at once", full(live.peak), "in the last 24 hours"], extra?.multi && ["Play together", "Yes", extra.lobby ? `up to ${extra.lobby} in a group` : undefined],
            ]} />
          </Part>

          <Part title="About the game">
            {about && <p className="text-lg text-ink/85">{/[.!?…]$/.test(about) ? about : about.replace(/\s\S*$/, "…")}</p>}
            <div className="flex flex-wrap gap-2.5">
              <a href={g.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-13 items-center gap-2 rounded-full bg-lemon px-6 font-bold text-black">Play on CrazyGames<ExternalLink size={18} aria-hidden /></a>
              {extra?.stores.map((s) => <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-13 items-center gap-2 rounded-full bg-panel px-6 font-bold hover:bg-line">{s.name}<ExternalLink size={18} aria-hidden /></a>)}
            </div>
            <Facts items={[
              g.released && (g.released.length === 4 ? ["Released", g.released, daysOld(g.released, day)] : ["Released", nice(g.released), `${age < 60 ? "" : `${ago(age)}, `}${daysOld(g.released, day)}`]), extra?.updated && ["Last updated", nice(extra.updated), ago(day - epoch(extra.updated))],
              extra && ["Works on phones", extra.ios || extra.android ? "Yes" : "No", extra.ios && extra.android ? "iPhone and Android" : extra.ios ? "iPhone only" : extra.android ? "Android only" : "computer only"],
              extra && ["Sells things inside", extra.shop ? "Yes" : "No"], extra && ["Leaderboard", extra.board ? "Yes" : "No"], extra?.tech && ["Made with", extra.tech],
            ]} />
            {extra && extra.controls.length > 0 && <div className="rounded-2xl bg-panel p-5"><p className="font-bold">How to play</p><ul className="mt-2 grid list-disc gap-1 pl-5 text-ink/85 marker:text-lemon">{extra.controls.map((c) => <li key={c}>{c}</li>)}</ul></div>}
            {extra && extra.tags.length > 0 && <ul aria-label="Tags" className="flex flex-wrap gap-2">{extra.tags.map((t) => <li key={t} className="rounded-full bg-panel px-4 py-1.5 text-sm font-semibold">{t}</li>)}</ul>}
          </Part>

          {more(`More from ${g.dev}`, same)}
          {more("More games like this", like)}
        </div>
      </motion.div>
    </dialog>
  );
}
