// PlotFlight's finder for Flanders, the pure rules (31 Dec: the American list ran dry, and every Flemish parcel is in the
// public parcel map). Unlike the American side no model writes anything: the first paragraph is one fixed sentence with
// the kind of land, its size and its town, each copied from the listing page. The law (KB of 4 April 2003, FOD Economie):
// without consent only to an impersonal address (info@, contact@) of a company, so both must be shown on their own site.
import type { Detail } from "./plotOutreach.js";
import { ADDRESS_MIN_SCORE, BUILDER_MIN_SCORE, addressesOnPage, isRoleLocal, scoreAddress, siteBuilder } from "./crashAddress.js";
import { DROP, type DropReason, NEVER_LOCAL, VIDEO_CODE, VIDEO_WORDS, pageText } from "./plotListing.js";

const hostOf = (u: string) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
const SHARED_BE = ["immoweb.be", "zimmo.be", "immoscoop.be", "immovlan.be", "logic-immo.be", "realo.be", "spotto.be", "2dehands.be", "hebbes.be", "albert.immo", "era.be", "century21.be", "remax.be", "dewaele.com", "trevi.be", "biddit.be", "notaris.be", "cib.be"];
export const sharedHostBe = (host: string) => { const h = host.toLowerCase().replace(/^www\./, ""); return SHARED_BE.some((d) => h === d || h.endsWith(`.${d}`)); };

// ------------------------------------------------------------------ which listing
const LAND = /\b(bouwgrond(en)?|landbouwgrond(en)?|industriegrond(en)?|projectgrond(en)?|gronden|grond|bouwkavels?|kavels?|perceel|percelen|bouwpercelen|bouwperceel|weiland(en)?|weides?|akkerland|bosgrond(en)?)\b/i;
const HOUSE = "huis|huizen|woning(?:en)?|villa|hoeve|fermette|bungalow|chalet|appartement(?:en)?|handelspand|loods|garage|opbrengsteigendom";
/** A house for sale by the page's own names; "bouwgrond voor een woning" is land. */
const isHouse = (names: string) => new RegExp(`\\b(${HOUSE}) te koop\\b|\\bte koop:? (${HOUSE})\\b`, "i").test(names) || (new RegExp(`\\b(${HOUSE})\\b`, "i").test(names) && !/\b(bouwgrond|bouwperce|bouwkavel|landbouwgrond)/i.test(names));
const GONE = /\b(verkocht|verhuurd|onder optie|in optie|optie genomen|onder bod|compromis)\b/i;
const slug = (s: string) => s.replace(/[-_/+]|%20/g, " ");
const NOT_LISTING = /\/(nieuws|blog|advies|tips|artikels?|news|over-ons|team|diensten|faq|privacy|contact|referenties|realisaties|te-huur|huur|verkocht|schatting)(\/|$)/i;
const INDEX_BE = /^((ons|al-ons)-)?(aanbod|te-koop|tekoop|koop|kopen|panden|immo-te-koop|for-sale|gronden|bouwgronden|grond|bouwgrond|percelen|kavels|(gronden|grond|bouwgronden|bouwgrond|percelen|vastgoed|panden|immo|aanbod)-te-koop|te-koop-(grond|gronden|bouwgrond|bouwgronden)|verkavelingen)$/;

