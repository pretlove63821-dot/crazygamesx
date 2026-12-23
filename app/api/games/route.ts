import { allGames } from "@/lib/all";

export const dynamic = "force-dynamic";

/** The full list of games. The page shows the busiest ones first and loads this right after. */
export async function GET() {
  return Response.json(await allGames(), { headers: { "cache-control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=604800" } });
}
