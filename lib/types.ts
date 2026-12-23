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
