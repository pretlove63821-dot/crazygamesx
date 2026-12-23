"use client";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useRef, type PointerEvent } from "react";
import { date, full, k, type Row } from "@/lib/metrics";
import { Cover, Magnetic, type Pick } from "./ui";

function Letters({ text }: { text: string }) {
  const still = useReducedMotion();
  let i = 0;
  return (
    <h1 aria-label={text} className="sunset text-[clamp(2.6rem,6.4vw,5.6rem)]">
      {text.split(" ").map((word, w) => (
        <span key={w} aria-hidden className="inline-block whitespace-nowrap pr-[0.24em]">
          {[...word].map((c) => (
            <motion.span key={i} className="inline-block" initial={still ? false : { opacity: 0, y: "0.5em", rotate: 8 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: i++ * 0.022, type: "spring", stiffness: 260, damping: 18 }}>{c}</motion.span>
          ))}
        </span>
      ))}
    </h1>
  );
}

function Podium({ top, onPick }: { top: Row[]; onPick: Pick }) {
  const box = useRef<HTMLDivElement>(null), still = useReducedMotion();
  const rx = useSpring(8, { stiffness: 120, damping: 18 }), ry = useSpring(-12, { stiffness: 120, damping: 18 });
  const tilt = (e: PointerEvent) => {
    if (still || e.pointerType !== "mouse") return;
    const b = box.current!.getBoundingClientRect();
    ry.set(((e.clientX - b.left) / b.width - 0.5) * 30); rx.set((0.5 - (e.clientY - b.top) / b.height) * 20);
  };
  const spot = ["left-[8%] top-[4%] w-[80%] z-30", "left-0 top-[52%] w-[50%] z-20", "right-0 top-[58%] w-[45%] z-10"];
  return (
    <div ref={box} onPointerMove={tilt} onPointerLeave={() => { rx.set(8); ry.set(-12); }} className="[perspective:1100px]">
      <motion.ol style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }} className="relative mx-auto aspect-[10/9] max-w-xl">
        {top.map((g, i) => (
          <motion.li key={g.slug} className={`absolute ${spot[i]}`} style={{ z: [90, 45, 0][i] }} initial={still ? false : { opacity: 0, y: 80 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 - i * 0.12, type: "spring", stiffness: 90, damping: 15 }}>
            <button onClick={() => onPick(g)} aria-label={`Number ${i + 1}: ${g.name}, ${full(g.day1 ?? 0)} plays in the last day. Open details`} className="group block w-full overflow-hidden rounded-2xl border-4 border-night bg-panel text-left shadow-[0_30px_50px_-20px_#05031a]">
              <Cover g={g} w={i ? 420 : 720} className="aspect-video w-full" />
              <span className="flex items-center gap-3 px-3 py-2 sm:px-4">
                <span className={`font-display text-lemon ${i ? "text-2xl" : "text-4xl"}`}>{i + 1}</span>
                <span className="min-w-0"><span className="block truncate font-bold group-hover:text-lemon">{g.name}</span><span className="block text-sm text-soft">{k(g.day1)} plays</span></span>
              </span>
            </button>
          </motion.li>
        ))}
      </motion.ol>
    </div>
  );
}

export default function Hero({ ranked, day, onPick }: { ranked: Row[]; day: number; onPick: Pick }) {
  const [a, b] = ranked, ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const strip = ranked.slice(3, 27);
  return (
    <header ref={ref} className="overflow-hidden">
      <div className="wrap grid items-center gap-10 pb-14 pt-28 lg:min-h-[88vh] lg:grid-cols-[1.05fr_1fr]">
        <div>
          <Letters text={`${a.name} was played ${full(a.day1!)} times in the last day`} />
          <p className="mt-6 max-w-lg text-lg text-soft">
            That is {(a.day1! / b.day1!).toFixed(1)} times as many plays as {b.name}, in second place. PlayTally checks CrazyGames every day and ranks {ranked.length} of its busiest games. These numbers are for {date(day, true)}.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Magnetic><a href="#board" className="inline-flex items-center gap-2 rounded-full bg-lemon px-6 py-3 font-bold text-deep">See the full ranking<ArrowDown size={18} aria-hidden /></a></Magnetic>
            <Magnetic><a href="#earnings" className="inline-block rounded-full border-2 border-line px-6 py-3 font-bold hover:border-lemon">Estimate earnings</a></Magnetic>
          </div>
        </div>
        <motion.div style={{ y: drift }}><Podium top={ranked.slice(0, 3)} onPick={onPick} /></motion.div>
      </div>
      <div className="bg-deep py-5">
        <div className="marquee flex w-max">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex">
              {strip.map((g, i) => (
                <li key={g.slug} className="pr-4">
                  <button tabIndex={copy ? -1 : 0} onClick={() => onPick(g)} className="flex w-64 items-center gap-3 rounded-xl p-1.5 text-left hover:bg-panel">
                    <Cover g={g} w={160} className="aspect-video w-20 shrink-0 rounded-lg" />
                    <span className="min-w-0"><span className="block truncate font-semibold">{i + 4}. {g.name}</span><span className="block text-sm text-soft">{k(g.day1)} plays</span></span>
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </header>
  );
}
