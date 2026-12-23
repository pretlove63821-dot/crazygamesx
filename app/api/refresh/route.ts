import { revalidatePath, revalidateTag } from "next/cache";
import { collect } from "@/lib/collect";
import { readData, readState, saveData, saveState } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
const HOUR = 36e5;

/** Vercel calls this once a day. It ignores calls that come too soon, so it is safe to leave open. */
export async function GET() {
  const start = Date.now();
  const [prev, state] = await Promise.all([readData(), readState()]);
  if (prev && start - Date.parse(prev.updated) < 10 * HOUR) return Response.json({ status: "already fresh", updated: prev.updated, games: prev.games.length });
  if (state && start - state.tried < HOUR / 3) return Response.json({ status: "tried recently", error: state.error ?? null });
  await saveState({ tried: start });
  try {
    const data = await collect(prev);
    await saveData(data);
    revalidateTag("dataset", { expire: 0 });
    revalidatePath("/");
    return Response.json({
      status: "updated", updated: data.updated, games: data.games.length, seconds: Math.round((Date.now() - start) / 1000),
      crazyGamesCovers: data.games.filter((g) => g.img.includes("imgs.crazygames.com")).length,
    });
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error("Daily update failed, keeping the last good data:", error);
    await saveState({ tried: start, error });
    return Response.json({ status: "failed", error }, { status: 500 });
  }
}
