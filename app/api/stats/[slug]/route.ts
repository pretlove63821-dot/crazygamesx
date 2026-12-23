import { unstable_cache } from "next/cache";
import { today } from "@/lib/all";
import { collectGame } from "@/lib/collect";

// Today's numbers for one game, read when someone opens it and kept until the next day.
const stats = unstable_cache((slug: string, _day: number) => collectGame(slug), ["stats"], { revalidate: 86400 });

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return Response.json(null, { status: 400 });
  try {
    return Response.json(await stats(slug, today()), { headers: { "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return Response.json(null, { status: 502 });
  }
}