export function isIndexBe(url: string): boolean {
  try {
    const u = new URL(url), last = decodeURIComponent(u.pathname).toLowerCase().replace(/\/$/, "").split("/").pop()!.replace(/\.\w{3,5}$/, "");
    return !NOT_LISTING.test(u.pathname) && INDEX_BE.test(last);
  } catch { return false; }
}
/** Links to single pieces of land and to the pages that list them (those about land first), on the same site only. */
export function listingLinksBe(html: string, pageUrl: string): { details: string[]; indexes: string[] } {
  const host = hostOf(pageUrl), details = new Set<string>(), gone = new Set<string>(), indexes = new Set<string>();
  for (const m of html.replace(/<!--[\s\S]*?-->/g, " ").matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1]?.trim().replace(/&amp;/g, "&");
    if (!href || /^(mailto|tel|javascript):|^#/i.test(href)) continue;
    let u: URL;
    try { u = new URL(href, pageUrl); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || hostOf(u.href) !== host || /\.(pdf|jpe?g|png|gif|webp|svg|docx?|zip|mp4)$/i.test(u.pathname)) continue;
    u.protocol = "https:"; u.hash = "";
    const url = u.href, path = decodeSafe(u.pathname), label = pageText(m[2]);
    if (path === "/" || url === pageUrl || NOT_LISTING.test(path)) continue;
    if (GONE.test(label) || /verkocht/i.test(path)) { gone.add(url); continue; }
    if (isIndexBe(url)) { indexes.add(url); continue; }
    const deep = /\d/.test(path + u.search) || path.split("/").filter(Boolean).length >= 3 || /^\/[^/]*te-koop[^/]{5,}/i.test(path);
    if (deep && LAND.test(`${label} ${slug(path)}`)) details.add(url);
  }
  const land = (u: string) => (LAND.test(slug(u)) ? 0 : 1);
  return { details: [...details].filter((u) => !gone.has(u)), indexes: [...indexes].sort((a, b) => land(a) - land(b)) };
}
const decodeSafe = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

const RELATED_BE = /<h[2-6]\b[^>]*>(?:\s|<[^>]+>)*(?:[^<]{0,30}\b)?(gelijkaardige?|vergelijkbare?|soortgelijke|andere|meer|ook interessant|recent|uitgelicht|in de buurt)\b|misschien (ook )?interess|bekijk ook/i;
const SIZE = /(\d{1,3}(?:[.\s\u00a0]\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,4})?)\s*(m²|m2|ha\b|hectare\b)/gi;
export interface ListingBe { url: string; title: string; kind: string; size: string; m2: number; sizeQuote: string; place: string; placeQuote: string }
const toM2 = (n: string, unit: string) => Number(n.replace(/[.\s\u00a0]/g, "").replace(",", ".")) * (/^h/i.test(unit) ? 10_000 : 1);
export const MIN_M2 = 400;
/** A Flemish postcode: Vlaams-Brabant, Antwerpen, Limburg, West- and Oost-Vlaanderen; not Brussels or Wallonia. */
const flemish = (pc: number) => (pc >= 1500 && pc <= 3999) || (pc >= 8000 && pc <= 9999);
const KIND: [RegExp, string][] = [[/\blandbouwgrond|\bakkerland/i, "landbouwgrond"], [/\bweiland|\bweides?\b/i, "weiland"], [/\bbosgrond/i, "bosgrond"], [/\bindustriegrond/i, "industriegrond"], [/\bbouwgrond|\bbouwperce|\bbouwkavel/i, "bouwgrond"], [LAND, "grond"]];

