"use client";

import { formatCountdown } from "@/lib/utils/format";
import { useNow } from "@/lib/use-now";

/**
 * Live time left until an episode airs, e.g. "2d 4h".
 *
 * Counts down from the air time in the browser. AniList's `timeUntilAiring` is
 * only right at the moment of the request, and our responses are cached.
 */
export function AiringCountdown({
  airingAt,
  prefix = "",
  aired = "Aired",
}: {
  /** Unix seconds. */
  airingAt: number;
  /** Text before the remaining time, e.g. "in ". */
  prefix?: string;
  /** Shown instead once the episode has aired. */
  aired?: string;
}) {
  const now = useNow();
  if (now === null) return null;
  const seconds = airingAt - Math.floor(now / 1000);
  return <>{seconds > 0 ? `${prefix}${formatCountdown(seconds)}` : aired}</>;
}
