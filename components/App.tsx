"use client";
import { useEffect, useMemo, useState } from "react";
import { RATE, date, full, k, build, type Row } from "@/lib/metrics";
import type { Dataset } from "@/lib/types";
import Board from "./Board";
import Detail from "./Detail";
import Hero from "./Hero";
import { ComeBack, Earnings, Genres, Rising } from "./Sections";

const NAV = [["board", "Ranking"], ["rising", "Rising"], ["comeback", "Come back"], ["earnings", "Earnings"], ["types", "Types"]];

export default function App({ data }: { data: Dataset }) {
  const { rows, day } = useMemo(() => build(data), [data]);
  const ranked = useMemo(() => rows.filter((r) => r.rank).sort((a, b) => a.rank! - b.rank!), [rows]);
  const [open, setOpen] = useState<Row | null>(null), [rate, setRate] = useState(RATE.start);
  // If the daily update was missed, the first visitor sets it off.
  useEffect(() => { if (Date.now() - Date.parse(data.updated) > 26 * 36e5) fetch("/api/refresh").catch(() => {}); }, [data.updated]);
  const total = ranked.reduce((s, r) => s + (r.day1 ?? 0), 0);
  const facts = [[k(total), "plays in the last day, across the games we track"], [data.portal.plays, "plays on CrazyGames so far"], [full(data.portal.games), "games on CrazyGames"], [full(data.portal.newIn30), "new games in the last 30 days"]];
  return (
    <>
      <nav aria-label="Sections" className="fixed inset-x-0 top-0 z-40 bg-night">
        <div className="wrap flex h-16 items-center justify-between gap-6">
          <a href="#" className="font-display text-2xl text-lemon">PlayTally</a>
          <div className="flex gap-1 overflow-x-auto">{NAV.map(([id, t]) => <a key={id} href={`#${id}`} className="shrink-0 rounded-full px-3 py-2 font-semibold hover:bg-panel">{t}</a>)}</div>
        </div>
      </nav>
      <Hero ranked={ranked} day={day} onPick={setOpen} />
      <main>
        <dl className="wrap grid grid-cols-2 gap-x-6 gap-y-8 pt-16 lg:grid-cols-4">{facts.map(([v, t]) => <div key={t} className="flex flex-col-reverse justify-end"><dt className="text-soft">{t}</dt><dd className="font-display text-4xl sm:text-5xl">{v}</dd></div>)}</dl>
        <Board rows={rows} rate={rate} onPick={setOpen} />
        <Rising rows={rows} day={day} onPick={setOpen} />
        <ComeBack rows={rows} day={day} onPick={setOpen} />
        <Earnings rows={rows} rate={rate} setRate={setRate} onPick={setOpen} />
        <Genres rows={rows} rate={rate} />
      </main>
      <footer className="bg-deep py-14 text-soft"><div className="wrap grid gap-8 md:grid-cols-2 [&_a]:text-ink [&_a]:underline">
        <div><h2 className="mb-3 !text-2xl text-ink">Where the numbers come from</h2><p>Play counts, likes and homepage lists: <a href="https://gamestats.appbrain.com/portals/crazygames">AppBrain Game Stats</a>, which reads CrazyGames’ public pages daily. Players online: <a href="https://webgamedb.com">WebGameDB</a>. Return rates and ads per play: <a href="https://docs.crazygames.com/resources/data-dictionary/">CrazyGames’ developer guides</a>. Earnings are our own estimates.</p></div>
        <div><h2 className="mb-3 !text-2xl text-ink">How fresh it is</h2><p>Updated once a day. Last update: {date(Date.parse(data.updated) / 864e5, true)}, with plays counted up to {date(day, true)}. When the tracker misses a day and then counts two at once, we split them evenly. We follow {data.games.length} games: the most played, the fastest growing and those on CrazyGames’ homepage. PlayTally is independent and not connected to CrazyGames, AppBrain or WebGameDB.</p></div>
      </div></footer>
      {open && <Detail key={open.slug} g={open} rate={rate} onClose={() => setOpen(null)} />}
    </>
  );
}
