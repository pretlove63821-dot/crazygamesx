import { unstable_cache } from "next/cache";
import { collectExtra } from "@/lib/collect";

// Loaded only when someone opens a game, then kept for a day.
const extra = unstable_cache(collectExtra, ["extra"], { revalidate: 86400 });

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return Response.json(null, { status: 400 });
  try {
    return Response.json(await extra(slug), { headers: { "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return Response.json(null, { status: 502 });
  }
}
