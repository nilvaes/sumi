import { afterEach, describe, expect, it, vi } from "vitest";
import { isCronRequest } from "./cron-auth";

const request = (authorization?: string) =>
  new Request("https://sumi.test/api/sync", {
    headers: authorization ? { authorization } : {},
  });

describe("isCronRequest", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("accepts only the exact secret", () => {
    vi.stubEnv("CRON_SECRET", "test-secret");
    expect(isCronRequest(request("Bearer test-secret"))).toBe(true);
    expect(isCronRequest(request("Bearer test-secreT"))).toBe(false);
    expect(isCronRequest(request("test-secret"))).toBe(false);
    expect(isCronRequest(request())).toBe(false);
  });

  it("refuses everything when no secret is configured", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(isCronRequest(request("Bearer "))).toBe(false);
    expect(isCronRequest(request("Bearer undefined"))).toBe(false);
  });
});
