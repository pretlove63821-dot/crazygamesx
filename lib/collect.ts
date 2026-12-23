import type { Dataset, Extra, Game, Hist, Live } from "./types";

const AB = "https://gamestats.appbrain.com";
const UA = "PlayTally/1.0 (daily game stats page)";
const MAX_GAMES = 360;
const KEEP_DAYS = 180;

const decode = (s: string) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const text = (h: string) => decode(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const num = (s = "") => Number(s.replace(/[^\d.]/g, "")) || 0;
export const epochDay = (iso: string) => Math.floor(Date.parse(iso + "T00:00:00Z") / 864e5);

async function get(url: string, tries = 2): Promise<string> {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA }, cache: "no-store", signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`${r.status} from ${url}`);
      return await r.text();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((ok) => setTimeout(ok, 1500));
    }
  }
}

/** Runs jobs a few at a time so we stay gentle on the sites we read. */
async function pool<T, R>(items: T[], size: number, job: (x: T) => Promise<R>) {
  const out: (R | null)[] = new Array(items.length).fill(null);
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) {
      const i = next++;
      try { out[i] = await job(items[i]); } catch { /* one missing game must not stop the rest */ }
    }
  }));
  return out;
}

const slugs = (html: string) => [...new Set([...html.matchAll(/href="\/games\/([a-z0-9-]+)"/g)].map((m) => m[1]))];

function parsePortal(html: string) {
  const parts = html.split('<div class="mb-2 text-sm font-medium">').slice(1);
  const sections = parts.map((p) => ({ title: text(p.slice(0, p.indexOf("<span"))), slugs: slugs(p) }));
  const intro = text(html).match(/CrazyGames has ([\d.,KM]+) games from ([\d.,KM]+) developers, ([\d.,]+[KMB]) plays and ([\d.,]+) new/);
  if (!intro) throw new Error("AppBrain portal page changed");
  const k = (s: string) => num(s) * (s.endsWith("K") ? 1000 : 1);
  return { sections, portal: { games: k(intro[1]), devs: intro[2], plays: intro[3], newIn30: num(intro[4]) } };
}

export function parseGame(slug: string, html: string): Game | null {
  const ld = html.match(/application\/ld\+json">(\{.*?\})<\/script>/s);
  const row = html.match(/<tr>\s*<td[^>]*>\s*<a href="(https:\/\/www\.crazygames\.com\/game\/[^"]+)"[^>]*>\s*CrazyGames\s*<\/a>([\s\S]*?)<\/tr>/);
  if (!ld || !row) return null;
  const info = JSON.parse(ld[1]);
  const td = [...row[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]));
  let hist: Hist | null = null;
  const at = html.search(/CrazyGames\s*<span[^>]*>\s*·\s*new plays per day/);
  if (at > 0) {
    const props = html.slice(at).match(/HistoryChart[^>]*? props="([^"]+)"/);
    if (props) {
      const pts: [number, number][] = JSON.parse(decode(props[1])).points[1].map((p: any) => [epochDay(p[1][0][1]), p[1][1][1]]);
      if (pts.length) hist = pack(pts);
    }
  }
  let img = String(info.image ?? "");
  const b64 = img.match(/\/img\/\d+\/([\w-]+)/);
  if (b64) img = Buffer.from(b64[1], "base64url").toString();
  const about = decode(String(info.description ?? "")).split(/Play it on [\s\S]*?\.\s/)[1] ?? "";
  const spot = (name: RegExp) => { const m = (td[5] ?? "").match(name); return m ? +m[1] : null; };
  return {
    slug, hist, url: row[1], img: img.startsWith("https://") ? img : "",
    name: decode(info.name), dev: decode(info.author?.name ?? "Unknown developer"),
    genre: decode(info.genre ?? "Other"), released: info.datePublished ?? null,
    about: about.slice(0, 260), rating: num(td[0]), votes: num(td[1]), plays: num(td[2]),
    top: spot(/Top games #(\d+)/), back: spot(/stop playing #(\d+)/),
  };
}

function pack(pts: [number, number][]): Hist {
  const m = new Map(pts), days = [...m.keys()];
  const to = Math.max(...days), from = Math.max(Math.min(...days), to - KEEP_DAYS + 1);
  return { from, vals: Array.from({ length: to - from + 1 }, (_, i) => m.get(from + i) ?? null) };
}

