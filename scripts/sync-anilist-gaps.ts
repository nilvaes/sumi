/**
 * Runs the weekly AniList top-up by hand (production runs it from the Vercel
 * Schedule at /api/sync). See src/lib/sync/gaps.ts for what it does.
 *
 *   npm run sync:gaps              apply changes
 *   npm run sync:gaps -- --dry-run report what would change, write nothing
 */
import { createClient } from "@supabase/supabase-js";
import { runGapSync } from "@/lib/sync/gaps";

const DRY_RUN = process.argv.includes("--dry-run");

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
// A dry run only reads (the anime table is publicly readable).
const KEY = DRY_RUN
  ? (process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  : process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. " +
      "Run via `npm run sync:gaps` (loads .env.local).",
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, KEY, {
  auth: { persistSession: false },
});

async function main() {
  console.time("sync:gaps");
  if (DRY_RUN) console.log("Dry run: nothing will be written.\n");
  const { requests } = await runGapSync(supabase, { dryRun: DRY_RUN });
  console.log(`\nDone. ${requests} AniList request(s).`);
  console.timeEnd("sync:gaps");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
