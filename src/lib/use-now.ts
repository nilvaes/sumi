"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 60_000;

/**
 * One clock shared by every countdown on the page. The server snapshot is null so
 * server (UTC) and client (visitor's timezone) agree during hydration; ticks once
 * a minute so countdowns stay fresh.
 */
const clock = (() => {
  let now = Date.now();
  let timer: ReturnType<typeof setInterval> | null = null;
  const listeners = new Set<() => void>();
  return {
    subscribe(onChange: () => void) {
      listeners.add(onChange);
      if (timer === null) {
        // The clock stands still while nothing is subscribed, so catch up first.
        now = Date.now();
        timer = setInterval(() => {
          now = Date.now();
          listeners.forEach((l) => l());
        }, TICK_MS);
      }
      return () => {
        listeners.delete(onChange);
        if (listeners.size === 0 && timer !== null) {
          clearInterval(timer);
          timer = null;
        }
      };
    },
    getSnapshot: () => now,
    getServerSnapshot: () => null,
  };
})();

/** Current time in ms, or null while rendering on the server / hydrating. */
export function useNow(): number | null {
  return useSyncExternalStore(
    clock.subscribe,
    clock.getSnapshot,
    clock.getServerSnapshot,
  );
}
