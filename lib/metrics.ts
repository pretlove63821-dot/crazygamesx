import type { Dataset, Game, Live, Pace, Slim } from "./types";

export type Row = Game & {
  day1: number | null; week: number | null; month: number | null; growth: number | null;
  rank: number | null; move: number | null; perDay: number;
  /** The last day this game was counted. The busiest games are read daily, the rest once a week. */
  seen: number; pace: Pace; line?: string;
};

export const COVERS = "https://imgs.crazygames.com/";
const at = (g: Game, day: number) => g.hist?.vals[day - g.hist.from] ?? null;
const avg = (g: Game, from: number, to: number) => {
  let n = 0, sum = 0;
  for (let d = from; d <= to; d++) { const v = at(g, d); if (v != null) { n++; sum += v; } }
  return n ? { n, mean: sum / n } : null;
};
/** Plays in the last `span` days. Days the tracker missed count as an average day. */
const total = (g: Game, day: number, span: number) => {
  if (!g.hist) return null;
  const from = Math.max(day - span + 1, g.hist.from), a = avg(g, from, day);
  return a ? Math.round(a.mean * (day - from + 1)) : null;
};

const median = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];

/**
 * The tracker sometimes misses a day, then counts two at once, or catches only part of one.
 * It shows as every game jumping together. Split the double days and drop the partial ones.
 */
function repair(data: Pick<Dataset, "day" | "games">) {
  let day = data.day;
  const scale = new Map<number, number>();
  for (let d = day - 180; d <= day; d++) {
    const jumps = data.games.flatMap((g) => {
      const v = at(g, d), near = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].flatMap((i) => at(g, d + i) ?? []);
      return v != null && near.length > 3 ? [v / (median(near) || 1)] : [];
    });
    if (jumps.length < 30) continue;
    const m = median(jumps);
    if (m > 1.6) scale.set(d, 1 / Math.round(m)); else if (m < 0.7) scale.set(d, 0);
  }
  while (scale.get(day) === 0) day--;
  const fix = (g: Game): Game => (g.hist ? { ...g, hist: { ...g.hist, vals: g.hist.vals.map((v, i) => { const f = scale.get(g.hist!.from + i); return f === 0 || v == null ? null : Math.round(v * (f ?? 1)); }) } } : g);
  return { games: data.games.map(fix), day, fix };
}

/** Works out every number we show. `one` does the same for a single game that was loaded later. */
export function build(data: Pick<Dataset, "day" | "games">) {
  const { games, day, fix } = repair(data);
  const order = (d: number) => new Map(games.filter((g) => at(g, d) != null).sort((a, b) => at(b, d)! - at(a, d)!).map((g, i) => [g.slug, i + 1]));
  const now = order(day), before = order(day - 1);
  const row = (g: Game): Row => {
    const a = avg(g, day - 6, day), b = avg(g, day - 13, day - 7);
    const rank = now.get(g.slug) ?? null, old = before.get(g.slug);
    return {
      ...g, day1: at(g, day), week: total(g, day, 7), month: total(g, day, 30), rank,
      move: rank && old ? old - rank : null, perDay: a?.mean ?? 0,
      growth: a && b && a.n > 2 && b.n > 4 && b.mean > 0 ? a.mean / b.mean - 1 : null, seen: day, pace: pace(g, a?.mean ?? 0, day),
    };
  };
  return { rows: games.map(row), day, one: (g: Game) => row(fix(g)) };
}

const LEVELS = "0123456789abcdefghijklmnopqrstuvwxyz";
export function slim(g: Row): Slim {
  const v = Array.from({ length: 30 }, (_, i) => at(g, g.seen - 29 + i)), max = Math.max(...v.map((x) => x ?? 0)), near = (n: number | null) => (n == null ? null : Math.round(n * 10) / 10);
  return [g.slug, g.url.split("/").pop()!, g.img.replace(COVERS, ""), g.name, g.dev, g.genre, g.released, g.plays, g.rating, g.votes, g.day1, g.week, g.month, g.growth == null ? null : Math.round(g.growth * 1000) / 1000,
    near(g.perDay)!, near(g.pace.perDay)!, g.pace.how, g.pace.day ?? g.seen, max && v.filter((x) => x != null).length > 2 ? v.map((x) => (x == null ? "." : LEVELS[Math.round((x / max) * 35)])).join("") : ""];
}
export function unslim([slug, url, img, name, dev, genre, released, plays, rating, votes, day1, week, month, growth, perDay, pace, how, seen, line]: Slim): Row {
  return {
    slug, url: `https://www.crazygames.com/game/${url}`, img: !img || img.startsWith("https://") ? img : COVERS + img, name, dev, genre, released, plays, rating, votes, day1, week, month, growth, perDay, seen, line,
    pace: { perDay: pace, how, day: seen }, about: "", top: null, back: null, hist: null, rank: null, move: null,
  };
}
/** The last 30 days as [day, height] points for a small line. */
export const spark = (g: Row): [number, number][] => (g.hist?.vals.slice(-30) ?? [...(g.line ?? "")].map((c) => (c === "." ? null : LEVELS.indexOf(c)))).flatMap((y, x) => (y == null ? [] : [[x, y]]));

