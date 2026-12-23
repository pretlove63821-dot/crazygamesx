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
