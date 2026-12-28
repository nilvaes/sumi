/** Data can be behind by several episodes; each round moves on to newer data. */
const MAX_ROUNDS = 3;
/**
 * Longest a page waits for newer data in total. When AniList rate-limits us it can
 * ask for a pause of up to a minute; the older data is good enough until then.
 */
const MAX_WAIT_MS = 2500;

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
 * If the refetch fails or takes too long, the older data is returned.
 */
export async function withCurrentEpisodes<T>(
  load: (version?: number) => Promise<T>,
  airingTimes: (data: T) => AiringTimes,
  nowMs = Date.now(),
): Promise<T> {
  const nowSec = Math.floor(nowMs / 1000);
  let data = await load();
  let version = 0;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), MAX_WAIT_MS);
  });

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const passed = latestPassed(airingTimes(data), nowSec);
    // Nothing aired, or AniList itself hasn't moved on to the next episode yet.
    if (passed <= version) break;
    version = passed;
    try {
      const newer = await Promise.race([load(version), timeout]);
      if (newer === null) break;
      data = newer;
    } catch {
      break;
    }
  }
  clearTimeout(timer);
  return data;
}
