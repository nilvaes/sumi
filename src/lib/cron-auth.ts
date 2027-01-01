import { timingSafeEqual } from "node:crypto";

/**
 * True when the request comes from a Vercel Schedule (see vercel.json).
 *
 * Vercel sends `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is set in
 * the project's env vars. Without a configured secret nothing is authorized.
 */
export function isCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
