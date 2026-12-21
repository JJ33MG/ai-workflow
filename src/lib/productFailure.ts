// Product failure exhibits (Jarne, 21 Dec: the idea "Failure Exhibit Boards", cmxwyy863068s131jwk5bfuhd, built INSIDE
// Crash Explainer on the same site: "koppelen aan Crash Explainer, dezelfde website, eigen pagina voor verdedigers van
// fabrikanten"). Illustrative 3D exhibit boards and a short fly-through of how a product failed, for product-liability
// DEFENSE counsel at manufacturers, built only from the files the firm supplies; never an engineering opinion.
//
// Two switches in the setting `crashExplainer.productFailure`, both off until Jarne approves (screenshots first):
//   page      the page crashexplainer.com/product-failure-exhibits (404 and out of the sitemap while off)
//   outreach  the lead search and first-e-mail drafts for defense firms (prepared here, never sent from this module)
// The home page keeps speaking to plaintiff injury lawyers; nothing here changes it.
import type { RequestHandler } from "express";
import { z } from "zod";
import { CRASH_HOSTS, SITEMAP_PATHS } from "../crashHost.js";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { askJson } from "./claude.js";
import { bestAddress, fetchFirmPages } from "./crashAddress.js";
import { hasNoSolicitNotice } from "./crashCountries.js";
import { AGENT_ID, BUSINESS_ID, crashSiteUrl, robotsAllows, usd } from "./crashExplainer.js";
import { bouncedDomains, verifyAddress, type MxLookup } from "./crashVerify.js";

export const PF_SETTINGS_KEY = "crashExplainer.productFailure";
export const PF_QUOTES_KEY = "crashExplainer.productFailureQuotes";
export const PF_PATH = "/product-failure-exhibits";
export const PF_TITLE = "Product Liability Trial Exhibits: 3D Failure Animation";
const PF_NAME = "Product failure exhibits for product-liability defense";
/** The sample (a FICTIONAL bracket, marked so on every frame), rendered by site-v2/tools/pf-sample.cjs into media/. */
export const PF_SAMPLE = { board: "pf-sample-board.webp", video: "pf-sample-flythrough.mp4", poster: "pf-sample-flythrough.webp" } as const;
/** First draft target, in business days after complete files; the date itself is written in each quote. */
export const PF_DRAFT_DAYS = 10;

export interface PfSettings {
  /** The public page. Off: 404 on every host and not in the sitemap. */
  page: boolean;
  /** Lead search and drafts for defense firms. Off: nothing is fetched or drafted. Sending is never done here. */
  outreach: boolean;
  /** The price range of one exhibit set, in whole dollars. */
  priceFromUsd: number;
  priceToUsd: number;
  /** At most this many first e-mails a day to defense firms once switched on, taken from the same mailbox warm-up. */
  dailyLimit: number;
}
const DEFAULTS: PfSettings = { page: false, outreach: false, priceFromUsd: 2900, priceToUsd: 5900, dailyLimit: 5 };

