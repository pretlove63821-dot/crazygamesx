import { unstable_cache } from "next/cache";
import { collectLive } from "@/lib/collect";

export const dynamic = "force-dynamic";
const live = unstable_cache(async () => ({ at: new Date().toISOString(), rows: await collectLive() }), ["live"], { revalidate: 900 });

export async function GET() {
  try {
    return Response.json(await live(), { headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=900" } });
  } catch {
    return Response.json({ at: null, rows: [] }, { status: 502 });
  }
}
