import { update } from "@/lib/all";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const PAUSE = 12e5;
let failedAt = 0;

/** Vercel's cron calls this once a day. Calling it again does nothing until the next day. */
export async function GET() {
  if (Date.now() - failedAt < PAUSE) return Response.json({ ok: false, wait: true }, { status: 503 });
  try {
    return Response.json({ ok: true, done: await update() });
  } catch (e) {
    failedAt = Date.now();
    console.error("Weekly update failed", e);
    return Response.json({ ok: false }, { status: 502 });
  }
}
