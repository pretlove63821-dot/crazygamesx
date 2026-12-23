import type { Dataset, Game } from "./types";

export type Row = Game & {
  day1: number | null; week: number | null; month: number | null; growth: number | null;
  rank: number | null; move: number | null; perDay: number;
};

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
function repair(data: Dataset) {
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
  const games = data.games.map((g) => g.hist && { ...g, hist: { ...g.hist, vals: g.hist.vals.map((v, i) => { const f = scale.get(g.hist!.from + i); return f === 0 || v == null ? null : Math.round(v * (f ?? 1)); }) } } || g);
  return { games, day };
}

export function build(data: Dataset): { rows: Row[]; day: number } {
  const { games, day } = repair(data);
  const order = (d: number) => new Map(games.filter((g) => at(g, d) != null).sort((a, b) => at(b, d)! - at(a, d)!).map((g, i) => [g.slug, i + 1]));
  const now = order(day), before = order(day - 1);
  const rows = games.map((g) => {
    const a = avg(g, day - 6, day), b = avg(g, day - 13, day - 7);
    const rank = now.get(g.slug) ?? null, old = before.get(g.slug);
    return {
      ...g, day1: at(g, day), week: total(g, day, 7), month: total(g, day, 30), rank,
      move: rank && old ? old - rank : null, perDay: a?.mean ?? 0,
      growth: a && b && a.n > 2 && b.n > 4 && b.mean > 0 ? a.mean / b.mean - 1 : null,
    };
  });
  return { rows, day };
}

/* Earnings are estimates. CrazyGames keeps the real numbers private. */
export const RATE = { low: 0.5, start: 2, high: 5 };
const ADS: Record<string, number> = { Strategy: 21, "Adventure & RPG": 9.8, "Puzzle & word": 8.9, Racing: 7, "Simulation & idle": 5.5 };
export const adsPerPlay = (genre: string) => ADS[genre] ?? 8;
export const earns = (plays: number, genre: string, rate: number) => (plays / 1000) * rate * Math.min(2, Math.max(0.7, adsPerPlay(genre) / 8));

const short = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
export const k = (n: number | null) => (n == null ? "–" : n < 1000 ? String(Math.round(n)) : short.format(n));
export const full = (n: number) => Math.round(n).toLocaleString("en-US");
export const usd = (n: number) => "$" + (n < 100 ? Math.round(n) : k(n));
export const pct = (n: number | null) => (n == null ? "–" : `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n * 100).toFixed(Math.abs(n) < 0.1 ? 1 : 0)}%`);
export const date = (day: number, year = false) =>
  new Date(day * 864e5).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC", ...(year && { year: "numeric" }) });
