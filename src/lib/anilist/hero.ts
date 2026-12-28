const HERO_WINDOW_MONTHS = 6;

/**
 * Earliest start date for hero shows, as an AniList FuzzyDateInt (YYYYMMDD).
 *
 * A rolling window rather than "this calendar year": a year filter leaves almost
 * nothing to show in the first days of January, before the winter shows premiere.
 * Aligned to the start of a month so the query (and its cache entry) only changes
 * once a month.
 */
export function heroStartedAfter(now = new Date()): number {
  const from = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - HERO_WINDOW_MONTHS, 1),
  );
  // Day 00 with `startDate_greater` includes the whole month.
  return from.getUTCFullYear() * 10_000 + (from.getUTCMonth() + 1) * 100;
}
