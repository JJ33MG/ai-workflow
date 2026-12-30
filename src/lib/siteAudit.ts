// Technical SEO of a business's own site or store listing (Jarne, 15 Dec: "altijd de SEO blijven upgraden op een zo goed
// mogelijke manier"), the free evidence of the marketing & SEO strategist (lib/siteMarketing.ts). Pure: sitemap and
// robots parsing, the same-host guard, the facts of one HTML page read with small regular expressions (no DOM), a score
// per page with its issues, a store-listing check, the site summary and its KPIs. No database, no network.

export type Severity = "high" | "medium" | "low";
export interface Issue { code: string; severity: Severity; detail?: string }

/** Dutch labels for the dashboard and the prompts' context. */
export const ISSUE_NL: Record<string, string> = {
  "http-error": "pagina geeft een foutcode",
  noindex: "noindex: Google mag de pagina niet tonen",
  "title-missing": "geen <title>",
  "title-short": "titel te kort (< 20 tekens)",
  "title-long": "titel te lang (> 65 tekens, Google knipt af)",
  "title-duplicate": "zelfde titel als een andere pagina",
  "description-missing": "geen meta description",
  "description-short": "meta description te kort (< 70 tekens)",
  "description-long": "meta description te lang (> 160 tekens)",
  "description-duplicate": "zelfde meta description als een andere pagina",
  "h1-missing": "geen h1 in de HTML",
  "h1-multiple": "meer dan één h1",
  "canonical-missing": "geen canonical",
  "canonical-other-host": "canonical wijst naar een andere host",
  "lang-missing": "geen lang-attribuut op <html>",
  "hreflang-missing": "geen hreflang terwijl de site meertalig is",
  "viewport-missing": "geen viewport (mobiel)",
  "jsonld-missing": "geen gestructureerde data (JSON-LD)",
  "jsonld-invalid": "JSON-LD is geen geldige JSON",
  "thin-html": "bijna geen tekst in de HTML (< 100 woorden; zoekmachines en AI-crawlers zien een lege pagina)",
  "no-money-link": "geen interne link naar de planner of het bestelformulier",
  "img-alt-missing": "afbeeldingen zonder alt-tekst",
  heavy: "zware pagina (> 500 KB HTML)",
  "og-missing": "geen og:title (delen op sociale media)",
  "robots-missing": "geen robots.txt",
  "robots-blocks-all": "robots.txt verbiedt de hele site",
  "sitemap-missing": "geen sitemap",
  "broken-links": "kapotte interne links",
  "description-listing-long": "beschrijving te lang voor de Store (> 300 tekens)",
  "readme-missing": "geen README: de Store-pagina is leeg",
  "readme-keywords": "README mist zoekwoorden van de strategie",
  "readme-example": "README zonder voorbeeld van de uitvoer (JSON-blok)",
  "readme-usecases": "README zonder kop met use cases",
  "readme-ai-agents": "README zegt niet dat het werkt voor AI-agents (MCP)",
  "pricing-missing": "geen prijs getoond",
  "listing-missing": "geen publieke listing gevonden",
};

export const WEIGHT: Record<string, number> = {
  "http-error": 100, noindex: 30, "title-missing": 25, "title-short": 8, "title-long": 8, "title-duplicate": 8,
  "description-missing": 15, "description-short": 5, "description-long": 5, "description-duplicate": 5,
  "h1-missing": 10, "h1-multiple": 5, "canonical-missing": 8, "canonical-other-host": 10, "lang-missing": 3, "hreflang-missing": 5,
  "viewport-missing": 8, "jsonld-missing": 5, "jsonld-invalid": 8, "thin-html": 12, "no-money-link": 5, "img-alt-missing": 3, heavy: 5, "og-missing": 2,
  "description-listing-long": 5, "readme-missing": 30, "readme-keywords": 8, "readme-example": 8, "readme-usecases": 5, "readme-ai-agents": 3, "pricing-missing": 15,
};
const SEVERITY = (code: string): Severity => ((WEIGHT[code] ?? 5) >= 15 ? "high" : (WEIGHT[code] ?? 5) >= 8 ? "medium" : "low");
const issue = (code: string, detail?: string): Issue => ({ code, severity: SEVERITY(code), ...(detail ? { detail } : {}) });

/** The basics every page needs; a page is "ok" when none of these is wrong. */
export const BASIC_CODES = new Set(["http-error", "noindex", "title-missing", "title-short", "title-long", "description-missing", "description-short", "description-long",
  "h1-missing", "h1-multiple", "canonical-missing", "canonical-other-host", "lang-missing", "viewport-missing"]);

