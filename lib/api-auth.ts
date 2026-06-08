// ────────────────────────────────────────────────────────────
//  Shared API auth helper
//  Uses constant-time comparison to prevent timing attacks.
// ────────────────────────────────────────────────────────────

import { timingSafeEqual } from "crypto";

/**
 * Constant-time string comparison to prevent timing attacks.
 */
function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return timingSafeEqual(bufA, bufB);
}

/**
 * Check the x-ai-proxy-token header against AI_PROXY_TOKEN env var.
 * Returns true if authorized.
 */
export function checkAuth(req: {
  headers: { get(name: string): string | null };
}): boolean {
  const expected = process.env.AI_PROXY_TOKEN;
  if (!expected) return false;
  const got = req.headers.get("x-ai-proxy-token");
  if (!got) return false;
  return constantTimeCompare(got, expected);
}
