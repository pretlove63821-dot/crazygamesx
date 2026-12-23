import { get, put } from "@vercel/blob";
import { unstable_cache } from "next/cache";
import { readFile, writeFile } from "node:fs/promises";
import type { Dataset } from "./types";

// On Vercel the data lives in the project's private Blob store. On a laptop it is a file.
const cloud = !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
type State = { tried: number; error?: string };

async function read<T>(name: string): Promise<T | null> {
  if (!cloud) return readFile(`.data-${name}.json`, "utf8").then(JSON.parse, () => null);
  const r = await get(`playtally/${name}.json`, { access: "private", useCache: false });
  return r?.statusCode === 200 ? ((await new Response(r.stream).json()) as T) : null;
}
async function write(name: string, value: unknown) {
  const body = JSON.stringify(value);
  if (!cloud) return writeFile(`.data-${name}.json`, body);
  await put(`playtally/${name}.json`, body, {
    access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json", cacheControlMaxAge: 60,
  });
}

export const readData = () => read<Dataset>("latest");
export const saveData = (d: Dataset) => write("latest", d);
export const readState = () => read<State>("state");
export const saveState = (s: State) => write("state", s);
export const cachedData = unstable_cache(readData, ["dataset"], { revalidate: 1800, tags: ["dataset"] });