// ---------- text helpers ----------

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
export function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (m, e: string) => {
    if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}
const clean = (s: string) => decode(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

/** Attributes of one tag (`<meta name="x" content="y">`), lower-case names, decoded values. */
export function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const inner = tag.replace(/^<\s*[a-zA-Z0-9-]+/, "").replace(/\/?>$/, "");
  for (const m of inner.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    const name = m[1].toLowerCase();
    if (!(name in out)) out[name] = decode(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return out;
}
const tags = (html: string, name: string) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) => attrs(m[0]));

// ---------- sitemap, robots, host guard ----------

/** <url><loc> pages and <sitemap><loc> child sitemaps, decoded, in order, without duplicates. */
export function parseSitemap(xml: string): { urls: string[]; sitemaps: string[] } {
  const locs = (block: string) => [...new Set([...xml.matchAll(new RegExp(`<${block}\\b[^>]*>([\\s\\S]*?)</${block}>`, "gi"))]
    .map((m) => /<loc>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/loc>/i.exec(m[1])?.[1]).filter((x): x is string => !!x).map((x) => decode(x.trim())).filter(Boolean))];
  return { urls: locs("url"), sitemaps: locs("sitemap") };
}

/** Sitemap lines, and whether the rules for every crawler disallow the whole site. */
export function parseRobots(txt: string): { sitemaps: string[]; blocksAll: boolean } {
  const sitemaps: string[] = [];
  let star = false, blocksAll = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const [k, v] = [m[1].toLowerCase(), m[2].trim()];
    if (k === "sitemap" && v) sitemaps.push(v);
    else if (k === "user-agent") star = v === "*";
    else if (k === "disallow" && star && v === "/") blocksAll = true;
  }
  return { sitemaps, blocksAll };
}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");

/** True only for http(s) URLs on the business's own host (with or without www). */
export function sameSite(url: string, host: string): boolean {
  try {
    const u = new URL(url);
    return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password && bare(u.hostname) === bare(host);
  } catch { return false; }
}

/** A redirect's target as an absolute URL, only when it stays on the same host; otherwise null. */
export function resolveSameSite(from: string, location: string | null | undefined, host: string): string | null {
  if (!location?.trim()) return null;
  try {
    const next = new URL(location.trim(), from).toString();
    return sameSite(next, host) ? next : null;
  } catch { return null; }
}

// ---------- one page ----------

export interface PageFacts {
  url: string; title: string | null; description: string | null; h1Count: number; h1: string | null; canonical: string | null; lang: string | null;
  hreflang: string[]; /** where those hreflang links go */ alternates: string[]; noindex: boolean; viewport: boolean; og: boolean; jsonLd: { count: number; valid: number };
  internalLinks: string[]; /** internal links with their fragment, for "#order"-style money paths */ fragments: string[]; externalLinks: number;
  images: number; imagesNoAlt: number; words: number;
}

/** The facts of one HTML page (only links on the page's own host count as internal). */
export function extractPage(html: string, url: string): PageFacts {
  const host = (() => { try { return new URL(url).hostname; } catch { return ""; } })();
  const head = /<head\b[\s\S]*?<\/head>/i.exec(html)?.[0] ?? html;
  const metas = tags(head, "meta");
  const meta = (k: string, v: string) => metas.find((m) => (m[k] ?? "").toLowerCase() === v);
  const links = tags(head, "link");
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const ld = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)];
  const valid = ld.filter((m) => { try { JSON.parse(m[1]); return true; } catch { return false; } }).length;
  const internal: string[] = [], fragments: string[] = [];
  let external = 0;
  for (const a of tags(html, "a")) {
    const href = (a.href ?? "").trim();
    if (!href || /^(mailto|tel|javascript|data):/i.test(href)) continue;
    let abs: URL;
    try { abs = new URL(href, url); } catch { continue; }
    if (!/^https?:$/.test(abs.protocol)) continue;
    if (sameSite(abs.toString(), host)) {
      fragments.push(abs.toString());
      abs.hash = "";
      const s = abs.toString();
      if (s !== url && !internal.includes(s)) internal.push(s);
    } else external++;
  }
  const imgs = tags(html, "img");
  const body = (/<body\b[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? "").replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ");
  const text = clean(body);
  const htmlTag = /<html\b[^>]*>/i.exec(html)?.[0];
  return {
    url,
    title: title ? clean(title[1]) || null : null,
    description: meta("name", "description")?.content?.trim() || null,
    h1Count: h1s.length,
    h1: h1s[0] ? clean(h1s[0][1]) || null : null,
    canonical: links.find((l) => (l.rel ?? "").toLowerCase().split(/\s+/).includes("canonical"))?.href?.trim() || null,
    lang: (htmlTag ? attrs(htmlTag).lang : "")?.trim() || null,
    hreflang: links.filter((l) => (l.rel ?? "").toLowerCase() === "alternate" && l.hreflang && l.hreflang !== "x-default").map((l) => l.hreflang),
    alternates: links.filter((l) => (l.rel ?? "").toLowerCase() === "alternate" && l.hreflang && l.href).flatMap((l) => { try { return [new URL(l.href, url).toString()]; } catch { return []; } }),
    noindex: metas.some((m) => /^(robots|googlebot)$/i.test(m.name ?? "") && /noindex/i.test(m.content ?? "")),
    viewport: Boolean(meta("name", "viewport")),
    og: Boolean(meta("property", "og:title")),
    jsonLd: { count: ld.length, valid },
    internalLinks: internal, fragments, externalLinks: external,
    images: imgs.length,
    imagesNoAlt: imgs.filter((i) => !("alt" in i)).length,
    words: text ? text.split(" ").filter((w) => /\w/.test(w)).length : 0,
  };
}

