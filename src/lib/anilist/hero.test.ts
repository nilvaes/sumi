import { describe, expect, it } from "vitest";
import { heroStartedAfter } from "./hero";

describe("heroStartedAfter", () => {
  it("still includes the autumn season on New Year's Day", () => {
    expect(heroStartedAfter(new Date("2027-01-01T00:00:00Z"))).toBe(20260700);
  });

  it("goes back six months within a year", () => {
    expect(heroStartedAfter(new Date("2026-12-28T12:00:00Z"))).toBe(20260600);
    expect(heroStartedAfter(new Date("2026-07-31T23:59:59Z"))).toBe(20260100);
  });

  it("stays the same for a whole month so the query stays cached", () => {
    expect(heroStartedAfter(new Date("2027-03-01T00:00:00Z"))).toBe(
      heroStartedAfter(new Date("2027-03-31T23:00:00Z")),
    );
  });
});
