"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useRef } from "react";
import { date, earns, full, k, usd, type Row } from "@/lib/metrics";
import { Count, Cover, Letters, Magnetic, Spark, Tilt, Title, Trend, type Pick } from "./ui";

/** Today's busiest games on tilted, moving columns. They swing flat as you scroll away. The same games are in the ranking for keyboard and screen reader users. */
function Wall({ games, onPick }: { games: Row[]; onPick: Pick }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const rotateY = useTransform(p, [0, 1], [-24, 0]), rotateX = useTransform(p, [0, 1], [14, 0]), rotateZ = useTransform(p, [0, 1], [7, 0]);
  return (
    <div ref={ref} aria-hidden className="absolute inset-x-0 top-0 h-[46%] overflow-hidden sm:h-[58%] [perspective:1200px] lg:inset-y-0 lg:left-[44%] lg:h-full">
      <motion.div style={{ rotateX, rotateY, rotateZ }} className="absolute -inset-x-[4%] -top-[18%] grid grid-cols-3">
        {[0, 1, 2].map((c) => {
          const col = games.slice(c * 9, c * 9 + 9);
          return (
            <div key={c} style={{ ["--t" as string]: `${64 + c * 16}s` }} className={`marquee up ${c === 1 ? "back" : ""}`}>
              {[...col, ...col].map((g, i) => <div key={i} onClick={() => onPick(g)} className="cursor-pointer px-[5px] pb-2.5 hover:brightness-125 sm:px-2 sm:pb-4"><Cover g={g} w={480} eager={i < 5} className="aspect-[4/3] w-full rounded-xl sm:rounded-3xl" /></div>)}
            </div>
          );
        })}
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.8)_0%,transparent_24%,transparent_40%,rgb(0_0_0/.88)_66%,#000_90%)] lg:bg-[linear-gradient(90deg,#000_0%,transparent_30%),linear-gradient(180deg,rgb(0_0_0/.8)_0%,transparent_18%,transparent_80%,#000_100%)]" />
    </div>
  );
}

const MEDAL = { 1: "bg-lemon", 2: "bg-[#e4e8ec]", 3: "bg-[#ff9a55]" };

function Winner({ g, place, onPick }: { g: Row; place: 1 | 2 | 3; onPick: Pick }) {
  const first = place === 1;
  return (
    <motion.li initial={{ opacity: 0, y: 90 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ type: "spring", stiffness: 90, damping: 16, delay: first ? 0.15 : 0 }}
      className={first ? "col-span-2 lg:order-2 lg:col-span-1" : place === 2 ? "lg:order-1 lg:mt-24" : "lg:order-3 lg:mt-36"}>
      <Tilt className="h-full">
        <button onClick={() => onPick(g)} aria-label={`Number ${place}: ${g.name}, ${full(g.day1 ?? 0)} plays in the last day. Open details`} className={`group block w-full overflow-hidden rounded-[2rem] p-2.5 text-left text-black sm:p-3 ${MEDAL[place]}`}>
          <span className="block overflow-hidden rounded-3xl"><Cover g={g} w={first ? 960 : 640} className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-105" /></span>
          <span className={`flex items-start gap-3 px-2 pt-4 sm:px-3 ${first ? "sm:gap-5" : "max-sm:flex-col max-sm:gap-1"}`}>
            <span className={`num leading-[0.8] ${first ? "text-[6.5rem] sm:text-[8.5rem]" : "text-6xl sm:text-8xl"}`}>{place}</span>
            <span className="min-w-0 max-w-full flex-1"><span className={`num block truncate leading-tight ${first ? "text-2xl sm:text-3xl" : "text-lg sm:text-2xl"}`}>{g.name}</span>
              <span className={`num mt-1 block ${first ? "text-4xl sm:text-5xl" : "text-2xl sm:text-4xl"}`}><Count to={g.day1 ?? 0} show={first ? full : k} /></span>
              <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm font-medium sm:text-base">plays <Trend plain v={g.growth} /></span></span>
          </span>
          <Spark g={g} color="#000" className={`mt-4 w-full ${first ? "h-20" : "h-12"}`} />
        </button>
      </Tilt>
    </motion.li>
  );
}

export default function Hero({ ranked, day, rate, facts, onPick }: { ranked: Row[]; day: number; rate: number; facts: string[][]; onPick: Pick }) {
  const [a, b] = ranked, line = `${a.name} was played ${full(a.day1!)} times in the last day`;
  return (
    <>
      <header className="relative flex min-h-[100svh] items-end overflow-hidden pb-28 pt-40 lg:items-center lg:pb-10 lg:pt-24">
        <Wall games={ranked.slice(0, 27)} onPick={onPick} />
        <div className="wrap pointer-events-none relative w-full [&_a]:pointer-events-auto [&_p]:pointer-events-auto">
          <h1 aria-label={line} className="max-w-[13ch] text-[clamp(2.5rem,12.7vw,3.1rem)] leading-[0.95] sm:text-[clamp(3.4rem,6.7vw,7rem)] sm:leading-[0.95]"><Letters text={line} step={0.022} tone="gold" /></h1>
          <div className="mt-5 flex flex-col gap-7">
            <p className="max-w-lg text-lg text-ink/80 sm:text-xl">That is {(a.day1! / b.day1!).toFixed(1)} times as many plays as {b.name}, in second place, and worth about {usd(earns(a.day1!, a.genre, rate))} to its developer by our estimate. Counted up to {date(day, true)}.</p>
            <div className="flex flex-wrap gap-3">
              <Magnetic><a href="#board" className="inline-flex min-h-14 items-center gap-2 rounded-full bg-lemon px-7 text-lg font-bold text-black">See the ranking<ArrowDown size={20} aria-hidden /></a></Magnetic>
              <Magnetic><a href="#earnings" className="inline-flex min-h-14 items-center rounded-full bg-white/15 px-7 text-lg font-bold backdrop-blur-md hover:bg-white/25">Estimate earnings</a></Magnetic>
            </div>
          </div>
        </div>
      </header>
      <section aria-label="Top three games" className="wrap pb-10 pt-8 lg:pt-20">
        <Title>Today’s top three</Title>
        <ol className="mt-8 grid grid-cols-2 items-start gap-4 sm:gap-6 lg:mt-12 lg:grid-cols-[1fr_1.3fr_1fr] lg:gap-8">{ranked.slice(0, 3).map((g, i) => <Winner key={g.slug} g={g} place={(i + 1) as 1} onPick={onPick} />)}</ol>
        <dl className="mt-10 grid grid-cols-2 gap-2.5 sm:gap-4 lg:mt-16 lg:grid-cols-4">{facts.map(([v, t]) => <div key={t} className="flex flex-col-reverse justify-between gap-3 rounded-3xl bg-panel p-4 sm:p-6"><dt className="text-sm text-soft sm:text-base">{t}</dt><dd className="num text-3xl sm:text-5xl">{v}</dd></div>)}</dl>
      </section>
    </>
  );
}
