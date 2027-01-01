import { NextResponse } from "next/server";
import { isCronRequest } from "@/lib/cron-auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { runGapSync } from "@/lib/sync/gaps";

/** Normally a few seconds; leaves room for a long catch-up or AniList's 429 waits. */
export const maxDuration = 300;

/**
 * Weekly catalog top-up, called by a Vercel Schedule (see vercel.json).
 *
 * This used to run only as a GitHub Action, but GitHub disables scheduled
 * workflows after 60 days without commits. Vercel Schedules don't expire.
 *
 * Needs CRON_SECRET and SUPABASE_SERVICE_ROLE_KEY. Safe to run more than once.
 */
export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runGapSync(getSupabaseAdmin());
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[sync] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
