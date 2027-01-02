import { NextResponse } from "next/server";
import { isCronRequest } from "@/lib/cron-auth";
import { supabase } from "@/lib/supabase/client";

/**
 * Daily keep-alive, called by a Vercel Schedule (see vercel.json).
 *
 * Supabase pauses free-tier projects after ~7 days without database activity.
 * The weekly GitHub Action used to cover this, but GitHub disables scheduled
 * workflows after 60 days without commits — which is exactly how the project
 * ended up paused. Vercel Schedules don't expire, so this pings the database daily.
 *
 * Requires CRON_SECRET, so it can't be used as a free way to hammer the database.
 */
export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase.from("anime").select("anilist_id").limit(1);
  if (error) {
    console.error("keepalive: supabase query failed", error.message);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
