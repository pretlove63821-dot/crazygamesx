"use client";
import { MotionConfig } from "framer-motion";
import { Flame, Repeat, Shapes, Trophy, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { RATE, date, full, k, build, type Row } from "@/lib/metrics";
import type { Dataset } from "@/lib/types";
import Board from "./Board";
import Detail from "./Detail";
import Hero from "./Hero";
import { ComeBack, Earnings, Rising, Types } from "./Sections";

const NAV = [["board", "Ranking", Trophy], ["rising", "Rising", Flame], ["comeback", "Come back", Repeat], ["earnings", "Earnings", Wallet], ["types", "Types", Shapes]] as const;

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
  const { rows, day } = useMemo(() => build(data), [data]);
  const ranked = useMemo(() => rows.filter((r) => r.rank).sort((a, b) => a.rank! - b.rank!), [rows]);
  const [open, setOpen] = useState<Row | null>(null), [rate, setRate] = useState(RATE.start);
  const total = ranked.reduce((s, r) => s + (r.day1 ?? 0), 0);
  const facts = [[k(total), "plays in the last day in the games we track"], [data.portal.plays, "plays on CrazyGames so far"], [full(data.portal.games), "games on CrazyGames"], [full(data.portal.newIn30), "new games in the last 30 days"]];
  const now = useSection(), link = (id: string) => ({ href: `#${id}`, "aria-current": now === id ? ("true" as const) : undefined });
  return (
    <MotionConfig reducedMotion="user">
      <nav aria-label="Sections" className="fixed inset-x-0 top-0 z-40 max-lg:absolute lg:bg-night/70 lg:backdrop-blur-xl">
        <div className="wrap flex h-16 items-center justify-between">
          <a href="#" className="num flex items-center gap-2 text-2xl"><img src="/icon.svg" alt="" width={32} height={32} />PlayTally</a>
          <div className="hidden gap-1 lg:flex">{NAV.map(([id, t]) => <a key={id} {...link(id)} className="rounded-full px-4 py-2 font-semibold hover:bg-line aria-[current]:bg-lemon aria-[current]:text-deep">{t}</a>)}</div>
        </div>
      </nav>
      <nav aria-label="Sections" className="fixed inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-5 rounded-3xl bg-panel/90 p-1.5 shadow-[0_12px_40px_#0009] backdrop-blur-xl lg:hidden">
        {NAV.map(([id, t, Icon]) => <a key={id} {...link(id)} className="grid justify-items-center gap-1 whitespace-nowrap rounded-2xl py-2 text-[clamp(.62rem,2.9vw,.75rem)] font-semibold text-ink/80 aria-[current]:bg-lemon aria-[current]:text-deep"><Icon size={20} aria-hidden />{t}</a>)}
      </nav>
      <Hero ranked={ranked} day={day} rate={rate} facts={facts} onPick={setOpen} />
      <main>
        <Board rows={rows} rate={rate} onPick={setOpen} />
        <Rising rows={rows} day={day} onPick={setOpen} />
        <ComeBack rows={rows} day={day} onPick={setOpen} />
        <Earnings rows={rows} rate={rate} setRate={setRate} onPick={setOpen} />
        <Types rows={rows} rate={rate} />
      </main>
      <footer className="bg-deep pb-32 pt-16 text-soft lg:pb-16"><div className="wrap grid gap-10 md:grid-cols-2 [&_a]:text-ink [&_a]:underline">
        <div><h2 className="mb-3 !text-3xl text-ink">Where the numbers come from</h2><p>Play counts, likes and homepage lists: <a href="https://gamestats.appbrain.com/portals/crazygames">AppBrain Game Stats</a>, which reads CrazyGames’ public pages daily. Players online: <a href="https://webgamedb.com">WebGameDB</a>. Return rates and ads per play: <a href="https://docs.crazygames.com/resources/data-dictionary/">CrazyGames’ developer guides</a>. Earnings are our own estimates.</p></div>
        <div><h2 className="mb-3 !text-3xl text-ink">How fresh it is</h2><p>Updated once a day. Last update: {date(Date.parse(data.updated) / 864e5, true)}, with plays counted up to {date(day, true)}. When the tracker misses a day and then counts two at once, we split them evenly. We follow {data.games.length} games: the most played, the fastest growing and those on CrazyGames’ homepage. PlayTally is independent and not connected to CrazyGames, AppBrain or WebGameDB.</p></div>
      </div></footer>
      {open && <Detail key={open.slug} g={open} rate={rate} onClose={() => setOpen(null)} />}
    </MotionConfig>
  );
}
