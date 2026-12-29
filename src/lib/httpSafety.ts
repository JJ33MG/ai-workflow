// What every answer of the server carries, and what a stranger may read when something breaks (review, 29 Dec).
import type { ErrorRequestHandler, Request, RequestHandler } from "express";

/** The dashboard holds the admin token in the browser: only its own scripts run there, also when a text from outside slips in. */
export const DASHBOARD_CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' https: data: blob:", "media-src 'self' https: blob:", "connect-src 'self' blob: data:", "worker-src 'self' blob:",
  "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'",
].join("; ");

/** Basic headers on everything; a route may still set its own stricter ones (the Crash Explainer pages do). */
export function securityHeaders(): RequestHandler {
  return (req, res, next) => {
    res.set({ "x-content-type-options": "nosniff", "x-frame-options": "SAMEORIGIN", "referrer-policy": "strict-origin-when-cross-origin" });
    // The OAuth pages carry a code or the token in their address: that address never goes along to another site.
    if (/^\/auth\//i.test(req.path)) res.set("referrer-policy", "no-referrer");
    // 30 days, this host only: long enough to help, short enough to undo.
    if (String(req.headers["x-forwarded-proto"] ?? "").split(",")[0].trim() === "https") res.set("strict-transport-security", "max-age=2592000");
    if (/^\/dashboard(\/|$)/i.test(req.path)) res.set("content-security-policy", DASHBOARD_CSP);
    next();
  };
}

/** The last error handler: the sender's own mistake is said (4xx); what broke inside only to the admin and the log. */
export function errorAnswer(isAdmin: (req: Request) => boolean): ErrorRequestHandler {
  return (err: Error & { status?: number }, req, res, next) => {
    if (res.headersSent) { next(err); return; }
    if (err.status && err.status >= 400 && err.status < 500) { res.status(err.status).json({ error: err.message }); return; }
    console.error("[http]", err);
    res.status(500).json({ error: isAdmin(req) ? err.message : "Something went wrong on our side. Please try again, or e-mail us." });
  };
}
