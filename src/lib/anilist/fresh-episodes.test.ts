import { describe, expect, it, vi } from "vitest";
import { withCurrentEpisodes } from "./fresh-episodes";

const NOW = 1_000_000;
const times = (d: { next: number | null }) => [d.next];

describe("withCurrentEpisodes", () => {
  it("doesn't refetch while the next episode is still ahead", async () => {
    const load = vi.fn(async () => ({ next: NOW + 60 }));
    await withCurrentEpisodes(load, times, NOW * 1000);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("doesn't refetch when no episode is scheduled", async () => {
    const load = vi.fn(async () => ({ next: null }));
    await withCurrentEpisodes(load, times, NOW * 1000);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("refetches under a new version once the episode has aired", async () => {
    const load = vi.fn(async (v?: number) => ({ next: v ? NOW + 500 : NOW - 500 }));
    const data = await withCurrentEpisodes(load, times, NOW * 1000);
    expect(data.next).toBe(NOW + 500);
    expect(load.mock.calls).toEqual([[], [NOW - 500]]);
  });

  it("keeps going when the refetched copy is itself old", async () => {
    const old: Record<number, number> = { 0: NOW - 900, [NOW - 900]: NOW - 300, [NOW - 300]: NOW + 300 };
    const data = await withCurrentEpisodes(
      async (v = 0) => ({ next: old[v]! }),
      times,
      NOW * 1000,
    );
    expect(data.next).toBe(NOW + 300);
  });

  it("stops when AniList hasn't updated yet", async () => {
    const load = vi.fn(async () => ({ next: NOW - 5 }));
    await withCurrentEpisodes(load, times, NOW * 1000);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("falls back to the older data when the refetch fails", async () => {
    const data = await withCurrentEpisodes(
      async (v?: number) => {
        if (v) throw new Error("AniList down");
        return { next: NOW - 5 };
      },
      times,
      NOW * 1000,
    );
    expect(data.next).toBe(NOW - 5);
  });

  it("doesn't keep the page waiting when the refetch hangs", async () => {
    vi.useFakeTimers();
    try {
      const pending = withCurrentEpisodes(
        (v?: number) =>
          v ? new Promise<{ next: number }>(() => {}) : Promise.resolve({ next: NOW - 5 }),
        times,
        NOW * 1000,
      );
      await vi.advanceTimersByTimeAsync(2500);
      expect((await pending).next).toBe(NOW - 5);
    } finally {
      vi.useRealTimers();
    }
  });
});
