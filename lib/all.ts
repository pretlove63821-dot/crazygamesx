import { unstable_cache } from "next/cache";
import saved from "@/data/games.json";
import { PARTS, collectPart, partOf } from "./collect";
import type { Part, Slim } from "./types";

// Every game was saved once in data/games.json. After that one seventh is read again each day, so nothing gets older than a week.
const base = saved as unknown as { at: number; games: Slim[] };

/** The source posts new numbers around 03:00 UTC, so our day turns over at 05:00 UTC. */
export const today = () => Math.floor((Date.now() - 5 * 36e5) / 864e5);

// Only an update puts a job here. Everybody else reads what is stored and never waits for a new one.
const jobs = new Map<number, Promise<Part>>();
const stored = unstable_cache(async (due: number) => {
  const job = jobs.get(due);
  if (!job) throw new Error("Not stored yet");
  return job;
}, ["part"], { revalidate: 30 * 86400 });
const read = async (due: number) => (jobs.has(due) ? null : stored(due).catch(() => null));

export async function allGames(): Promise<Slim[]> {
  const now = today(), games = new Map(base.games.map((g) => [g[0], g]));
  await Promise.all(Array.from({ length: PARTS }, async (_, i) => {
    const due = now - i, fresh = (await read(due)) ?? (await read(due - PARTS));
    if (!fresh) return;
    for (const slug of games.keys()) if (partOf(slug) === due % PARTS) games.delete(slug);
    fresh.games.forEach((g) => games.set(g[0], g));
  }));
  return [...games.values()];
}

/** Reads today's games again, and any earlier day of this week that was missed. */
export async function update(budget = 120e3) {
  const start = Date.now(), now = today(), done: { due: number; games: number }[] = [];
  for (let due = now; due > Math.max(base.at, now - PARTS) && Date.now() - start < budget; due--) {
    if (jobs.has(due) || (await read(due))) continue;
    jobs.set(due, collectPart(due % PARTS));
    try { done.push({ due, games: (await stored(due)).games.length }); } finally { jobs.delete(due); }
  }
  return done;
}
