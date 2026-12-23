import { unstable_cache } from "next/cache";
import App from "@/components/App";
import { collect } from "@/lib/collect";

// The page refreshes itself in the background, so visitors never wait and a failed update keeps the last good page.
// Vercel's daily cron in vercel.json simply visits it, which sets off the update even when nobody else does.
export const revalidate = 3600;
export const maxDuration = 300;

// The source posts new numbers around 03:00 UTC, so our day turns over at 05:00 UTC. Each day is collected once.
const today = () => Math.floor((Date.now() - 5 * 36e5) / 864e5);
const daily = unstable_cache((_day: number) => collect(), ["dataset"], { revalidate: 2 * 86400 });

const PAUSE = 12e5;
let failedAt = 0;

export default async function Page() {
  if (Date.now() - failedAt < PAUSE) throw new Error("Last update failed, waiting before the next try");
  const data = await daily(today()).catch((e) => { failedAt = Date.now(); throw e; });
  return <App data={data} />;
}
