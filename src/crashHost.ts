// crashexplainer.com (Jarne, 15 Dec): the public domain of Crash Explainer is served by the Brain itself. On that host
// only the Crash Explainer pages, their assets, the order/unsubscribe routes and the demo videos are reachable; the
// dashboard and the admin API never are. www. redirects to the bare domain. Other hosts are untouched.
import type { Request, RequestHandler } from "express";

export const CRASH_HOSTS = (process.env.CRASH_SITE_HOSTS ?? "crashexplainer.com")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

const SHORT: Record<string, string> = {
  "/": "/crash-explainer",
  "/terms": "/crash-explainer/terms",
  "/confidentiality": "/crash-explainer/confidentiality",
  "/privacy": "/crash-explainer/privacy",
  // The demonstrative evidence guide (SEO proposal mkt-crash-explainer~74704c8f, Jarne approved 16 Dec).
  "/demonstrative-evidence-accident-animation": "/crash-explainer/demonstrative-evidence-accident-animation",
  // The process page (proposal mkt-crash-explainer~cf17b8cf, Jarne approved 21 Dec).
  "/how-it-works": "/crash-explainer/how-it-works",
  // The truck page (proposal mkt-crash-explainer~68d1cebe), up since the first truck demo of 30 Dec.
  "/truck-accident-animation": "/crash-explainer/truck-accident-animation",
  "/motorcycle-accident-animation": "/crash-explainer/motorcycle-accident-animation",
  // 29 Dec: the page the first mail links to; noindex and not in the sitemap.
  "/demo": "/crash-explainer/demo",
  "/demo/truck": "/crash-explainer/demo/truck",
  "/demo/motorcycle": "/crash-explainer/demo/motorcycle",
};
/** The indexable pages, in the sitemap; the legal pages are noindex (15 Dec SEO check). */
export const SITEMAP_PATHS = ["/", "/demonstrative-evidence-accident-animation", "/how-it-works", "/truck-accident-animation", "/motorcycle-accident-animation"];
/**
 * The day each page's own text last changed (proposal mkt-crash-explainer~d1d19cf5: a lastmod per page). Set it by hand
 * when a page changes, never to "today" on every request: search engines ignore a lastmod that is not true.
 */
export const PAGE_CHANGED: Record<string, string> = {
  "/": "2027-01-01",
  "/demonstrative-evidence-accident-animation": "2026-12-31",
  "/how-it-works": "2026-12-31",
  "/product-failure-exhibits": "2026-12-29",
  "/truck-accident-animation": "2026-12-31",
  "/motorcycle-accident-animation": "2027-01-02",
};
/** The sitemap of these pages on this host. */
export function crashSitemap(host: string, paths: string[] = SITEMAP_PATHS): string {
  const urls = paths.map((p) => `<url><loc>https://${host}${p}</loc>${PAGE_CHANGED[p] ? `<lastmod>${PAGE_CHANGED[p]}</lastmod>` : ""}</url>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`;
}

const bareHost = (h: string) => h.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
/**
 * Which of our customer hosts (or its www.) this request is for, or null. Both the Host header and every forwarded host
 * count (review, 29 Dec): a header a visitor adds can close the dashboard's host, never open it on a customer's.
 */
export function customerHostOf(req: Pick<Request, "headers">, set: ReadonlySet<string>): string | null {
  const names = [req.headers["x-forwarded-host"], req.headers.host].flat().flatMap((h) => String(h ?? "").split(",")).map(bareHost);
  return names.find((h) => set.has(h) || (h.startsWith("www.") && set.has(h.slice(4)))) ?? null;
}

export function crashHost(hosts: string[] = CRASH_HOSTS): RequestHandler {
  const set = new Set(hosts);
  return (req, res, next) => {
    const host = customerHostOf(req, set);
    if (!host) return next();
    if (!set.has(host)) {
      res.redirect(301, `https://${host.slice(4)}${req.originalUrl}`);
      return;
    }
    const [path, query = ""] = req.url.split("?");
    const mapped = SHORT[path.replace(/\/+$/, "") || "/"];
    if (mapped) {
      req.url = mapped + (query ? `?${query}` : "");
      return next();
    }
    if (path === "/robots.txt") {
      res.type("text/plain").send(`User-agent: *\nAllow: /\nSitemap: https://${host}/sitemap.xml\n`);
      return;
    }
    if (path === "/sitemap.xml") {
      res.type("application/xml").send(crashSitemap(host));
      return;
    }
    if (path === "/crash-explainer" || path.startsWith("/crash-explainer/") || path.startsWith("/files/videos/")) return next();
    res.status(404).type("text/plain").send("Not found");
  };
}
