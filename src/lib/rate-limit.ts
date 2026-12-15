/**
 * A simple cap on chat requests, so a public deploy can't run up the OpenUI bill.
 * Counts live in the server's memory: each server instance counts on its own, and counts
 * reset when it restarts. Good enough for a demo; use a shared store (Redis, KV) for more.
 */
import { envOr } from "@/lib/env";

const HOUR = 60 * 60 * 1000;
const perVisitor = Number(envOr("RATE_LIMIT_PER_VISITOR_PER_HOUR", "30"));
const overall = Number(envOr("RATE_LIMIT_TOTAL_PER_HOUR", "600"));

const hits = new Map<string, number[]>();

function recent(key: string, now: number) {
  const list = (hits.get(key) ?? []).filter((t) => now - t < HOUR);
  hits.set(key, list);
  return list;
}

/** Records a request and says whether it's allowed; when not, how long until it is. */
export function takeRequest(visitorId: string): { ok: true } | { ok: false; retryMinutes: number; reason: string } {
  const now = Date.now();
  const mine = recent(`v:${visitorId}`, now);
  const all = recent("all", now);
  if (mine.length >= perVisitor) {
    return { ok: false, retryMinutes: Math.ceil((HOUR - (now - mine[0])) / 60000), reason: "visitor" };
  }
  if (all.length >= overall) {
    return { ok: false, retryMinutes: Math.ceil((HOUR - (now - all[0])) / 60000), reason: "site" };
  }
  mine.push(now);
  all.push(now);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length) hits.delete(k);
  return { ok: true };
}