export async function collect(): Promise<Dataset> {
  const list = (q: string) => get(`${AB}/games?portal=crazygames${q}`).then(slugs);
  const [home, ...lists] = await Promise.all([
    get(`${AB}/portals/crazygames`), list(""), list("&page=2"), list("&page=3"), list("&sort=rising"), list("&sort=rising&page=2"),
  ]);
  const { sections, portal } = parsePortal(home);
  const find = (t: string) => sections.find((s) => s.title.toLowerCase().includes(t))?.slugs ?? [];
  const top = find("top games"), back = find("stop playing");
  const want = [...new Set([...top, ...back, ...lists.flat(), ...sections.flatMap((s) => s.slugs)])].slice(0, MAX_GAMES);

  const got = await pool(want, 6, async (s) => parseGame(s, await get(`${AB}/games/${s}`)));
  const games = got.flatMap((g) => {
    if (!g) return [];
    const rank = (l: string[]) => (l.includes(g.slug) ? l.indexOf(g.slug) + 1 : null);
    return [{ ...g, top: g.top ?? rank(top), back: g.back ?? rank(back) }];
  });
  // Some covers come from other sites. Swap in the CrazyGames one.
  await pool(games.filter((g) => !g.img.startsWith("https://imgs.crazygames.com/")), 6, async (g) => {
    const m = (await get(g.url, 3)).match(/"cover":"([\w./-]+)"/);
    if (m) g.img = "https://imgs.crazygames.com/" + m[1];
  });
  const withHist = games.filter((g) => g.hist);
  if (games.length < want.length * 0.6 || withHist.length < 100) throw new Error(`Only ${games.length} of ${want.length} games could be read`);
  const day = Math.max(...withHist.map((g) => g.hist!.from + g.hist!.vals.length - 1));
  return { updated: new Date().toISOString(), day, portal, games };
}

export async function collectLive(): Promise<Live[]> {
  const html = await get("https://webgamedb.com/");
  return [...html.matchAll(/data-game-name="([^"]+)"[\s\S]*?data-current="(\d+)"([\s\S]*?)<\/tr>/g)].map((m) => {
    const cells = [...m[3].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => num(text(c[1])));
    return { name: decode(m[1]), now: +m[2], peak: cells.at(-1) ?? 0 };
  });
}

/** Reads one game's page on CrazyGames. Null means the page is gone. */
export async function collectExtra(slug: string): Promise<Extra | null> {
  const html = await get(`https://www.crazygames.com/game/${slug}`).catch((e) => { if (/^404 /.test(e.message)) return null; throw e; });
  if (html == null) return null;
  const json = html.match(/__NEXT_DATA__"[^>]*>(\{[\s\S]*?\})<\/script>/);
  const g = json && JSON.parse(json[1]).props?.pageProps?.game;
  if (!g) throw new Error("CrazyGames game page changed");
  const link = (name: string, url: unknown) => (typeof url === "string" && url.startsWith("https://") ? [{ name, url }] : []);
  return {
    about: text(g.descriptionFirst ?? "").slice(0, 700),
    controls: [...String(g.controls ?? "").matchAll(/<(?:li|p)\b[^>]*>([\s\S]*?)<\/(?:li|p)>/g)].map((m) => text(m[1]).slice(0, 140)).filter((c) => c && !/controls:?$/i.test(c)).slice(0, 8),
    tags: (g.tags ?? []).map((t: { name?: string }) => t.name ?? "").filter(Boolean).slice(0, 12),
    shop: !!g.hasIap, ios: !!g.iosFriendly, android: !!g.androidFriendly,
    multi: !!g.multiplayerOptions?.isMultiplayer, lobby: g.multiplayerOptions?.maxLobbySize ?? null,
    board: !!g.hasLeaderboard, tech: /iframe/i.test(g.loaderTypeLabel ?? "") ? "" : (g.loaderTypeLabel ?? ""), updated: g.lastFileUpdatedOn ?? null,
    stores: [...link("App Store", g.appStoreUrl), ...link("Google Play", g.playStoreUrl), ...link("Steam", g.steamStoreUrl)],
  };
}
