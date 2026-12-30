// The free nightly SEO evidence of a business's own site (lib/siteMarketing.ts): robots.txt, the sitemap and a capped
// sample of pages, and its public store listings. Never a new account or key. Every request stays on the business's own
// host: redirects are followed by hand (redirect: "manual") and only to the same host, every response has a timeout and
// a byte cap. Errors become results, never throws. The network is injected (fetchFn), so tests never go online.
import type { SiteDef } from "../businesses.js";
import {
  type Broken, type Issue, type ListingAudit, type PageAudit, type PageFacts, auditListing, auditPage, extractPage, markDuplicates, parseRobots, parseSitemap,
  resolveSameSite, needsHreflang, samplePages, sameSite,
} from "./siteAudit.js";

export interface FetchResult {
  ok: boolean; status: number; finalUrl: string; body: string; bytes: number; truncated: boolean; redirects: number; offHost?: string; error?: string;
}
export interface FetchOpts { host: string; fetchFn?: typeof fetch; timeoutMs?: number; maxBytes?: number; maxRedirects?: number; method?: "GET" | "HEAD" }

const UA = "Mozilla/5.0 (compatible; SiteCheck/1.0; technical SEO check of our own site)";

async function readCapped(res: Response, max: number): Promise<{ body: string; bytes: number; truncated: boolean }> {
  if (!res.body || max <= 0) { await res.body?.cancel().catch(() => {}); return { body: "", bytes: 0, truncated: false }; }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0, truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (bytes + value.length > max) { chunks.push(value.slice(0, max - bytes)); bytes = max; truncated = true; await reader.cancel().catch(() => {}); break; }
    chunks.push(value);
    bytes += value.length;
  }
  const all = new Uint8Array(bytes);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }
  return { body: new TextDecoder().decode(all), bytes, truncated };
}

/** One request on the business's own host; redirects only to that host (max 3), a timeout and a byte cap. */
export async function guardedFetch(url: string, o: FetchOpts): Promise<FetchResult> {
  const fail = (status: number, error: string, extra: Partial<FetchResult> = {}): FetchResult => ({ ok: false, status, finalUrl: url, body: "", bytes: 0, truncated: false, redirects: 0, error, ...extra });
  if (!sameSite(url, o.host)) return fail(0, "andere host");
  const f = o.fetchFn ?? fetch;
  const max = o.maxRedirects ?? 3;
  let current = url;
  let redirects = 0;
  for (;;) {
    let res: Response;
    try {
      res = await f(current, { method: o.method ?? "GET", redirect: "manual", signal: AbortSignal.timeout(o.timeoutMs ?? 15_000), headers: { "User-Agent": UA, Accept: "text/html,application/xml,application/json,text/plain;q=0.9,*/*;q=0.5" } });
    } catch (err) {
      return fail(0, (err as Error).message.slice(0, 120), { finalUrl: current, redirects });
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      await res.body?.cancel().catch(() => {});
      const loc = res.headers.get("location")!;
      const next = resolveSameSite(current, loc, o.host);
      if (!next) {
        let off = loc;
        try { off = new URL(loc, current).toString(); } catch { /* keep as given */ }
        return fail(res.status, "doorverwijzing naar een andere host", { finalUrl: current, redirects, offHost: off });
      }
      if (++redirects > max) return fail(res.status, "te veel doorverwijzingen", { finalUrl: current, redirects });
      current = next;
      continue;
    }
    const body = o.method === "HEAD" ? { body: "", bytes: 0, truncated: false } : await readCapped(res, o.maxBytes ?? 1_500_000);
    return { ok: res.status >= 200 && res.status < 300, status: res.status, finalUrl: current, redirects, ...body };
  }
}

export interface CrawlResult { pages: PageAudit[]; sitemapPages: number | null; siteIssues: Issue[]; broken: Broken[]; linksChecked: number }
export interface CrawlOpts { fetchFn?: typeof fetch; maxPages?: number; maxLinkChecks?: number; timeoutMs?: number }