export interface PageAudit {
  url: string; status: number; score: number; basicsOk: boolean; issues: Issue[];
  title: string | null; description: string | null; h1: string | null; words: number; kb: number; moneyLink: boolean; jsonLd: number;
}

export interface PageCtx { status: number; bytes: number; moneyPaths: string[]; multilingual: boolean }

const pathOf = (u: string) => { try { return new URL(u).pathname; } catch { return ""; } };

/** Whether a page is itself a money page, or links to one ("/plan" by path, "#order" by fragment). */
function money(f: PageFacts, paths: string[]): { isMoney: boolean; links: boolean } {
  const byPath = paths.filter((p) => p.startsWith("/"));
  const byFrag = paths.filter((p) => p.startsWith("#"));
  const own = pathOf(f.url);
  const isMoney = byPath.some((p) => own === p || own.startsWith(`${p}/`));
  const links = f.fragments.some((l) => {
    try { const u = new URL(l); return byPath.some((p) => u.pathname === p || u.pathname.startsWith(`${p}/`)) || byFrag.includes(u.hash); } catch { return false; }
  });
  return { isMoney, links };
}

export const scoreOf = (issues: Issue[]) => Math.max(0, 100 - issues.reduce((s, i) => s + (WEIGHT[i.code] ?? 5), 0));

/** Issues and a 0-100 score for one page (100 = nothing found). */
export function auditPage(f: PageFacts, c: PageCtx): PageAudit {
  const is: Issue[] = [];
  const m = money(f, c.moneyPaths);
  if (c.status < 200 || c.status >= 400) is.push(issue("http-error", `status ${c.status}`));
  else if (f.noindex) is.push(issue("noindex"));
  else {
    const t = f.title?.length ?? 0;
    if (!f.title) is.push(issue("title-missing"));
    else if (t < 20) is.push(issue("title-short", `${t} tekens`));
    else if (t > 65) is.push(issue("title-long", `${t} tekens`));
    const d = f.description?.length ?? 0;
    if (!f.description) is.push(issue("description-missing"));
    else if (d < 70) is.push(issue("description-short", `${d} tekens`));
    else if (d > 160) is.push(issue("description-long", `${d} tekens`));
    if (f.h1Count === 0) is.push(issue("h1-missing"));
    else if (f.h1Count > 1) is.push(issue("h1-multiple", `${f.h1Count} h1's`));
    let host = "";
    try { host = new URL(f.url).hostname; } catch { /* invalid url */ }
    if (!f.canonical) is.push(issue("canonical-missing"));
    else if (!sameSite(new URL(f.canonical, f.url).toString(), host)) is.push(issue("canonical-other-host", f.canonical));
    if (!f.lang) is.push(issue("lang-missing"));
    if (c.multilingual && !f.hreflang.length) is.push(issue("hreflang-missing"));
    if (!f.viewport) is.push(issue("viewport-missing"));
    if (!f.jsonLd.count) is.push(issue("jsonld-missing"));
    else if (f.jsonLd.valid < f.jsonLd.count) is.push(issue("jsonld-invalid"));
    if (f.words < 100) is.push(issue("thin-html", `${f.words} woorden`));
    if (c.moneyPaths.length && !m.isMoney && !m.links) is.push(issue("no-money-link"));
    if (f.imagesNoAlt) is.push(issue("img-alt-missing", `${f.imagesNoAlt} van ${f.images}`));
    if (c.bytes > 500_000) is.push(issue("heavy", `${Math.round(c.bytes / 1024)} KB`));
    if (!f.og) is.push(issue("og-missing"));
  }
  return {
    url: f.url, status: c.status, score: scoreOf(is), basicsOk: !is.some((i) => BASIC_CODES.has(i.code)), issues: is,
    title: f.title, description: f.description?.slice(0, 300) ?? null, h1: f.h1?.slice(0, 200) ?? null, words: f.words, kb: Math.round(c.bytes / 102.4) / 10,
    moneyLink: m.isMoney || m.links, jsonLd: f.jsonLd.valid,
  };
}

