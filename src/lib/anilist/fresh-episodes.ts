/** Data can be behind by several episodes; each round moves on to newer data. */
const MAX_ROUNDS = 3;

type AiringTimes = (number | null | undefined)[];

/** Latest air time (unix seconds) that has already passed, or 0. */
function latestPassed(times: AiringTimes, nowSec: number): number {
  let latest = 0;
  for (const t of times) if (t && t <= nowSec && t > latest) latest = t;
  return latest;
}

/**
 * Refetch cached AniList data whose "next episode" has already aired.
 *
 * The data cache is stale-while-revalidate: a page nobody opened for a week is
 * first served week-old data, which named an episode that aired long ago. When
 * that happens we load again under a cache key that includes the passed air time,
 * so the refetch runs once per aired episode, not on every visit.
 *
 * If the refetch fails (AniList down) the older data is still returned.
 */
export async function withCurrentEpisodes<T>(
  load: (version?: number) => Promise<T>,
  airingTimes: (data: T) => AiringTimes,
  nowMs = Date.now(),
): Promise<T> {
  const nowSec = Math.floor(nowMs / 1000);
  let data = await load();
  let version = 0;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const passed = latestPassed(airingTimes(data), nowSec);
    // Nothing aired, or AniList itself hasn't moved on to the next episode yet.
    if (passed <= version) break;
    version = passed;
    try {
      data = await load(version);
    } catch {
      break;
    }
  }
  return data;
}