const issue = (code: string, detail?: string): Issue => ({ code, severity: code === "robots-blocks-all" ? "high" : "medium", ...(detail ? { detail } : {}) });
const stripHash = (u: string) => { try { const x = new URL(u); x.hash = ""; return x.toString(); } catch { return u; } };

/**
 * One night's check of a website: robots.txt, the sitemap(s) (max 5 files), a stable sample of pages (or, without a
 * sitemap, the pages reached from the home page), then up to `maxLinkChecks` internal links checked for 4xx/5xx.
 */
export async function crawlSite(site: SiteDef, o: CrawlOpts = {}): Promise<CrawlResult> {
  const maxPages = o.maxPages ?? 25;
  const first = new URL(site.pages?.[0] ?? site.url);
  const host = first.hostname;
  const origin = first.origin;
  const home = `${origin}/`;
  const base = { host, fetchFn: o.fetchFn, timeoutMs: o.timeoutMs ?? 15_000 };
  const siteIssues: Issue[] = [];
  let sitemapPages: number | null = null;
  const fetched = new Map<string, { res: FetchResult; facts: PageFacts | null }>();
  const broken: Broken[] = [];

  const getPage = async (u: string) => {
    const res = await guardedFetch(u, { ...base, maxBytes: 1_500_000 });
    const facts = res.ok ? extractPage(res.body, res.finalUrl === u ? u : res.finalUrl) : null;
    if (facts) facts.url = u;
    fetched.set(u, { res, facts });
    return { res, facts };
  };

  let order: string[] = [];
  if (site.pages?.length) {
    order = site.pages.filter((p) => sameSite(p, host)).slice(0, maxPages);
    for (const u of order) await getPage(u);
  } else {
    const robots = await guardedFetch(`${origin}/robots.txt`, { ...base, maxBytes: 200_000 });
    const rules = robots.ok ? parseRobots(robots.body) : { sitemaps: [], blocksAll: false };
    if (!robots.ok) siteIssues.push(issue("robots-missing"));
    if (rules.blocksAll) siteIssues.push(issue("robots-blocks-all"));
    const queue = (rules.sitemaps.filter((s) => sameSite(s, host)).length ? rules.sitemaps.filter((s) => sameSite(s, host)) : [`${origin}/sitemap.xml`]);
    const urls: string[] = [];
    let files = 0, anyOk = false;
    while (queue.length && files < 5) {
      const sm = await guardedFetch(queue.shift()!, { ...base, maxBytes: 5_000_000, timeoutMs: o.timeoutMs ?? 30_000 });
      files++;
      if (!sm.ok) continue;
      anyOk = true;
      const p = parseSitemap(sm.body);
      urls.push(...p.urls.filter((u) => sameSite(u, host)));
      queue.push(...p.sitemaps.filter((u) => sameSite(u, host)));
    }
    const uniq = [...new Set(urls)];
    if (!anyOk || !uniq.length) siteIssues.push(issue("sitemap-missing"));
    else sitemapPages = uniq.length;

    if (uniq.length) {
      order = samplePages(uniq, { home, moneyPaths: site.moneyPaths ?? [], max: maxPages });
      for (const u of order) await getPage(u);
    } else {
      // No sitemap: the pages a visitor reaches from the home page, breadth first; a dead link is broken, not a page.
      // Query variants (?package=…) are the same page; a noindex page is hidden on purpose and left out.
      const todo = [home];
      const from = new Map<string, string>();
      const pageKey = (u: string) => { try { const x = new URL(u); return x.origin + x.pathname; } catch { return u; } };
      const seen = new Set(todo.map(pageKey));
      while (todo.length && order.length < maxPages) {
        const u = todo.shift()!;
        const { res, facts } = await getPage(u);
        if (!res.ok) { if (u !== home && res.status >= 400) broken.push({ url: u, status: res.status, from: from.get(u) ?? home }); if (u !== home) continue; }
        if (facts?.noindex && u !== home) continue;
        order.push(u);
        for (const l of facts?.internalLinks ?? []) {
          const k = stripHash(l);
          if (seen.has(pageKey(k))) continue;
          seen.add(pageKey(k));
          from.set(k, u);
          todo.push(k);
        }
      }
    }
  }

  const translated = needsHreflang([...fetched].map(([url, x]) => ({ url, alternates: x.facts?.alternates ?? [] })), home);
  const pages = markDuplicates(order.map((u) => {
    const x = fetched.get(u)!;
    return auditPage(x.facts ?? extractPage("", u), { status: x.res.status, bytes: x.res.bytes, moneyPaths: site.moneyPaths ?? [], multilingual: translated(u) });
  }));

  // Internal links of the audited pages that were not fetched yet: checked with HEAD (GET when HEAD is not allowed).
  const toCheck: { url: string; from: string }[] = [];
  const known = new Set([...fetched.keys()].map(stripHash));
  for (const u of order) for (const l of fetched.get(u)?.facts?.internalLinks ?? []) {
    const k = stripHash(l);
    if (known.has(k)) continue;
    known.add(k);
    toCheck.push({ url: k, from: u });
  }
  let linksChecked = 0;
  for (const t of toCheck.slice(0, o.maxLinkChecks ?? 40)) {
    let r = await guardedFetch(t.url, { ...base, method: "HEAD" });
    if (r.status === 405 || r.status === 501) r = await guardedFetch(t.url, { ...base, maxBytes: 1000 });
    linksChecked++;
    if (r.status >= 400) broken.push({ url: t.url, status: r.status, from: t.from });
  }
  return { pages, sitemapPages, siteIssues, broken, linksChecked };
}

