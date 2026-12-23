export type Hist = { from: number; vals: (number | null)[] };
export type Game = {
  slug: string; name: string; dev: string; genre: string; released: string | null;
  url: string; img: string; about: string;
  plays: number; votes: number; rating: number;
  top: number | null; back: number | null; hist: Hist | null;
};
export type Dataset = {
  updated: string; day: number;
  portal: { games: number; plays: string; newIn30: number; devs: string };
  games: Game[];
};
export type Live = { name: string; now: number; peak: number };
/** What a game's own CrazyGames page says about it. */
export type Extra = {
  about: string; controls: string[]; tags: string[]; shop: boolean; ios: boolean; android: boolean;
  multi: boolean; lobby: number | null; board: boolean; tech: string; updated: string | null;
  stores: { name: string; url: string }[];
};
/** One game in the full list, kept small because there are thousands. `line` is its last 30 days, one character a day. */
export type Slim = [
  slug: string, url: string, img: string, name: string, dev: string, genre: string, released: string | null,
  plays: number, rating: number, votes: number, day1: number | null, week: number | null, month: number | null, growth: number | null,
  perDay: number, pace: number, how: Pace["how"], seen: number, line: string,
];
/** One seventh of all games. `day` is the last day that was counted. */
export type Part = { day: number; games: Slim[] };
/** A typical day: from this week, the last known week, or the average since release. */
export type Pace = { perDay: number; how: "week" | "old" | "life" | "none"; day?: number };
