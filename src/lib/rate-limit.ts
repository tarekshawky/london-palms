import "server-only";

const hits = new Map<string, { n: number; reset: number }>();

/** Returns true while `key` is within `max` calls per window. In-memory, per server process. */
export function allow(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  return ++h.n <= max;
}

export const clearLimit = (key: string) => hits.delete(key);