export const epoch = (iso: string) => Math.floor(Date.parse(iso) / 864e5);

/** A typical day for a game. Without counts from this week we use its last known week, then its average since release. */
function pace(g: Game, week: number, day: number): Pace {
  if (week > 0) return { perDay: week, how: "week" };
  const last = (g.hist?.vals ?? []).flatMap((v, i) => (v == null ? [] : [{ v, d: g.hist!.from + i }])).slice(-7);
  const mean = last.reduce((s, x) => s + x.v, 0) / (last.length || 1);
  if (mean > 0) return { perDay: mean, how: "old", day: last.at(-1)!.d };
  const days = g.released ? Math.max(1, day - epoch(g.released) + 1) : 0;
  return g.plays && days ? { perDay: g.plays / days, how: "life" } : { perDay: 0, how: "none" };
}

/** Live player counts, matched to our games by name and keyed by slug. */
export function matchLive(rows: Row[], live: Live[]) {
  const id = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, ""), slug = new Map([...rows].sort((a, b) => a.plays - b.plays).map((g) => [id(g.name), g.slug]));
  return new Map(live.flatMap((l) => { const s = slug.get(id(l.name)); return s && l.now ? [[s, l] as const] : []; }));
}

/** Share of new players who return one day later, from CrazyGames' guides for developers. */
export const RETURN: [string, number][] = [["Action", 8.1], ["Word", 7.6], ["Strategy", 7.5], ["Adventure", 7.4], ["Simulation", 7.4], ["Clicker", 6.6], ["Shooting", 6.5], ["Puzzle", 6.2], ["Hypercasual", 6], ["Driving", 5.7], [".io", 5.7]];
export const RETURN_ALL = 6.7;
const AS: Record<string, string> = { Action: "Action", Strategy: "Strategy", "Adventure & RPG": "Adventure", "Simulation & idle": "Simulation", Shooter: "Shooting", "Puzzle & word": "Puzzle", "Arcade & casual": "Hypercasual", Racing: "Driving", "Multiplayer & .io": ".io" };
export const returns = (genre: string) => RETURN.find(([t]) => t === AS[genre])?.[1] ?? null;

/* Earnings are estimates. CrazyGames keeps the real numbers private. */
export const RATE = { low: 0.3, start: 5, high: 10 };
const ADS: Record<string, number> = { Strategy: 21, "Adventure & RPG": 9.8, "Puzzle & word": 8.9, Racing: 7, "Simulation & idle": 5.5 };
export const adsPerPlay = (genre: string) => ADS[genre] ?? 8;
/** Types that show more ads than usual earn more per play, and the other way round. */
export const boost = (genre: string) => Math.min(2, Math.max(0.7, adsPerPlay(genre) / 8));
export const earns = (plays: number, genre: string, rate: number) => (plays / 1000) * rate * boost(genre);

const short = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
export const k = (n: number | null) => (n == null ? "–" : n < 1000 ? String(Math.round(n)) : short.format(n));
export const full = (n: number) => Math.round(n).toLocaleString("en-US");
export const usd = (n: number) => "$" + (n < 100 ? Math.round(n) : k(n));
export const pct = (n: number | null) => (n == null ? "–" : `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n * 100).toFixed(Math.abs(n) < 0.1 ? 1 : 0)}%`);
export const date = (day: number, year = false) =>
  new Date(day * 864e5).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC", ...(year && { year: "numeric" }) });

export type Launch = { g: Row; days: number; made: number; speed: number };
export type Age = "days" | "months" | "years";

/** What each game made per day since it launched, fastest first, split by how long ago that was. The first two days say too little, so they are left out. */
export function launches(rows: Row[], day: number, rate: number) {
  const out: Record<Age, Launch[]> = { days: [], months: [], years: [] };
  for (const g of rows) {
    if (!g.released || !g.plays || g.pace.how === "old") continue;
    const days = day - epoch(g.released), counted = g.seen - epoch(g.released), made = earns(g.plays, g.genre, rate);
    if (counted < 3) continue;
    out[days < 31 ? "days" : days < 365 ? "months" : "years"].push({ g, days, made, speed: made / counted });
  }
  for (const list of Object.values(out)) list.sort((a, b) => b.speed - a.speed);
  return out;
}

/** "89 days old". A game that only lists a launch year gets the age it has at least, like "1,088+ days old". */
export function daysOld(released: string, day: number) {
  const year = released.length === 4, n = day - epoch(year ? `${released}-12-31` : released);
  if (n < 1) return year ? `launched in ${released}` : "launched today";
  return `${full(n)}${year ? "+" : ""} ${n === 1 && !year ? "day" : "days"} old`;
}
