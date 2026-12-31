// PlotFlight's nightly finder, the pure rules (29 Dec, Jarne: "altijd maximaal aantal e-mails per dag … dat mogelijk is en
// dat mag"): which firm sells land, which of its listings is current and has no video, which address it really shows, and
// the proof of the first paragraph. The model only words that paragraph: every number, place and fact word in it must be on
// the listing page, every quote literally, and a person's name never passes. What cannot be proven is refused, so a doubt
// costs a prospect, never a wrong mail. No database, no network; lib/plotFeed.ts does the work.
import { ADDRESS_MIN_SCORE, BUILDER_MIN_SCORE, addressesOnPage, isRoleLocal, scoreAddress, siteBuilder, unprotect } from "./crashAddress.js";
import { US_STATES } from "./crashLearning.js";
import { wordCount } from "./crashMail.js";
import { NUMBER, type Detail, plainNumber, quoteOnPage, visibleText, words } from "./plotOutreach.js";
import { NOUNS, standardText } from "./plotStills.js";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hostOf = (u: string) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
/** Readable lines of a page: tags become spaces, blocks become lines. */
export const pageText = (html: string) =>
  visibleText(html).replace(/\u0000/g, " ").replace(/[\u2018\u2019]/g, "'").replace(/[^\S\n]+/g, " ").replace(/ *\n\s*/g, "\n").trim();

// ------------------------------------------------------------------ which firm
const LAND_NAME = /\b(lands?|farmlands?|ranchlands?|timberlands?|ranch(es)?|farms?|acreages?|acres?|timber|rural|hunting|outdoors?|whitetail|wildlife|recreational|country|homestead|plantations?|sporting)\b/i;
const OTHER_TRADE = /\b(state farm|farm bureau|title|survey\w*|insurance|mortgage|property management|apartments?|rentals?|landscap\w*|cemetery|storage)\b/i;
/** A name that points to land, in whole words ("Cleveland" and "Island" do not). */
export const landName = (name: string | null | undefined) => !!name && LAND_NAME.test(name) && !OTHER_TRADE.test(name);

/** Overpass: estate offices with a website in one US state; the coarse name filter is repeated in whole words by landName. */
export function osmLandQuery(state: string): string {
  if (!/^[A-Z]{2}$/.test(state)) throw new Error(`Geen staatcode: ${state}`);
  const sel = 'nwr["office"~"^(estate_agent|real_estate|real_estate_agent)$"]["name"~"land|ranch|farm|acre|timber|rural|hunting",i]';
  return `[out:json][timeout:60];area["ISO3166-2"="US-${state}"]->.a;(${sel}["website"](area.a);${sel}["contact:website"](area.a););out tags center 3000;`;
}

const SHARED = ["facebook.com", "instagram.com", "linkedin.com", "linktr.ee", "google.com", "yelp.com", "zillow.com", "realtor.com", "trulia.com", "homes.com", "landwatch.com", "land.com", "landsofamerica.com", "landandfarm.com",
  "landsearch.com", "remax.com", "kw.com", "kellerwilliams.com", "coldwellbanker.com", "coldwellbankerhomes.com", "century21.com", "compass.com", "exprealty.com", "bhhs.com", "era.com", "sothebysrealty.com", "unitedcountry.com", "howardhanna.com", "elliman.com", "homesmart.com", "weichert.com"];
/** A profile on a portal or a national network: not a site of the firm itself. */
export const sharedHost = (host: string) => { const h = host.toLowerCase().replace(/^www\./, ""); return SHARED.some((d) => h === d || h.endsWith(`.${d}`)); };

const count = (re: RegExp, t: string) => (t.match(re) ?? []).length;
/** The firm's own pages speak at least twice as much about land as about houses. */
export function mainlyLand(pages: string[]): boolean {
  const t = pages.map(pageText).join("\n").replace(/^\s*home\s*$/gim, " ");
  const land = count(/\b(land|acres?|acreage|ranch(es)?|ranchland|farms?|farmland|timber(land)?|tracts?|pasture|hunting)\b/gi, t);
  const house = count(/\b(homes?|houses?|condos?|condominiums?|townho\w+|bedrooms?|beds?|baths?|apartments?|residential|luxury|waterfront homes?)\b/gi, t);
  return land >= 5 && land >= 2 * house;
}

