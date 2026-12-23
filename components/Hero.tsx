"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useRef } from "react";
import { date, earns, full, k, usd, type Row } from "@/lib/metrics";
import { Count, Cover, Letters, Magnetic, Spark, Tilt, Title, Trend, type Pick } from "./ui";

/** Today's busiest games on a moving, tilted wall. It swings flat as you scroll away. */
function Wall({ games }: { games: Row[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const rotateX = useTransform(p, [0, 1], [34, 8]), rotateZ = useTransform(p, [0, 1], [-9, 0]), y = useTransform(p, [0, 1], [0, 160]);
  return (
    <div ref={ref} aria-hidden className="absolute inset-0 overflow-hidden [perspective:1100px]">
      <motion.div style={{ rotateX, rotateZ, y }} className="absolute -left-[22vw] -top-[8%] w-[150vw]">
        {[0, 1, 2, 3].map((r) => {
          const row = games.slice(r * 9, r * 9 + 9);
          return (
            <div key={r} style={{ ["--t" as string]: `${70 + r * 14}s` }} className={`marquee flex w-max ${r % 2 ? "back" : ""}`}>
              {[...row, ...row].map((g, i) => <Cover key={i} g={g} w={480} eager={i < 6} className="mb-3 mr-3 aspect-video w-[46vw] shrink-0 rounded-2xl sm:mb-5 sm:mr-5 sm:w-[36vw] lg:w-[24vw] sm:rounded-3xl" />)}
            </div>
          );
        })}
      </motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(12_7_36/.8)_0%,rgb(12_7_36/.05)_17%,rgb(12_7_36/.8)_38%,#0c0724_72%)] lg:bg-[linear-gradient(180deg,rgb(12_7_36/.6)_0%,rgb(12_7_36/.05)_20%,rgb(12_7_36/.72)_46%,rgb(12_7_36/.88)_70%,#0c0724_96%)]" />
    </div>
  );
}

function Winner({ g, place, onPick }: { g: Row; place: 1 | 2 | 3; onPick: Pick }) {
  const first = place === 1;
  return (
    <motion.li initial={{ opacity: 0, y: 90 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ type: "spring", stiffness: 90, damping: 16, delay: first ? 0.15 : 0 }}
      className={`relative ${first ? "col-span-2 lg:order-2 lg:col-span-1" : place === 2 ? "lg:order-1 lg:mt-24" : "lg:order-3 lg:mt-36"}`}>
      <Cover g={g} w={120} className="absolute inset-x-[6%] top-[8%] h-[80%] w-[88%] opacity-60 blur-3xl saturate-150" />
      <Tilt className="relative h-full">
        <button onClick={() => onPick(g)} aria-label={`Number ${place}: ${g.name}, ${full(g.day1 ?? 0)} plays in the last day. Open details`} className="group block w-full overflow-hidden rounded-3xl bg-panel text-left">
          <span className="relative block overflow-hidden">
            <Cover g={g} w={first ? 960 : 640} className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-105" />
            <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-panel to-transparent" />
            <span className={`num gold absolute -bottom-[0.14em] left-4 ${first ? "text-[8rem] sm:text-[11rem]" : "text-[5rem] sm:text-[8rem]"}`}>{place}</span>
          </span>
          <span className="block p-4 sm:p-6">
            <span className={`num block truncate ${first ? "text-3xl sm:text-4xl" : "text-xl sm:text-3xl"}`}>{g.name}</span>
            <span className="mt-1 block truncate text-sm text-soft sm:text-base">{g.dev}</span>
            <span className={`num mt-4 block ${first ? "text-5xl sm:text-6xl" : "text-3xl sm:text-5xl"}`}><Count to={g.day1 ?? 0} show={first ? full : k} /></span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-soft sm:text-base">plays <Trend v={g.growth} /></span>
            <Spark g={g} color="var(--color-lemon)" className={`mt-4 w-full ${first ? "h-20" : "h-12"}`} />
          </span>
        </button>
      </Tilt>
    </motion.li>
  );
}

export default function Hero({ ranked, day, rate, facts, onPick }: { ranked: Row[]; day: number; rate: number; facts: string[][]; onPick: Pick }) {
  const [a, b] = ranked, line = `${a.name} was played ${full(a.day1!)} times in the last day`;
  return (
    <>
      <header className="relative flex min-h-[100svh] items-end overflow-hidden pb-28 pt-40 lg:pb-16">
        <Wall games={ranked.slice(0, 36)} />
        <div className="wrap relative w-full">
          <h1 aria-label={line} className="max-w-[15ch] text-[clamp(2.5rem,12.7vw,3.1rem)] leading-[0.95] sm:text-[clamp(3.1rem,8.6vw,8.5rem)] sm:leading-[0.95]"><Letters text={line} step={0.022} tone="gold" /></h1>
          <div className="mt-5 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-lg text-ink/85 sm:text-xl">That is {(a.day1! / b.day1!).toFixed(1)} times as many plays as {b.name}, in second place, and worth about {usd(earns(a.day1!, a.genre, rate))} to its developer by our estimate. Counted up to {date(day, true)}.</p>
            <div className="flex flex-wrap gap-3">
              <Magnetic><a href="#board" className="inline-flex min-h-14 items-center gap-2 rounded-full bg-lemon px-7 text-lg font-bold text-deep">See the ranking<ArrowDown size={20} aria-hidden /></a></Magnetic>
              <Magnetic><a href="#earnings" className="inline-flex min-h-14 items-center rounded-full bg-white/15 px-7 text-lg font-bold backdrop-blur-md hover:bg-white/25">Estimate earnings</a></Magnetic>
            </div>
          </div>
        </div>
      </header>
      <section aria-label="Top three games" className="wrap pb-10 pt-8 lg:pt-20">
        <Title>Today’s top three</Title>
        <ol className="mt-8 grid grid-cols-2 items-start gap-4 sm:gap-6 lg:mt-12 lg:grid-cols-[1fr_1.3fr_1fr] lg:gap-8">{ranked.slice(0, 3).map((g, i) => <Winner key={g.slug} g={g} place={(i + 1) as 1} onPick={onPick} />)}</ol>
        <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-9 lg:mt-24 lg:grid-cols-4">{facts.map(([v, t]) => <div key={t} className="flex flex-col-reverse justify-end border-l-4 border-violet pl-4"><dt className="mt-1 text-soft">{t}</dt><dd className="num text-4xl sm:text-6xl">{v}</dd></div>)}</dl>
      </section>
    </>
  );
}