// ---------- store listings (the Datawinkel: our public Actors) ----------

export interface ListingInfo { slug: string; url: string; title: string; description: string; priced: boolean; users30d: number | null; runs: number | null; isPublic: boolean }

/** Each Actor's public record from Apify's public API (no key): only public ones are kept. */
export async function fetchListings(owner: string, slugs: string[], o: { fetchFn?: typeof fetch; timeoutMs?: number } = {}): Promise<{ listings: ListingInfo[]; errors: string[] }> {
  const listings: ListingInfo[] = [];
  const errors: string[] = [];
  if (!/^[a-z0-9][a-z0-9_.-]{0,60}$/i.test(owner)) return { listings, errors: ["ongeldige eigenaar"] };
  for (const slug of slugs.filter((s) => /^[a-z0-9][a-z0-9-]{1,60}$/.test(s))) {
    const r = await guardedFetch(`https://api.apify.com/v2/acts/${owner}~${slug}`, { host: "api.apify.com", fetchFn: o.fetchFn, timeoutMs: o.timeoutMs ?? 15_000, maxBytes: 500_000 });
    if (r.status === 404) continue;
    if (!r.ok) { errors.push(`${slug}: ${r.error ?? `status ${r.status}`}`); continue; }
    try {
      const d = (JSON.parse(r.body) as { data?: Record<string, unknown> }).data ?? {};
      if (d.isPublic !== true) continue;
      const stats = (d.stats ?? {}) as Record<string, unknown>;
      const num = (v: unknown) => (typeof v === "number" ? v : null);
      listings.push({
        slug, url: `https://apify.com/${owner}/${slug}`, title: String(d.title ?? ""), description: String(d.description ?? ""),
        priced: Array.isArray(d.pricingInfos) && d.pricingInfos.length > 0, users30d: num(stats.totalUsers30Days), runs: num(stats.totalRuns), isPublic: true,
      });
    } catch { errors.push(`${slug}: geen JSON`); }
  }
  return { listings, errors };
}

/** The listings audited with the strategy's keywords; the README is our own uploaded one. */
export function auditListings(listings: ListingInfo[], readmeOf: (slug: string) => string | null, keywords: string[]): ListingAudit[] {
  return listings.map((l) => auditListing({ url: l.url, title: l.title, description: l.description, readme: readmeOf(l.slug), priced: l.priced }, keywords));
}