// ------------------------------------------------------------------ which listing
const ACRES = /((?:\d[\d,]*)?\.\d+|\d[\d,]*)\s*-?\s*(?:\+\s*\/\s*-|±|\+|-)?\s*(?:acres?|ac)\b/gi;
const acresIn = (t: string) => [...t.matchAll(ACRES)].map((m) => Number(m[1].replace(/,/g, ""))).filter((n) => n > 0);
const hasAcres = (t: string) => acresIn(t).length > 0;
const SOLD_LINK = /\b(sold|pending|under contract|leased)\b/i;

/** A page that lists several properties ("/listings/", "/properties.html"), never one with a number in its name. */
export function isIndexUrl(url: string): boolean {
  let last = "";
  try { last = decodeURIComponent(new URL(url).pathname).replace(/\/$/, "").split("/").pop()!.replace(/\.\w{3,5}$/, "").toLowerCase(); } catch { return false; }
  return !/\d|sold/.test(last) && /^((our|all|current|active|available|featured)-)?(listings?|property|properties|property-search|lands?|ranch(es)?|farms?|acreage|inventory|tracts|parcels|for-sale|(land|ranches|farms|properties|acreage|tracts|property|hunting-land|timber-?land)-for-sale)$/.test(last);
}
/** Links to single listings (the best first) and to pages with listings, on the same site only; sold ones left out. */
export function listingLinks(html: string, pageUrl: string): { details: string[]; indexes: string[] } {
  const host = hostOf(pageUrl), score = new Map<string, number>(), sold = new Set<string>(), indexes = new Set<string>();
  for (const m of html.replace(/<!--[\s\S]*?-->/g, " ").matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1]?.trim().replace(/&amp;/g, "&");
    if (!href || /^(mailto|tel|javascript):|^#/i.test(href)) continue;
    let u: URL;
    try { u = new URL(href, pageUrl); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || hostOf(u.href) !== host || /\.(pdf|jpe?g|png|gif|webp|svg|docx?|zip|mp4|km[lz])$/i.test(u.pathname)) continue;
    u.protocol = "https:"; u.hash = "";
    const url = u.href, path = u.pathname.toLowerCase();
    if (path === "/" || url === pageUrl) continue;
    const label = `${pageText(m[2])} ${[...m[2].matchAll(/\balt\s*=\s*["']([^"']*)["']/gi)].map((x) => x[1]).join(" ")}`;
    if (SOLD_LINK.test(label) || /\bsold\b/.test(path)) { sold.add(url); continue; }
    if (isIndexUrl(url)) { indexes.add(url); continue; }
    if (/\/(category|tag|type|property-type|status|page|agents?|team|state|county|features?|locations?|blog|news)\//.test(path)) continue;
    const s = (hasAcres(`${label} ${path.replace(/[-_/]/g, " ")}`) ? 3 : 0)
      + (/\/(propert(y|ies)|listings?|lands?|ranch(es)?|farms?|for-sale|tracts?|parcels?|real-estate|inventory)\/(?:[^/]+\/)*[^/]{6,}\/?$/.test(path) ? 2 : 0);
    if (s >= 2) score.set(url, Math.max(score.get(url) ?? 0, s));
  }
  return { details: [...score].filter(([u]) => !sold.has(u)).sort((a, b) => b[1] - a[1]).map(([u]) => u), indexes: [...indexes] };
}

/** Why a firm or its listing fell off; shown on the dashboard as they are. */
export const DROP = {
  name: "naam wijst niet op grond", shared: "geen eigen site (portaal of netwerk)", robots: "robots.txt laat ons niet toe", down: "site gaf geen antwoord", blocked: "site weigert onze lezer",
  houses: "vooral huizen, geen kavel gevonden", refuses: "wil geen ongevraagde mails", address: "geen zichtbaar adres op eigen domein", suppressed: "afgemeld of al bekend adres", mail: "adres ontvangt geen mail",
  noListing: "geen kavelpagina gevonden", overview: "alleen een overzichtspagina, geen pagina per kavel", acres: "kavel zonder acres (minstens 2)", sold: "kavel verkocht of in optie", lease: "te huur, niet te koop",
  form: "geen bewijs dat het een vennootschap is", sale: "geen teken dat de kavel te koop staat", home: "huis in plaats van grond", video: "heeft al een video", unsurveyed: "kavel moet nog opgemeten worden", parcel: "perceel niet te tekenen (geen kaartgegevens, andere staat)", closed: "ligt in een staat die we overslaan", proof: "eerste alinea niet te bewijzen",
} as const;
export type DropReason = (typeof DROP)[keyof typeof DROP];

/** States whose parcel outlines we can look up ourselves. */
export const DRAWABLE_STATES = ["TX", "FL", "MT", "CO"];
/** No mail about land here (Jarne, 30 Dec): North Carolina asks a surveyor's licence for measured maps. */
export const CLOSED_STATES = ["NC"];
export const MIN_ACRES = 2;
const STATE_ANY = [...Object.values(US_STATES)].sort((a, b) => b.length - a.length).concat(Object.keys(US_STATES)).join("|");
const STATE_AT = new RegExp(`(?:,|\\bCounty)\\s+(${STATE_ANY})\\b(?!\\s+County)`);
const stateCode = (s: string) => (US_STATES[s] ? s : Object.keys(US_STATES).find((k) => US_STATES[k] === s) ?? null);

const RELATED = /<h[2-6]\b[^>]*>(?:\s|<[^>]+>)*(?:[^<]{0,30}\b)?(similar|related|other|more|nearby|featured|recent|additional)\s+(land|listings?|properties|ranches|farms|tracts|parcels)|you (may|might) also (like|be interested)/i;
/** The listing itself: from its heading to the related listings or the footer. `before` = just above it, where a status badge sits. */
function listingPart(html: string): { title: string; main: string; before: string } {
  const clean = html.replace(/<!--[\s\S]*?-->/g, " ");
  const heads = [...clean.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const head = heads.find((h) => hasAcres(pageText(h[1])) || LAND_NAME.test(pageText(h[1]))) ?? heads.at(-1);
  const from = head?.index ?? Math.max(0, clean.search(/<body\b/i));
  const rest = clean.slice(from), ends = [rest.slice(1).search(RELATED), rest.slice(1).search(/<footer\b/i)].filter((i) => i >= 0);
  const title = head ? pageText(head[1]) : pageText(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(clean)?.[1] ?? "");
  return { title: title.replace(/\s+/g, " ").slice(0, 200), main: ends.length ? rest.slice(0, Math.min(...ends) + 1) : rest, before: clean.slice(Math.max(0, from - 3000), from) };
}

const BADGE = /<(?!(?:a|option|li|label|button)\b)[a-z][^>]*>\s*(sold|pending|sale pending|under contract|under option|contingent|off[- ]market|closed)\s*<\//i;
const isSold = (title: string, text: string, main: string, before: string, html: string) =>
  /\b(sold|pending|under contract|under option|contingent|off[- ]market|auction)\b/i.test(title) || /\bSOLD\b/.test(text)
  || /\b(sale pending|pending sale|under contract|under option|no longer available|off[- ]market|has (been )?sold|recently sold)\b|\bstatus\W{0,12}(sold|pending|contingent|closed|inactive|expired|withdrawn|leased)\b/i.test(text)
  || /\bhighest bidder\b|\b(land |online |public |farm |farmland )?auction (date|terms|will be|is scheduled|ends|closes|starts|begins)\b/i.test(text) // over before our film arrives
  || BADGE.test(before) || BADGE.test(main) || /\b(class|alt)\s*=\s*["'][^"']*\b(sold|under-contract|sale-pending)\b/i.test(main) || /schema\.org\/(SoldOut|OutOfStock|Discontinued)/i.test(html);
/** Anything on the page that is or plays a video; a link to the firm's YouTube channel is none. */
export const VIDEO_CODE = /youtube(-nocookie)?\.com\/(embed|watch|shorts|live|v\/|iframe_api)|youtu\.be\/|player\.vimeo|vimeo\.com\/(video\/)?\d|<video\b|\.(mp4|webm|mov|m3u8)\b|matterport|wistia|\bdata-(video|youtube|vimeo)[\w-]*\s*=\s*["'][^"']+["']|["']video[_-]?(url|id|src|link)["']\s*:\s*["'][^"']+["']/i;
export const VIDEO_WORDS = /\bvideo tour|\b(drone|aerial|property|listing) video|\b(watch|play|view|see) (the |our |this )?([a-z]+ )?video|\bvirtual tour|\b3d tour|\bflyover/i;

export interface Listing { url: string; title: string; acres: number[]; main: string; text: string; state: string | null; parcel: string }
/** One listing page: may we write about it, and with which facts? `region` = the firm's own state, used when the page names none. */
export function judgeListing(html: string, url: string, region: string | null): { ok: true; listing: Listing } | { ok: false; why: DropReason } {
  const no = (why: DropReason) => ({ ok: false as const, why });
  const { title, main, before } = listingPart(html), text = pageText(main);
  const inTitle = acresIn(title), all = acresIn(text), own = [...new Set([...inTitle, ...all.slice(0, 1)])];
  const heads = new Set([...main.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)].flatMap((m) => acresIn(pageText(m[1])).slice(0, 1)));
  const links = new Set([...main.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)].filter((m) => hasAcres(pageText(m[2]))).map((m) => m[1]));
  if (heads.size >= 3 || links.size >= 3 || new Set(all).size > 12) return no(DROP.overview);
  if (!own.length || Math.max(...own) < MIN_ACRES) return no(DROP.acres);
  const labelled = /\bacres\W{0,3}(\d+(?:\.\d+)?)\b(?!\s*(?:acres?|ac)\b)/i.exec(text)?.[1];
  if (labelled && !inTitle.length && Number(labelled) < MIN_ACRES) return no(DROP.acres);
  if (/\b(to|must|will) be surveyed\b/i.test(`${title}\n${text}`)) return no(DROP.unsurveyed);
  if (isSold(title, text, main, before, html)) return no(DROP.sold);
  if (/\b(lease|rent)\b/i.test(title) && !/\bsale\b/i.test(title)) return no(DROP.lease);
  if (!/\$\s?\d{1,3}(,\d{3})+|\b(for sale|new listing|asking|list(ing)? price|offered (at|for))\b|\bstatus\W{0,12}(active|available)\b/i.test(`${pageText(before)}\n${text}`)) return no(DROP.sale);
  if (/\b\d+\s*(-\s*)?(beds?|bedrooms?|br|bd)\b|\bbed(room)?s?\W{0,4}\d/i.test(text) && Math.max(...own) < 20) return no(DROP.home);
  if (VIDEO_CODE.test(html) || VIDEO_WORDS.test(text)) return no(DROP.video);
  const named = STATE_AT.exec(`${title}\n${text}`)?.[1], state = named ? stateCode(named) : region;
  const mapped = /\.km[lz]\b/i.test(main) || /-?\d{2}\.\d{4,}\s*°?\s*,\s*-?\d{2,3}\.\d{4,}/.test(text) || /\b(APN|PIN|tax id|geo id|property id|parcel\s*(id|number|no\.?|#))\W{0,8}(?=[\w.-]*\d)[\w.-]{5,}/i.test(text);
  if (state && CLOSED_STATES.includes(state)) return no(DROP.closed);
  if (!mapped && !(state && DRAWABLE_STATES.includes(state))) return no(DROP.parcel);
  return { ok: true, listing: { url, title, acres: own, main, text, state, parcel: mapped ? "kaartgegevens op de pagina" : `percelen van ${US_STATES[state!]} zijn openbaar` } };
}

// ------------------------------------------------------------------ which address and greeting
export const NEVER_LOCAL = /^(careers?|jobs?|hr|recruit\w*|privacy|legal|support|webmaster|accounting|billing|press|media|abuse|dmca|no-?reply)$/;
/** The address to write to: the listing's own agent, else a general one, else another one the firm shows. Null = none good enough. */
export function firmAddress(pages: { url: string; text: string }[], listingUrl: string | null): { email: string; page: string } | null {
  const min = pages.some((p) => siteBuilder(p.text)) ? BUILDER_MIN_SCORE : ADDRESS_MIN_SCORE;
  const all = pages.flatMap((p) => addressesOnPage(p.text, p.url).map((a) => {
    const local = a.email.split("@")[0];
    return { email: a.email, page: p.url, local, score: scoreAddress([{ where: a.where, contactPage: /contact/i.test(p.url) }]), rank: isRoleLocal(local) ? 2 : p.url === listingUrl ? 3 : 1 };
  })).filter((a) => a.score >= min && !NEVER_LOCAL.test(a.local)).sort((a, b) => b.rank - a.rank || b.score - a.score);
  return all[0] ? { email: all[0].email, page: all[0].page } : null;
}

const NO_FIRST_NAME = new Set("land lands ranch farm sales sale office team broker brokers realty info contact texas email call phone listing real estate the our property hunting timber".split(" "));
/** The person whose address this is, only when the page shows the name right next to it and the address is built from that name. */
export function contactFor(html: string, email: string, firm: string): { first: string; full: string } | null {
  const text = pageText(unprotect(html).replace(/<a\b[^>]*href\s*=\s*["']\s*mailto:([^"'?]+)[^>]*>/gi, "$& $1 "));
  const local = email.split("@")[0].toLowerCase().replace(/[^a-z]/g, ""), found = new Set<string>(), own = new Set(firm.toLowerCase().split(/[^a-z]+/));
  for (let at = text.toLowerCase().indexOf(email); at >= 0; at = text.toLowerCase().indexOf(email, at + 1))
    for (const m of text.slice(Math.max(0, at - 250), at + email.length + 150).matchAll(/\b([A-Z][a-z]+)(?=[ \t]+(?:[A-Z]\.?[ \t]+)?([A-Z][A-Za-z'-]+))/g)) {
      const f = m[1].toLowerCase(), l = m[2].toLowerCase().replace(/[^a-z]/g, "");
      if (NO_FIRST_NAME.has(f) || own.has(f)) continue;
      if ([f, f + l, f[0] + l, f + l[0]].includes(local)) found.add(`${m[1]} ${m[2]}`);
    }
  if (found.size !== 1) return null;
  const full = [...found][0];
  return { first: full.split(" ")[0], full };
}

// ------------------------------------------------------------------ the first paragraph
export const NO_VIDEO = "I did not find a video on the page.";
export interface Intro { paragraph: string; subject: string; noun: string; quotes: string[] }
export interface Proven { issues: string[]; subject: string; body: string; details: Detail[] }

/** Words that say nothing about the land itself. Every other word of three letters or more must be on the page. */
const NEUTRAL = new Set(`the and for are was were has have had its you your our this that these those with from into onto but how what where when which while who can cannot could would
 all any each both also only just still very such than then there their they them one other others listing listings listed list page mention mentions mentioned describe describes described say says show shows shown give gives
 name names noted notes note photo photos photograph photographs picture pictures image images aerial map maps alone buyer buyers someone anyone people person reader hard harder difficult easy easily tell judge see seen
 understand follow read reads reading picture where land tract parcel property acre acres ground lie lies laid sit sits run runs fit fits together make made makes look looks like shape whole size scale relate connect
 live lives far away town visit visiting before after often usually may might about saw noticed writing being been part parts piece pieces place places overall layout sense get gets idea does
 out along begin end next setting straight above more`.split(/\s+/));
const NUMBER_WORDS: Record<string, string> = { two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12", dozen: "12", hundred: "100", thousand: "1000" };
const UNIT: Record<string, string> = { ac: "acre", acre: "acre", acres: "acre", ft: "foot", feet: "foot", foot: "foot", mile: "mile", miles: "mile", yard: "yard", yards: "yard" };
const measures = (t: string) => new Set([...t.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(?:\+\s*\/\s*-|±|\+|-)?\s*(acres?|ac|feet|foot|ft|miles?|yards?)\b/gi)].map((m) => `${plainNumber(m[1])} ${UNIT[m[2].toLowerCase()]}`));
const root = (w: string) => { const r = w.toLowerCase().replace(/'s?$/, "").replace(/ies$/, "y").replace(/(ing|ed|es|s|e|ly)$/, (x, _g, at: number) => (at >= 3 ? "" : x)); return r.length > 3 ? r.replace(/s$/, "").replace(/y$/, "i") : r; };
const NEUTRAL_ROOTS = new Set([...NEUTRAL].map(root));
const GEO = /\b(County|Parish|Township|Road|Rd|Street|St|Highway|Hwy|Lane|Ln|Drive|Dr|Avenue|Ave|Route|Creek|River|Lake|Bayou|Branch|Fork|Canyon|Mountains?|Mount|Plateau|Ridge|Valley|Basin|Canal|Forest|Park|Springs|Island|Bay|Prairie|Hills|Bluff|Falls|City|Crossroads)\b/;

/** Is this capitalised phrase shown on the page as a place? A name tied to an owner, or without any sign of a place, is not. */
function isPlace(phrase: string, l: Listing): boolean {
  const p = esc(phrase).replace(/ /g, "\\s+"), t = l.text;
  if (l.state && US_STATES[l.state] === phrase) return true;
  if (!new RegExp(`(^|[^A-Za-z])${p}($|[^A-Za-z])`).test(`${l.title}\n${t}`)) return false;
  if (/\b(Family|Estate|Heirs|Trust)\b/.test(phrase)) return false;
  if (new RegExp(`\\b([Oo]wners?|[Ss]ellers?|[Oo]wned by|[Ee]state of|[Hh]eirs of|[Dd]eeded to|[Pp]roperty of|[Bb]elong(s|ing) to)\\b['s]*\\s*:?\\s*(is |are |by )?${p}\\b|\\b${p}\\s+([Ff]amily|[Ee]state|[Hh]eirs|[Tt]rust)`).test(t)) return false;
  return GEO.test(phrase) || new RegExp(`\\b([Ii]n|[Nn]ear|[Oo]utside|[Aa]round|[Ww]ithin|([Nn]orth|[Ss]outh|[Ee]ast|[Ww]est)\\w*\\s+of|[Mm]iles?\\s+(of|from))\\s+(the\\s+)?${p}\\b`).test(t)
    || new RegExp(`\\b${p},?\\s+(${STATE_ANY})\\b`).test(t);
}
/** Runs of capitalised words; a comma or full stop ends a run. */
function namesIn(t: string): string[][] {
  const out: string[][] = [];
  let run: string[] = [];
  const end = () => { if (run.length) out.push(run); run = []; };
  for (const raw of t.split(/\s+/)) {
    const w = raw.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "").replace(/[\u2019]/g, "'");
    if (/^[("\u201c]/.test(raw)) end();
    if (/^[A-Z]/.test(w)) { run.push(w); if (/[,.;:!?)]$/.test(raw)) end(); } else end();
  }
  end();
  return out;
}

/** The longest piece of one sentence whose facts all come from this quote; null when the paragraph does not use it. */
function pieceFrom(paragraph: string, quote: string, firm: string): string | null {
  const q = words(quote), mine = words(firm);
  let best: { piece: string; n: number } | null = null;
  for (const s of paragraph.split(/(?<=[.!?])\s+/)) {
    const tokens = [...s.matchAll(/\S+/g)].map((m) => { const w = [...words(m[0])]; return { from: m.index, to: m.index + m[0].replace(/[,.;:!?)]+$/, "").length, facts: w.length, ok: w.every((x) => q.has(x)), own: w.some((x) => q.has(x) && !mine.has(x)) }; });
    for (let i = 0; i < tokens.length; i++) {
      if (!tokens[i].facts || !tokens[i].ok) continue;
      let n = 0, last = i, own = false;
      for (let j = i; j < tokens.length && tokens[j].ok; j++) if (tokens[j].facts) { n++; last = j; own ||= tokens[j].own; }
      if (own && (!best || n > best.n)) best = { piece: s.slice(tokens[i].from, tokens[last].to), n };
    }
  }
  return best && best.piece.length >= 6 ? best.piece.slice(0, 200) : null;
}

/** The complete draft with everything that is not proven (Dutch); empty = every word stands on the page. */
export function proveIntro(a: Intro, l: Listing, o: { firm: string; greeting: string }): Proven {
  const issues: string[] = [], add = (s: string) => { if (!issues.includes(s)) issues.push(s); };
  const paragraph = a.paragraph.replace(/\s+/g, " ").trim(), subject = a.subject.replace(/\s+/g, " ").trim(), own = `${subject}\n${paragraph}`;
  const quotes = a.quotes.map((q) => q.replace(/\s+/g, " ").trim()), quoted = quotes.join("\n"), page = `${l.title}\n${l.text}`;
  const noun = NOUNS.find((n) => n === a.noun);
  if (!noun) add(`noun moet ${NOUNS.join(", ")} zijn`);

  if (quotes.length < 2 || quotes.length > 4) add("2 tot 4 citaten nodig");
  for (const q of quotes) if (q.length < 12 || q.length > 300 || !quoteOnPage(q, l.main)) add(`citaat "${q.slice(0, 60)}" staat niet op de pagina van deze kavel (12 tot 300 tekens, letterlijk)`);
  const inQuotes = new Set((quoted.match(NUMBER) ?? []).map(plainNumber));
  for (const n of own.match(NUMBER) ?? []) if (!inQuotes.has(plainNumber(n))) add(`getal ${n} staat in geen citaat`);
  for (const w of own.toLowerCase().match(/[a-z]+/g) ?? []) if (Object.hasOwn(NUMBER_WORDS, w) && !inQuotes.has(NUMBER_WORDS[w]) && !new RegExp(`\\b${w}\\b`, "i").test(quoted)) add(`getal "${w}" staat in geen citaat`);
  const have = measures(quoted);
  for (const m of measures(own)) if (!have.has(m)) add(`"${m}" staat zo in geen citaat (getal met eenheid)`);
  const saysAcres = [...measures(paragraph)].filter((m) => m.endsWith(" acre")).map((m) => Number(m.split(" ")[0]));
  if (saysAcres.length && !saysAcres.some((n) => l.acres.includes(n))) add(`de grootte van deze kavel is ${l.acres.join(" of ")} acres; noem die, niet alleen een deel`);

  const names = [...namesIn(subject), ...namesIn(paragraph)], lower = (w: string) => NEUTRAL.has(w.toLowerCase()) || new RegExp(`\\b${esc(w.toLowerCase())}\\b`).test(page);
  for (const run of names) {
    const mine = [...run];
    while (mine.length && (mine[0].length < 2 || lower(mine[0]))) mine.shift();
    if (!mine.length || (/\d/.test(mine.join("")) && page.includes(mine.join(" ")))) continue;
    if (!isPlace(run.join(" "), l) && !isPlace(mine.join(" "), l)) add(`"${mine.join(" ")}" is op de pagina niet als plaats te herkennen: geen namen van personen of eigenaars, en plaatsen precies zoals op de pagina`);
  }
  const onPage = new Set((page.match(/[A-Za-zÀ-ÿ']+/g) ?? []).map(root)), named = new Set(names.flat().map((w) => w.toLowerCase()));
  for (const w of own.match(/[A-Za-zÀ-ÿ']{3,}/g) ?? [])
    if (!NEUTRAL.has(w.toLowerCase()) && !Object.hasOwn(NUMBER_WORDS, w.toLowerCase()) && !named.has(w.toLowerCase()) && !NEUTRAL_ROOTS.has(root(w)) && !onPage.has(root(w))) add(`woord "${w}" staat niet op de pagina`);
  if (/\b(no|not|without|none|never|nothing|lacks?)\b/i.test(own)) add("geen ontkenning over de kavel (no, not, without)");
  if (/\bvideos?\b/i.test(own)) add("schrijf niets over video: die zin komt er vanzelf bij");
  if (/^(hi|hello|dear)\b/i.test(paragraph)) add("geen aanhef: die komt er vanzelf bij");

  const intro = `${o.greeting}\n\n${paragraph} ${NO_VIDEO}`, n = wordCount(intro);
  if (n > 55) add(`te lang: ${n} woorden met aanhef en slotzin, hoogstens 55`);
  if (subject.length < 6 || subject.length > 60) add(`onderwerp: 6 tot 60 tekens (nu ${subject.length})`);
  const details = quotes.flatMap((quote): Detail[] => { const inMail = pieceFrom(paragraph, quote, o.firm); return inMail ? [{ inMail, quote, sourceUrl: l.url }] : []; });
  if (details.length < 2) add("de alinea gebruikt minder dan 2 van de citaten");
  return { issues, subject, body: `${intro}\n\n${standardText(noun ?? "property")}`, details };
}
