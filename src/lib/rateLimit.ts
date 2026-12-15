// Small in-memory limit per visitor for the public forms (15 Dec review). One process serves the site, so memory is enough;
// a restart only resets the counters.
import type { Request, RequestHandler } from "express";

export interface Limiter { (key: string): boolean; size: () => number }

/** At most `max` hits per `windowMs` per key. `cap` bounds the memory: the oldest keys go first. */
export function rateLimiter(max: number, windowMs: number, now: () => number = Date.now, cap = 5000): Limiter {
  const hits = new Map<string, number[]>();
  const allow = ((key: string) => {
    const t = now();
    const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
    hits.delete(key); // re-insert so the map stays ordered by last use
    if (recent.length >= max) { hits.set(key, recent); return false; }
    recent.push(t);
    hits.set(key, recent);
    while (hits.size > cap) hits.delete(hits.keys().next().value as string);
    return true;
  }) as Limiter;
  allow.size = () => hits.size;
  return allow;
}

/** The visitor's address as the hosting edge reports it: X-Real-IP, else the LAST X-Forwarded-For hop (the edge's own). */
export function clientIp(req: Pick<Request, "headers" | "socket">): string {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const real = one(req.headers["x-real-ip"]).trim();
  if (real) return real;
  const hops = one(req.headers["x-forwarded-for"]).split(",").map((x) => x.trim()).filter(Boolean);
  return hops.at(-1) ?? req.socket?.remoteAddress ?? "unknown";
}

/** Express middleware: 429 once a visitor passes `max` requests per window on this form. */
export function perVisitor(name: string, max: number, windowMs: number): RequestHandler {
  const allow = rateLimiter(max, windowMs);
  return (req, res, next) => {
    if (allow(`${name}:${clientIp(req)}`)) { next(); return; }
    res.status(429).type("text").send("Too many requests from your connection. Please try again in an hour, or e-mail us.");
  };
}

/**
 * JSON parsing with two limits (15 Dec review: 30 MB used to be parsed for anyone, before the login check): megabytes only
 * for a logged-in admin on the routes that take attachments, 1 MB for everything else.
 */
export function jsonBodies(o: { big: RegExp[]; isAdmin: (req: Request) => boolean; bigLimit?: string; smallLimit?: string }): RequestHandler {
  let big: RequestHandler | undefined, small: RequestHandler | undefined;
  return (req, res, next) => {
    void import("express").then(({ default: express }) => {
      big ??= express.json({ limit: o.bigLimit ?? "30mb" });
      small ??= express.json({ limit: o.smallLimit ?? "1mb" });
      (o.big.some((r) => r.test(req.path)) && o.isAdmin(req) ? big : small)(req, res, next);
    }, next);
  };
}
