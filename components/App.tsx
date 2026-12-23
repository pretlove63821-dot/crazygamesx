"use client";
import { MotionConfig } from "framer-motion";
import { Flame, Repeat, Rocket, Shapes, Trophy, Wallet } from "lucide-react";
import { memo, startTransition, useDeferredValue, useEffect, useMemo, useState } from "react";
import { RATE, date, full, k, build, matchLive, unslim, type Row } from "@/lib/metrics";
import type { Dataset, Live, Slim } from "@/lib/types";
import Board from "./Board";
import Detail from "./Detail";
import Hero from "./Hero";
import * as S from "./Sections";

// With thousands of games, a section redraws only when something it shows has changed.
const [Top, Ranking, Rising, ComeBack, Earnings, Growth, Types] = [memo(Hero), memo(Board), memo(S.Rising), memo(S.ComeBack), memo(S.Earnings), memo(S.Growth), memo(S.Types)];

const NAV = [["board", "Ranking", Trophy, "lemon"], ["rising", "Rising", Flame, "fire"], ["comeback", "Come back", Repeat, "rose"], ["earnings", "Earnings", Wallet, "cash"], ["growth", "Growth", Rocket, "sky"], ["types", "Types", Shapes, "ink"]] as const;

/** Which section the reader is in, for the menu. */
function useSection() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setNow(e.target.id); else setNow((n) => (n === e.target.id && e.boundingClientRect.top > 0 ? "" : n)); }), { rootMargin: "-45% 0px -54% 0px" });
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) seen.observe(el); });
    return () => seen.disconnect();
  }, []);
  return now;
}

export default function App({ data }: { data: Dataset }) {
  const { rows: busy, day, one } = useMemo(() => build(data), [data]);
  const ranked = useMemo(() => busy.filter((r) => r.rank).sort((a, b) => a.rank! - b.rank!), [busy]);
  // The busiest games come with the page. All the others follow right after, so the page itself opens fast.
  const [others, setOthers] = useState<Row[] | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => { fetch("/api/games").then((r) => r.json()).then((list: Slim[]) => startTransition(() => setOthers(list.map(unslim))), () => setFailed(true)); }, []);
  const rows = useMemo(() => { const have = new Set(busy.map((g) => g.slug)); return [...busy, ...(others ?? []).filter((g) => !have.has(g.slug))]; }, [busy, others]);
  const [open, setOpen] = useState<Row | null>(null), [rate, setRate] = useState(RATE.start), calm = useDeferredValue(rate);
  const [live, setLive] = useState<Live[] | null>(null), online = useMemo(() => live && matchLive(rows, live), [rows, live]);
  useEffect(() => { fetch("/api/live").then((r) => r.json()).then((d) => setLive(d.rows), () => setLive([])); }, []);
  const facts = useMemo(() => [[k(rows.reduce((s, r) => s + (r.day1 ?? 0), 0)), `plays in a day in the ${full(rows.length)} games we follow`], [data.portal.plays, "plays on CrazyGames so far"], [full(data.portal.games), "games on CrazyGames"], [full(data.portal.newIn30), "new games in the last 30 days"]], [rows, data]);
  const now = useSection(), link = (id: string, color: string) => ({ href: `#${id}`, style: { ["--c" as string]: `var(--color-${color})` }, "aria-current": now === id ? ("true" as const) : undefined });
  return (
    <MotionConfig reducedMotion="user">
      <header className="absolute inset-x-0 top-0 z-40 lg:fixed lg:top-4">
        <div className="wrap flex h-16 items-center justify-between">
          <a href="#" className="num flex items-center gap-2.5 text-2xl lg:rounded-full lg:bg-black lg:py-2 lg:pl-2.5 lg:pr-5"><img src="/icon.svg" alt="" width={34} height={34} />PlayTally</a>
          <nav aria-label="Sections" className="hidden gap-1 rounded-full bg-black p-1.5 lg:flex">{NAV.map(([id, t, , c]) => <a key={id} {...link(id, c)} className="rounded-full px-4 py-2.5 font-semibold hover:bg-line xl:px-5 aria-[current]:bg-[var(--c)] aria-[current]:text-black">{t}</a>)}</nav>
        </div>
      </header>
      <nav aria-label="Sections" className="fixed inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-6 rounded-3xl bg-black/95 p-1.5 ring-1 ring-line shadow-[0_12px_40px_#000a] backdrop-blur-xl lg:hidden">
        {NAV.map(([id, t, Icon, c]) => <a key={id} {...link(id, c)} className="grid justify-items-center gap-1 whitespace-nowrap rounded-2xl py-2 text-[clamp(.55rem,2.7vw,.75rem)] font-semibold text-ink/80 aria-[current]:bg-[var(--c)] aria-[current]:text-black"><Icon size={20} aria-hidden />{t}</a>)}
      </nav>
      <Top ranked={ranked} day={day} rate={calm} facts={facts} onPick={setOpen} />
      <main>
        <Ranking rows={rows} loading={!others && !failed} rate={calm} onPick={setOpen} />
        <Rising rows={rows} day={day} onPick={setOpen} />
        <ComeBack rows={rows} day={day} online={online} onPick={setOpen} />
        <Earnings rows={rows} rate={rate} setRate={setRate} onPick={setOpen} />
        <Growth rows={rows} day={day} rate={calm} onPick={setOpen} />
        <Types rows={rows} rate={calm} onPick={setOpen} />
      </main>
      <footer className="overflow-hidden pb-28 pt-16 text-soft lg:pb-0"><div className="wrap grid gap-10 md:grid-cols-2 [&_a]:text-ink [&_a]:underline">
        <div><h2 className="mb-3 !text-3xl text-ink">Where the numbers come from</h2><p>Play counts, likes and homepage lists: <a href="https://gamestats.appbrain.com/portals/crazygames">AppBrain Game Stats</a>, which reads CrazyGames’ public pages daily. Players online: <a href="https://webgamedb.com">WebGameDB</a>. Return rates and ads per play: <a href="https://docs.crazygames.com/resources/data-dictionary/">CrazyGames’ developer guides</a>. Earnings are our own estimates.</p></div>
        <div><h2 className="mb-3 !text-3xl text-ink">How fresh it is</h2><p>We follow {full(rows.length)} games. The {full(busy.length)} busiest are updated every day, and every other game at least once a week. Opening a game always loads its newest numbers. Last update: {date(Date.parse(data.updated) / 864e5, true)}, with plays counted up to {date(day, true)}. When the tracker misses a day and then counts two at once, we split them evenly. PlayTally is independent and not connected to CrazyGames, AppBrain or WebGameDB.</p></div>
      </div><p aria-hidden className="num pearl mt-14 text-center text-[21vw] leading-[0.8] lg:-mb-[2vw]">PlayTally</p></footer>
      {open && <Detail key={open.slug} row={open} one={one} rows={rows} day={day} live={online?.get(open.slug)} rate={rate} setRate={setRate} onPick={setOpen} onClose={() => setOpen(null)} />}
    </MotionConfig>
  );
}