/** Same title or description on several pages: one more issue on each of them (the score is recomputed). */
export function markDuplicates(pages: PageAudit[]): PageAudit[] {
  const count = (k: (p: PageAudit) => string | null) => { const m = new Map<string, number>(); for (const p of pages) { const v = k(p); if (v) m.set(v, (m.get(v) ?? 0) + 1); } return m; };
  const t = count((p) => p.title), d = count((p) => p.description);
  return pages.map((p) => {
    const extra: Issue[] = [];
    if (p.title && (t.get(p.title) ?? 0) > 1) extra.push(issue("title-duplicate"));
    if (p.description && (d.get(p.description) ?? 0) > 1) extra.push(issue("description-duplicate"));
    if (!extra.length) return p;
    const issues = [...p.issues, ...extra];
    return { ...p, issues, score: scoreOf(issues) };
  });
}

// ---------- a store listing ----------

export interface ListingIn { url: string; title: string; description: string; readme: string | null; priced: boolean }
export interface ListingAudit extends PageAudit { keywordPct: number | null }

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z0-9]+/g) ?? []);

/** Title, description, README (keywords from the strategy, example output, use cases, AI agents) and price of one listing. */
export function auditListing(l: ListingIn, keywords: string[]): ListingAudit {
  const is: Issue[] = [];
  const t = l.title.trim().length, d = l.description.trim().length;
  if (!t) is.push(issue("title-missing")); else if (t < 20) is.push(issue("title-short", `${t} tekens`)); else if (t > 70) is.push(issue("title-long", `${t} tekens`));
  if (!d) is.push(issue("description-missing")); else if (d < 70) is.push(issue("description-short", `${d} tekens`)); else if (d > 300) is.push(issue("description-listing-long", `${d} tekens`));
  const r = l.readme ?? "";
  let keywordPct: number | null = null;
  if (!r.trim()) is.push(issue("readme-missing"));
  else {
    const kw = [...new Set(keywords.map((k) => k.toLowerCase().trim()).filter(Boolean))];
    if (kw.length) {
      const have = words(`${l.title} ${l.description} ${r}`);
      const hit = kw.filter((k) => [...words(k)].every((w) => have.has(w) || have.has(`${w}s`) || (w.endsWith("s") && have.has(w.slice(0, -1)))));
      keywordPct = Math.round((hit.length / kw.length) * 1000) / 10;
      if (keywordPct < 60) is.push(issue("readme-keywords", `${hit.length} van ${kw.length}: mist ${kw.filter((k) => !hit.includes(k)).slice(0, 5).join(", ")}`));
    }
    if (!/```(json)?[\s\S]*?[{[][\s\S]*?```/.test(r)) is.push(issue("readme-example"));
    if (!/^#+ .*(use case|use it for|who is (this|it) for|what can)/im.test(r)) is.push(issue("readme-usecases"));
    if (!/\b(mcp|ai agents?|llm|langchain|claude|chatgpt)\b/i.test(r)) is.push(issue("readme-ai-agents"));
  }
  if (!l.priced) is.push(issue("pricing-missing"));
  const basics = new Set(["title-missing", "title-short", "title-long", "description-missing", "description-short", "readme-missing", "pricing-missing"]);
  return {
    url: l.url, status: 200, score: scoreOf(is), basicsOk: !is.some((i) => basics.has(i.code)), issues: is,
    title: l.title || null, description: l.description.slice(0, 300) || null, h1: null, words: r ? r.split(/\s+/).length : 0, kb: 0, moneyLink: l.priced, jsonLd: 0, keywordPct,
  };
}

// ---------- the site ----------

export interface Broken { url: string; status: number; from: string }
export interface SiteSummary {
  score: number | null; checked: number; basicsOkPct: number | null; brokenLinks: number; sitemapPages: number | null; moneyLinkPct: number | null;
  avgKb: number | null; keywordPct: number | null; topIssues: { code: string; count: number; label: string }[]; siteIssues: Issue[];
}

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : null);