/** One listing page: a piece of land for sale in Flanders, with a size and a town we can quote, and without a video. */
export function judgeListingBe(html: string, url: string): { ok: true; listing: ListingBe } | { ok: false; why: DropReason } {
  const no = (why: DropReason) => ({ ok: false as const, why });
  const clean = html.replace(/<!--[\s\S]*?-->/g, " "), h1 = [...clean.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const head = h1.find((h) => LAND.test(pageText(h[1]))) ?? h1.at(-1), from = head?.index ?? Math.max(0, clean.search(/<body\b/i));
  const rest = clean.slice(from), ends = [rest.slice(1).search(RELATED_BE), rest.slice(1).search(/<footer\b/i)].filter((i) => i >= 0);
  const main = ends.length ? rest.slice(0, Math.min(...ends) + 1) : rest, text = pageText(main);
  const title = (head ? pageText(head[1]) : "").replace(/\s+/g, " ").trim().slice(0, 200), pageTitle = pageText(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(clean)?.[1] ?? "").replace(/\s+/g, " "), names = `${title} ${pageTitle} ${slug(decodeSafe(new URL(url).pathname))}`;
  const near = pageText(clean.slice(Math.max(0, from - 1500), from));
  if (!LAND.test(names) || isHouse(names)) return no(DROP.home);
  if (GONE.test(`${pageTitle}\n${text}`) || /^\s*(verkocht|in optie|onder optie|optie)\s*$/im.test(near)) return no(DROP.sold);
  if (/\bte huur\b/i.test(names) && !/\bte koop\b/i.test(names)) return no(DROP.lease);
  if (/\b[1-9]\d?\s+slaapkamers?\b|\bslaapkamers?\W{0,4}[1-9]|\b(bewoonbare oppervlakte|badkamers?|woonkamer|bouwjaar\W{0,4}[12]\d{3})\b/i.test(text)) return no(DROP.home);
  if (!/\bte koop\b|€|\b(vraag)?prijs\b/i.test(`${names}\n${near}\n${text}`)) return no(DROP.sale);
  if (VIDEO_CODE.test(html) || VIDEO_WORDS.test(text) || /\b(virtuele (tour|rondleiding)|dronebeelden|dronevideo|bekijk (de |onze )?(video|film))\b/i.test(text)) return no(DROP.video);

  const lines = text.split("\n"), sizes = lines.flatMap((line, i) => [...line.matchAll(SIZE)].map((m) => ({ raw: `${m[1].trim()} ${m[2]}`, shown: m[0], m2: toM2(m[1], m[2]), line, label: `${lines[i - 1] ?? ""} ${line.slice(0, m.index)}`.slice(-60) })));
  if (new Set(sizes.map((s) => s.m2)).size > 8) return no(DROP.overview);
  const inTitle = [...title.matchAll(SIZE)].map((m) => toM2(m[1], m[2]));
  const own = sizes.find((s) => inTitle.includes(s.m2)) ?? sizes.find((s) => /\b(grond|perceel\w*|terrein|totale)[ -]?(oppervlakte|opp\.?|grootte)?\W*$|\boppervlakte( (grond|perceel|terrein))?\W*$/i.test(s.label)) ?? (new Set(sizes.map((s) => s.m2)).size === 1 ? sizes[0] : undefined);
  if (!own || own.m2 < MIN_M2) return no(DROP.acres);
  // The size with some words around it, literally: enough to find it back on the page.
  const at = own.line.indexOf(own.shown), sizeQuote = own.line.slice(Math.max(0, at - 60), at + own.shown.length + 40).trim();
  const quote = sizeQuote.length >= 12 ? sizeQuote : `${own.label.trim()} ${own.shown}`.trim().slice(-80).trim();

  // The town: a Flemish postcode with its name in the listing, and the same name in the title or the address of the page.
  const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]+/g, " ").trim(), known = ` ${flat(names)} `;
  for (const m of text.matchAll(/\b([1-9]\d{3})[ \t]+([A-ZÀ-Ý][\p{L}'’-]+(?:[ \t-]+(?:(?:aan|de|den|der|op|bij|ten|ter|la|het)[ \t]+)*[A-ZÀ-Ý][\p{L}'’-]+)?)/gu)) {
    if (!flemish(Number(m[1]))) continue;
    for (const name of [m[2], m[2].split(/[ \t]+/)[0]]) {
      if (flat(name).length < 3 || !known.includes(` ${flat(name)} `)) continue;
      const place = name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[ '-])(\p{L})/gu, (_x, a: string, b: string) => a + b.toUpperCase()).replace(/-(Aan|De|Den|Der|Op|Bij|Ten|Ter)(?=-)/g, (x) => x.toLowerCase()) : name;
      const line = lines.find((l) => l.includes(m[0]))!, i = line.indexOf(m[0]), placeQuote = line.slice(Math.max(0, i - 60), i + m[0].length).trim();
      if (quote.length < 12 || placeQuote.length < 8) continue;
      return { ok: true, listing: { url, title: title || pageTitle, kind: KIND.find(([re]) => re.test(names))![1], size: own.shown.replace(/\s+/g, " ").replace(/ ?m[2²]$/i, " m²"), m2: own.m2, sizeQuote: quote, place, placeQuote } };
    }
  }
  return no(DROP.parcel);
}