export function pfSettings(raw: Record<string, unknown> | null | undefined): PfSettings {
  const r = raw ?? {};
  const num = (v: unknown) => (typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? Number(v) : NaN);
  const from = num(r.priceFromUsd), to = num(r.priceToUsd), limit = num(r.dailyLimit);
  const priceFromUsd = Number.isFinite(from) && from >= 500 && from <= 100_000 ? Math.round(from) : DEFAULTS.priceFromUsd;
  const priceToUsd = Number.isFinite(to) && to >= priceFromUsd && to <= 200_000 ? Math.round(to) : Math.max(DEFAULTS.priceToUsd, priceFromUsd);
  return {
    page: r.page === true,
    outreach: r.outreach === true,
    priceFromUsd, priceToUsd,
    dailyLimit: Number.isFinite(limit) && limit >= 0 ? Math.min(10, Math.round(limit)) : DEFAULTS.dailyLimit,
  };
}
export const loadPfSettings = async () => pfSettings(await getSetting<Record<string, unknown>>(PF_SETTINGS_KEY));
export async function savePfSettings(patch: Record<string, unknown>): Promise<PfSettings> {
  const next = pfSettings({ ...(await loadPfSettings()), ...patch });
  await setSetting(PF_SETTINGS_KEY, next);
  return next;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const range = (s: PfSettings) => `${usd(s.priceFromUsd * 100)} to ${usd(s.priceToUsd * 100)}`;

// ------------------------------------------------------------------ the page
/** The page's questions: the visible FAQ and its FAQPage data come from this one list. */
export function pfFaq(s: PfSettings): { q: string; a: string }[] {
  return [
    { q: "Is this an engineering opinion or a failure analysis?",
      a: "No. We are a visual production service. Your expert determines how and why the product failed; we turn the expert's findings, drawings and photos into clear exhibits. We do not run calculations or simulations, examine parts, form opinions or testify." },
    { q: "What do you need from us to start?",
      a: "The CAD files or drawings of the product, photos of the part and the failure, the relevant pages of your expert's report or notes, and the specification sheet. Tell us which points the exhibits must make. Only send what the exhibits need." },
    { q: "How much does a set cost?",
      a: `${range(s)} per set: up to four exhibit boards and a fly-through of 15 to 30 seconds. Where in that range depends on the number of parts and views. You get a fixed written quote before we start, and you pay only after you accept it.` },
    { q: "How long does it take?",
      a: `We aim to send the first draft within ${PF_DRAFT_DAYS} business days of receiving complete files, and we write the agreed date in the quote. If we are going to miss it, we tell you before it passes.` },
    { q: "Who checks that the exhibits are right?",
      a: "Your team and your expert. Every callout names the document it comes from, and two rounds of corrections are included. Nothing is final until you approve it." },
    { q: "How do you handle confidential and protected material?",
      a: "We sign your NDA and follow your protective order. Files stay in your own share link where possible; anything we must copy is stored encrypted, seen only by the person making your exhibits, never sent to an AI model or used for training, and deleted 30 days after delivery, or sooner if you ask." },
  ];
}

export function pfSeoHead(s: PfSettings): string {
  const home = `${crashSiteUrl()}/`;
  const url = `${crashSiteUrl()}${PF_PATH}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Crash Explainer", item: home },
        { "@type": "ListItem", position: 2, name: "Product failure exhibits", item: url },
      ] },
      { "@type": "Service", name: "Illustrative product failure exhibits for product-liability defense counsel", serviceType: "Demonstrative exhibits", url,
        description: "Illustrative 3D exhibit boards and a short fly-through showing how a product failed, built only from the engineering files, photos, reports and specifications the law firm supplies. Not an engineering opinion.",
        provider: { "@type": "Organization", name: "Crash Explainer", url: home }, areaServed: ["US"],
        offers: { "@type": "AggregateOffer", lowPrice: s.priceFromUsd.toFixed(2), highPrice: s.priceToUsd.toFixed(2), priceCurrency: "USD", url: `${url}#quote` } },
      { "@type": "FAQPage", mainEntity: pfFaq(s).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
  const json = JSON.stringify(ld).replace(/</g, "\\u003c");
  return [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:title" content="${esc(PF_NAME)}">`,
    `<meta property="og:description" content="Illustrative 3D exhibit boards and a short fly-through of how a product failed, built from your expert's files.">`,
    `<script type="application/ld+json">${json}</script>`,
  ].join("\n");
}

/** Fills the page. `root`: "" on crashexplainer.com, "/crash-explainer" on the Brain's own host (links stay there). */
export function renderPfPage(template: string, s: PfSettings, o: { assets?: string; root?: string } = {}): string {
  const root = o.root ?? "";
  const faq = pfFaq(s).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n      ");
  return template
    .replaceAll("{{TITLE}}", esc(PF_TITLE))
    .replaceAll("{{H1}}", esc(PF_NAME))
    .replaceAll("{{HOME}}", esc(root || "/"))
    .replaceAll("{{QUOTE_ACTION}}", esc(`${root}${PF_PATH}/quote`))
    .replaceAll("{{PRICE_FROM}}", esc(usd(s.priceFromUsd * 100)))
    .replaceAll("{{PRICE_TO}}", esc(usd(s.priceToUsd * 100)))
    .replaceAll("{{DRAFT_DAYS}}", String(PF_DRAFT_DAYS))
    .replaceAll("{{SAMPLE_BOARD}}", esc(PF_SAMPLE.board))
    .replaceAll("{{SAMPLE_VIDEO}}", esc(PF_SAMPLE.video))
    .replaceAll("{{SAMPLE_POSTER}}", esc(PF_SAMPLE.poster))
    .replaceAll("{{FAQ}}", faq)
    .replaceAll("{{SEO_HEAD}}", pfSeoHead(s))
    .replaceAll("{{ASSETS}}", esc(o.assets ?? ""));
}

// ------------------------------------------------------------------ crashexplainer.com: the short path and the sitemap
const hostOf = (raw: string | undefined) => (raw ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");

/**
 * Mounted just BEFORE crashHost: on crashexplainer.com it maps /product-failure-exhibits (and its quote form) to the
 * /crash-explainer path the routes serve (they answer 404 while the page is off), and, only while the page is on,
 * answers /sitemap.xml with the page added. Everything else goes on to crashHost unchanged.
 */
export function productFailureHost(hosts: string[] = CRASH_HOSTS, load: () => Promise<PfSettings> = loadPfSettings): RequestHandler {
  const set = new Set(hosts);
  return async (req, res, next) => {
    const host = hostOf((req.headers["x-forwarded-host"] as string | undefined) ?? req.headers.host);
    if (!set.has(host)) return next();
    const [raw, query = ""] = req.url.split("?");
    const p = raw.replace(/\/+$/, "") || "/";
    if (p === PF_PATH || p === `${PF_PATH}/quote`) {
      req.url = `/crash-explainer${p}${query ? `?${query}` : ""}`;
      return next();
    }
    if (p === "/sitemap.xml") {
      const s = await load().catch(() => null);
      if (!s?.page) return next();
      const urls = [...SITEMAP_PATHS, PF_PATH].map((x) => `<url><loc>https://${host}${x}</loc></url>`).join("");
      res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`);
      return;
    }
    next();
  };
}

// ------------------------------------------------------------------ quote requests
export interface PfQuote { at: string; firmName: string; email: string; matter: string; deadline: string }
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;
const field = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export function readQuote(b: Record<string, unknown>, now = new Date()): { ok: true; quote: PfQuote } | { ok: false; error: string } {
  const firmName = field(b.firmName, 160), email = field(b.email, 200).toLowerCase(), matter = field(b.matter, 2000), deadline = field(b.deadline, 40);
  if (firmName.length < 2) return { ok: false, error: "Please give your firm's name." };
  if (!EMAIL.test(email)) return { ok: false, error: "Please give a valid e-mail address." };
  if (matter.length < 20) return { ok: false, error: "Please describe the product and what the exhibits must show, in a sentence or two (no confidential details)." };
  return { ok: true, quote: { at: now.toISOString(), firmName, email, matter, deadline } };
}

/** Keeps the last 200 requests in a setting (no new table for a page that is not public yet). */
export async function saveQuote(q: PfQuote): Promise<void> {
  const list = (await getSetting<PfQuote[]>(PF_QUOTES_KEY)) ?? [];
  await setSetting(PF_QUOTES_KEY, [q, ...list].slice(0, 200));
}
export const listQuotes = async () => (await getSetting<PfQuote[]>(PF_QUOTES_KEY)) ?? [];

// ------------------------------------------------------------------ outreach to defense firms (prepared, OFF)
// How it would run once Jarne switches `outreach` on (it is not scheduled anywhere yet):
//   1. gatherPfLeads({ sites }) with firm websites from PUBLIC sources (a firm's own practice page naming product
//      liability defense, state bar directory listings that name the practice area); only the firm's own published
//      general address, robots.txt respected, the same free address check as the injury leads (crashVerify).
//      Leads get status "pf_new" and source "pf-defense-site", so the injury pipeline (status "new") never drafts them.
//   2. draftPfEmails() drafts with PF_DRAFT_SYSTEM into CrashEmail status "pf_draft" (lead "pf_drafted"): never
//      "approved", so neither the review nor the sender picks them up. Going live needs the drafts moved into Jarne's
//      review and at most `dailyLimit` a day, counted inside the current mailbox warm-up (not on top of it).

export function pfOutreachGate(s: PfSettings, o: { dryRun: boolean; crashSending: boolean }): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!s.outreach) reasons.push("outreach is off");
  if (!s.page) reasons.push("the page is not public");
  if (o.dryRun) reasons.push("DRY_RUN");
  if (!o.crashSending) reasons.push("Crash Explainer sending is off");
  if (s.dailyLimit < 1) reasons.push("daily limit is 0");
  return { ok: reasons.length === 0, reasons };
}

/** The firm's own site says it DEFENDS product-liability cases (for manufacturers), and is not a plaintiff firm. */
export function looksLikePfDefense(text: string): boolean {
  const t = text.replace(/\s+/g, " ");
  const pl = /products? liability/i.test(t);
  const defense = /products? liability defen[cs]e|defen[cs]e of products? liability|defend(s|ing)? (product )?(manufacturers|distributors|retailers|companies)|represent(s|ing)? (product )?manufacturers|on behalf of (product )?manufacturers/i.test(t);
  const plaintiff = /no fee unless|injured by a defective|fight(s|ing)? for (victims|the injured)|free case (evaluation|review)|we represent (victims|the injured|injured)/i.test(t);
  return pl && defense && !plaintiff;
}

export function pfDraftSystem(s: PfSettings): string {
  return `You write the first cold e-mail from Jarne at "Crash Explainer", a small studio that makes illustrative 3D exhibit
boards and short fly-through videos showing how a product failed, for product-liability DEFENSE counsel at law firms that
represent manufacturers. It goes to the firm's general inbox. Facts you may use, and nothing else:
- One exhibit set (up to four boards and a 15-30 second fly-through): ${range(s)}, fixed written quote before work starts.
- Built only from the files the firm supplies: CAD files or drawings, photos of the part, the expert's report, the spec sheet.
- Every callout names the document it comes from; the firm and its expert check the drafts; two rounds of corrections.
- It is illustrative and not an engineering opinion or a failure analysis: the firm's expert gives the opinion, we visualise it.
- We sign the firm's NDA and follow its protective order.
- A sample exists for a fictional product (a bracket with a fatigue crack); we send it when they reply.
How to write it:
- 45-75 words in the body, three or four very short paragraphs, plain words.
- Start with "Hi <firm name> team,".
- First sentence: their moment, said as a general situation (an expert's failure analysis that a mediator or jury has to
  follow from text and photos); never claim you know their cases, clients or any product.
- Then what we make and the price range, in one sentence. Then the honest limit in a few words.
- End with ONE yes/no question offering the fictional sample. Exactly one question mark in the whole e-mail.
- NO links, NO web addresses, no attachments, no phone number.
- Subject: 2-5 words, plain, no "Re:" or "Fwd:", no "free", no urgency, no exclamation mark.
- Never: results, verdicts, settlement amounts, percentages, "admissible", "court-ready", "AI", guarantees, clients, reviews.
- Do NOT add a signature, address or unsubscribe line (added later).
Return JSON {subject, body}.`;
}
export const PF_DRAFT_SYSTEM = pfDraftSystem(DEFAULTS);

interface PfDeps {
  fetchText: (url: string) => Promise<{ ok: boolean; status: number; text: string }>;
  sleep: (ms: number) => Promise<void>;
  mx?: MxLookup;
}
const siteHost = (u: string) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };

/** Defense-firm leads from a list of firm websites (public sources). Does nothing while `outreach` is off. */
export async function gatherPfLeads(o: { sites: string[]; deps: PfDeps; max?: number; country?: string; load?: () => Promise<PfSettings> }): Promise<{ added: number; checked: number; skipped: Record<string, number>; off?: true }> {
  const s = await (o.load ?? loadPfSettings)();
  const skipped: Record<string, number> = {};
  if (!s.outreach) return { added: 0, checked: 0, skipped, off: true };
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
  const known = new Set((await db.crashLead.findMany({ select: { website: true } })).map((l) => siteHost(l.website)));
  const bounced = await bouncedDomains();
  const max = Math.max(1, Math.min(50, o.max ?? 20));
  let added = 0, checked = 0;
  for (const raw of o.sites.slice(0, 200)) {
    if (added >= max) break;
    const host = siteHost(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
    if (!host || known.has(host)) { skip("known or no site"); continue; }
    known.add(host);
    checked++;
    const origin = `https://${host}`;
    const robots = await o.deps.fetchText(`${origin}/robots.txt`).catch(() => ({ ok: false, status: 0, text: "" }));
    const allowed = (p: string) => robotsAllows(robots.ok ? robots.text : "", p);
    const pages = await fetchFirmPages(origin, o.deps, allowed);
    if (!pages.length) { skip("site unreachable"); continue; }
    if (!pages.some((p) => looksLikePfDefense(p.text.replace(/<[^>]+>/g, " ")))) { skip("no product-liability defense"); continue; }
    const pick = bestAddress(pages, origin);
    if (!pick.ok) { skip("no general address"); continue; }
    const page = pages.find((x) => x.url === pick.page);
    if (hasNoSolicitNotice(page?.text ?? "")) { skip("page refuses unsolicited e-mail"); continue; }
    if (await db.crashLead.findUnique({ where: { email: pick.email } })) { skip("known address"); continue; }
    if (await db.crashSuppression.findUnique({ where: { email: pick.email } }).catch(() => null)) { skip("unsubscribed"); continue; }
    let verified: { verifiedAt: Date; verifyNote: string; mailHost: string | null } | null = null;
    if (o.deps.mx) {
      const v = await verifyAddress({ email: pick.email, sourceUrl: pick.page }, { mx: o.deps.mx, bouncedDomains: bounced });
      if (!v.ok) { skip(`address: ${v.reason}`); continue; }
      verified = { verifiedAt: new Date(), verifyNote: "ok", mailHost: v.mailHost ?? null };
    }
    await db.crashLead.create({ data: {
      firmName: host, website: origin, email: pick.email, sourceUrl: pick.page, source: "pf-defense-site", status: "pf_new",
      country: o.country ?? "US", evidenceUrl: pick.page, evidenceCheckedAt: new Date(), addressScore: pick.score,
      addressSource: pick.source.slice(0, 200), focus: "product-liability-defense", ...verified,
    } });
    added++;
  }
  return { added, checked, skipped };
}

const Draft = z.object({ subject: z.string(), body: z.string() });
export type PfAsk = (o: { system: string; prompt: string }) => Promise<{ subject: string; body: string }>;
const realAsk: PfAsk = (o) =>
  askJson({ agentId: AGENT_ID, businessId: BUSINESS_ID, purpose: "pf_email_draft", model: config.models.cheap, effort: "low", maxTokens: 700, schema: Draft, ...o });

/** Drafts first e-mails for "pf_new" leads into status "pf_draft" (never approved, never sent from here). Off: nothing. */
export async function draftPfEmails(o: { ask?: PfAsk; max?: number; load?: () => Promise<PfSettings> } = {}): Promise<{ drafted: number; failed: number; off?: true }> {
  const s = await (o.load ?? loadPfSettings)();
  if (!s.outreach) return { drafted: 0, failed: 0, off: true };
  const ask = o.ask ?? realAsk;
  const leads = await db.crashLead.findMany({ where: { status: "pf_new", emails: { none: {} } }, orderBy: { createdAt: "asc" }, take: Math.max(1, Math.min(20, o.max ?? s.dailyLimit)) });
  let drafted = 0, failed = 0;
  for (const lead of leads) {
    try {
      const d = await ask({ system: pfDraftSystem(s), prompt: `Firm name: ${lead.firmName}\nWebsite: ${lead.website}\nGreet them as: Hi ${lead.firmName} team,` });
      await db.crashEmail.create({ data: { leadId: lead.id, subject: d.subject.slice(0, 200), body: d.body.slice(0, 4000), status: "pf_draft" } });
      await db.crashLead.update({ where: { id: lead.id }, data: { status: "pf_drafted" } });
      drafted++;
    } catch {
      failed++;
    }
  }
  return { drafted, failed };
}