export function siteSummary(pages: (PageAudit & { keywordPct?: number | null })[], o: { sitemapPages: number | null; broken: Broken[]; siteIssues: Issue[] }): SiteSummary {
  const counts = new Map<string, number>();
  for (const p of pages) for (const i of p.issues) counts.set(i.code, (counts.get(i.code) ?? 0) + 1);
  const siteIssues = [...o.siteIssues, ...(o.broken.length ? [issue("broken-links", `${o.broken.length}`)] : [])];
  const kws = pages.map((p) => p.keywordPct).filter((x): x is number => typeof x === "number");
  return {
    score: pages.length ? Math.round(pages.reduce((s, p) => s + p.score, 0) / pages.length) : null,
    checked: pages.length,
    basicsOkPct: pct(pages.filter((p) => p.basicsOk).length, pages.length),
    brokenLinks: o.broken.length,
    sitemapPages: o.sitemapPages,
    moneyLinkPct: pct(pages.filter((p) => p.moneyLink).length, pages.length),
    avgKb: pages.length ? Math.round((pages.reduce((s, p) => s + p.kb, 0) / pages.length) * 10) / 10 : null,
    keywordPct: kws.length ? Math.round((kws.reduce((a, b) => a + b, 0) / kws.length) * 10) / 10 : null,
    topIssues: [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([code, count]) => ({ code, count, label: ISSUE_NL[code] ?? code })),
    siteIssues,
  };
}

/** The scoreboard values of a night's audit (null where there is nothing to measure). */
export function auditMetrics(s: SiteSummary): Record<string, number | null> {
  return {
    seo_score: s.score, seo_basics_ok_pct: s.basicsOkPct, seo_broken_links: s.checked ? s.brokenLinks : null, seo_sitemap_pages: s.sitemapPages,
    seo_money_link_pct: s.moneyLinkPct, seo_site_issues: s.checked ? s.siteIssues.length : null, seo_keyword_pct: s.keywordPct,
  };
}

/** What changed is what counts: a new snapshot version only when this differs from the last one. */
export function auditFingerprint(s: SiteSummary, pages: PageAudit[]): string {
  return JSON.stringify([s.score, s.sitemapPages, s.brokenLinks, s.siteIssues.map((i) => i.code), pages.map((p) => [p.url, p.status, p.title, p.description, p.issues.map((i) => i.code)])]);
}

/** A page's identity for sampling: ?lang= copies are the same page. */
const sameDoc = (u: string) => { try { const x = new URL(u); x.searchParams.delete("lang"); x.hash = ""; return x.toString(); } catch { return u; } };

/** Home first, then the money pages, then an even spread over the rest (stable while the sitemap is stable). */
/**
 * Which pages should carry hreflang (30 Dec). A site that keeps its languages on one address (?lang=nl) should have it
 * everywhere; a site with a page per language only where another page names this one as its translation, or at home.
 * A page that exists in one language needs none.
 */
export function needsHreflang(pages: { url: string; alternates: string[] }[], home: string): (url: string) => boolean {
  const key = (u: string) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, "") + (x.pathname.replace(/\/+$/, "") || "/"); } catch { return u; } };
  const withAlt = pages.filter((p) => p.alternates.length);
  if (withAlt.some((p) => p.alternates.every((a) => key(a) === key(p.url)))) return () => true;
  const named = new Set(withAlt.flatMap((p) => p.alternates.map(key)));
  if (withAlt.length) named.add(key(home));
  return (u) => named.has(key(u));
}

export function samplePages(urls: string[], o: { home: string; moneyPaths: string[]; max: number }): string[] {
  let host = "";
  try { host = new URL(o.home).hostname; } catch { return []; }
  const seen = new Set<string>();
  const uniq: string[] = [];
  for (const u of [o.home, ...urls]) {
    if (!sameSite(u, host)) continue;
    const k = sameDoc(u);
    if (seen.has(k)) continue;
    seen.add(k);
    uniq.push(u);
  }
  const paths = o.moneyPaths.filter((p) => p.startsWith("/"));
  const isMoney = (u: string) => paths.some((p) => pathOf(u) === p);
  const head = [uniq[0], ...uniq.slice(1).filter(isMoney)].slice(0, o.max);
  const rest = uniq.slice(1).filter((u) => !isMoney(u));
  const n = Math.min(rest.length, o.max - head.length);
  const spread = [...Array(Math.max(0, n))].map((_, k) => rest[Math.floor((k * rest.length) / n)]);
  return [...head, ...spread];
}