// ------------------------------------------------------------------ whom to write
/** "Immo Voorbeeld BV" next to a company number, on their own site: proof that this is a company and no private person. */
export function legalFormBe(pages: string[]): string | null {
  for (const html of pages) {
    const t = pageText(html).replace(/\s+/g, " ");
    if (!/\b(BE)?\s?0?\d{3}[. ]?\d{3}[. ]?\d{3}\b/.test(t)) continue;
    const m = /\b[A-ZÀ-Ý][\p{L}\d&'.-]*,?\s+(B\.?V\.?B\.?A\.?|B\.?V\.?|N\.?V\.?|C\.?V\.?B\.?A\.?|SRL|SA)(?![\p{L}\d])/u.exec(t) ?? /(?<![\p{L}\d])(BVBA|BV|NV|CVBA)\s+[A-ZÀ-Ý]/u.exec(t);
    if (m) return m[1].replace(/\./g, "").toUpperCase();
  }
  return null;
}
/** The best impersonal address the site shows; a person's address is never used, the law does not allow it. */
export function roleAddressBe(pages: { url: string; text: string }[]): { email: string; page: string } | null {
  const min = pages.some((p) => siteBuilder(p.text)) ? BUILDER_MIN_SCORE : ADDRESS_MIN_SCORE;
  const all = pages.flatMap((p) => addressesOnPage(p.text, p.url).map((a) => ({ email: a.email, page: p.url, local: a.email.split("@")[0], score: scoreAddress([{ where: a.where, contactPage: /contact/i.test(p.url) }]) })))
    .filter((a) => a.score >= min && isRoleLocal(a.local) && !NEVER_LOCAL.test(a.local)).sort((a, b) => b.score - a.score);
  return all[0] ? { email: all[0].email, page: all[0].page } : null;
}
export const refusesBe = (html: string) => /\b(geen|niet)\b[^.\n]{0,40}\b(ongevraagde|commerciële|ongewenste)\s+(e-?mails?|mails?|berichten|reclame|prospectie)\b|\bgeen (reclame|prospectie|spam)\b/i.test(pageText(html));

// ------------------------------------------------------------------ the mail
export const TEXT_BE = [
  "Wij maken van zo'n perceel een korte 3D-film, op basis van officiële kaarten en luchtfoto's, zonder drone. De perceelgrens staat erin getekend. Het is geen opmeting.",
  "Ik kan u een gratis beeld van dit perceel bezorgen, met ons watermerk. Voorbeelden en prijzen: https://plotflight.com/nl",
  "Zal ik u dat beeld sturen?",
].join("\n\n");
export function mailBe(l: ListingBe): { subject: string; body: string; details: Detail[] } {
  const what = `${l.kind} van ${l.size}`;
  return {
    subject: `${l.kind[0].toUpperCase()}${l.kind.slice(1)} in ${l.place}, ${l.size}`,
    body: `Goedendag,\n\nOp uw website staat ${what} in ${l.place} te koop. Op foto's is moeilijk te zien waar het perceel precies begint en hoe het in de omgeving ligt. Ik vond op de pagina geen video.\n\n${TEXT_BE}`,
    details: [{ inMail: what, quote: l.sizeQuote, sourceUrl: l.url }, { inMail: `in ${l.place}`, quote: l.placeQuote, sourceUrl: l.url }],
  };
}
