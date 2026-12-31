// PlotFlight outreach, the pure rules (25 Dec: the mailbox hello@plotflight.com is on its way and the Brain could only
// send Crash Explainer mail). A separate stream on purpose, not a `stream` field on Crash Explainer's tables: that sender
// loops over every mailbox, counts every event together and signs with its own name, address and unsubscribe link, so
// one missed filter would mail lawyers from plotflight.com or change a live warm-up. Here nothing is shared but pure
// helpers: the address check (crashVerify), the bounce rules (crashBounces), working hours and holidays (crashSending).
// No database and no network in this file; lib/plotSending.ts does the work.
import { isRoleLocal } from "./crashAddress.js";
import { countryRule, leadTimeZone } from "./crashCountries.js";
import { quickReplyLabel } from "./crashExplainer.js";
import { classifyInbound } from "./crashIntake.js";
import type { OutgoingMessage } from "./crashSending.js";
import { wordCount } from "./crashMail.js";
import { BASE_PRICE, KIT_PACKAGES, KIT_PRICE } from "./plotflight.js";
import { type OwnCaption, type OwnStill, examplePicture, ownCaption, ownPicture, plotHtml, stillFor, stillWordIssues, withCaption } from "./plotStills.js";

export const SITE_URL = "https://plotflight.com";
export const UNSUB = "{{UNSUBSCRIBE_URL}}";
export const KINDS = ["land_broker", "land_investor", "estate_agent", "notary", "other"] as const;

// ------------------------------------------------------------------ settings
export interface CountryOpening { basis: string }
export interface OutreachSettings {
  /** The switch; off by default. */
  enabled: boolean;
  /** The street address in every footer (CAN-SPAM). Empty = nothing may be sent. */
  postalAddress: string;
  senderName: string;
  /** Countries opened by hand, each with the legal basis in words; the US needs none. */
  countryRules: Record<string, CountryOpening>;
}
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
export function outreachSettings(raw: unknown): OutreachSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rules: Record<string, CountryOpening> = {};
  for (const [k, v] of Object.entries((r.countryRules ?? {}) as Record<string, unknown>)) {
    const basis = str((v as { basis?: unknown } | null)?.basis, 400);
    if (/^[A-Z]{2}$/.test(k) && basis.length >= 20) rules[k] = { basis };
  }
  return { enabled: r.enabled === true, postalAddress: str(r.postalAddress, 200), senderName: str(r.senderName, 60).replace(/["<>]/g, "") || "Jarne, PlotFlight", countryRules: rules };
}

/** Null when the footer may carry this address. CAN-SPAM (16 CFR 316.2(p)): a street address, PO box or registered mailbox. */
export function postalAddressIssue(a: string): string | null {
  const ok = a.length >= 20 && a.split(",").length >= 3 && /\d/.test(a) && /\d{3}\s?\d{2}|\d{4,}/.test(a) && !/\[|\]|\{|to follow|placeholder|volgt/i.test(a);
  return ok ? null : "nog geen geldig postadres (straat, nummer, postcode, land): de Amerikaanse wet CAN-SPAM eist het in elke mail; wacht op het virtueel kantoor";
}

// ------------------------------------------------------------------ warm-up
/** docs/plotflight-mailbox-stappen.md: the domain is days old, so slower than Crash Explainer. */
const CURVE = [5, 5, 8, 8, 10, 12, 14, 16, 18, 20];
export const MAX_PER_DAY = 50;
export function warmupCap(day: number): number {
  if (day <= 0) return 0;
  return day <= CURVE.length ? CURVE[day - 1] : Math.min(MAX_PER_DAY, 20 + 5 * Math.ceil((day - CURVE.length) / 5));
}
/**
 * Today's warm-up day from what each earlier sending day really sent (oldest first). A day counts only when it used at
 * least half its cap: a mailbox that waited for drafts has not been warmed, so the calendar alone never raises the cap.
 */
export function warmupDay(sentPerDay: number[]): number {
  let day = 1;
  for (const n of sentPerDay) if (n * 2 >= warmupCap(day)) day++;
  return day;
}
/** One sending day = one New York date: every US working hour (up to Hawaii) falls on the same date there. */
export const sendingDay = (now: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export const HOURS = { workStartHour: 9, workEndHour: 17 };
export const GAP = { minGapMin: 6, maxGapMin: 18 };

// ------------------------------------------------------------------ countries
/** What the law asks where we may want to write next. Short notes, no legal advice; checked 25 Dec. */
const COUNTRY_NOTES: Record<string, { name: string; timeZone: string; law: string }> = {
  BE: { name: "België", timeZone: "Europe/Brussels", law: "reclame per mail vraagt vooraf toestemming (WER art. XII.13); het KB van 4 april 2003, art. 1, 2° zondert alleen onpersoonlijke adressen (info@) van rechtspersonen uit, voor een aanbod aan bedrijven" },
  NL: { name: "Nederland", timeZone: "Europe/Amsterdam", law: "toestemming nodig, ook van bedrijven, behalve voor adressen die het bedrijf zelf voor zulke berichten bekendmaakt (Telecommunicatiewet art. 11.7)" },
  FR: { name: "Frankrijk", timeZone: "Europe/Paris", law: "aan bedrijven alleen over hun beroep, met melding van de herkomst en een afmelding (CPCE art. L34-5, richtlijn van de CNIL)" },
  CZ: { name: "Tsjechië", timeZone: "Europe/Prague", law: "commerciële berichten vragen vooraf toestemming, ook van bedrijven (wet 480/2004, art. 7)" },
};
const US_STATES = new Set("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" "));

/**
 * May we write to this address in this country? The US: yes (opt-out law). Everywhere else: closed until a rule is set
 * by hand (settings.countryRules), and then only an impersonal address of a company. Countries Crash Explainer's
 * researched table marks "no" (Germany, Austria: consent) stay closed whatever the setting says.
 */
export function countryGate(p: { email: string; country: string; legalForm: string | null }, s: OutreachSettings): { ok: true } | { ok: false; reason: string } {
  const c = p.country.toUpperCase();
  if (c === "US") return { ok: true };
  const note = COUNTRY_NOTES[c], known = countryRule(c);
  const name = note?.name ?? known?.name ?? c;
  if (known?.allowed === "no") return { ok: false, reason: `${name}: gesloten, koude mail vraagt daar vooraf toestemming (${known.law})` };
  if (!s.countryRules[c]) return { ok: false, reason: `${name}: gesloten tot er een landregel is ingesteld (${note?.law ?? known?.law ?? "wet nog niet nagekeken"})` };
  if (!isRoleLocal(p.email.split("@")[0] ?? "")) return { ok: false, reason: `${name}: alleen een onpersoonlijk adres (info@, contact@)` };
  if (!p.legalForm) return { ok: false, reason: `${name}: geen bewijs dat dit een vennootschap is (rechtsvorm ontbreekt)` };
  return { ok: true };
}

/** The recipient's time zone, or null when it cannot be known (then the prospect is refused: we would mail at night). */
export function prospectZone(country: string, region: string | null, own: string | null): string | null {
  if (own) { try { new Intl.DateTimeFormat("en-US", { timeZone: own }); return own; } catch { return null; } }
  const c = country.toUpperCase(), r = (region ?? "").toUpperCase();
  if (c === "US") return US_STATES.has(r) ? leadTimeZone(c, r) : null;
  return COUNTRY_NOTES[c]?.timeZone ?? countryRule(c)?.timeZone ?? null;
}

// ------------------------------------------------------------------ draft checks
export interface Detail { inMail: string; quote: string; sourceUrl: string }
export interface DraftMail { subject: string; body: string; details: Detail[] }

export function cleanDetails(v: unknown): Detail[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 6).map((d) => ({ inMail: str(d?.inMail, 200), quote: str(d?.quote, 400), sourceUrl: str(d?.sourceUrl, 500) }));
}

const CLAIMS: [RegExp, string][] = [
  [/guarant|garant(ie|eer)/i, "garantie"],
  [/\b(reviews?|testimonials?|trusted by|(our|happy|satisfied) (clients?|customers?)|(hundreds|thousands|dozens) of)\b/i, "klanten of beoordelingen"],
  [/\b(leading|world[- ]class|number one|top[- ]rated|award[- ]winning|the best|most (accurate|trusted|popular))\b|#\s?1\b/i, "superlatief"],
  [/\bsells? (faster|quicker|sooner|for more)|\b(more|extra) (buyers|offers|leads|sales|views|clicks|inquiries)\b|\b(boosts?|doubles?|triples?|increases? (your|the|sales|views|interest))\b/i, "resultaat"],
  [/\d\s?(%|percent\b|x (more|faster|as)\b)/i, "percentage of factor"],
  [/survey[- ](accurate|grade|precise|exact|quality)|\b(exact|precise|legal) (boundar|property line)/i, "nauwkeurigheid van een landmeter"],
];
const NO_DRONE = /\b(without (a |any )?|zonder (een )?|no |not (from |made with )?(a )?|drone[- ]free|instead of (a )?)(drone)?( (footage|video|flight|pilot))?/gi;
const LINKS = /\b(?:https?:\/\/|www\.)[^\s)>"\]]+|\b[a-z0-9-]+\.(?:com|net|org|land|io|co|be|eu)\b[^\s)>"\]]*/gi;
export const NUMBER = /\$?\d[\d,]*(?:\.\d+)?/g;
export const plainNumber = (n: string) => n.replace(/[$,]/g, "").replace(/\.0+$/, "");
/** Numbers that are ours: the prices, the 24 hours, the kit and the sizes of the bundles and the plan. */
const PRICES = new Set([...Object.values(BASE_PRICE).map(String), String(KIT_PRICE), ...KIT_PACKAGES.map((k) => String((BASE_PRICE[k] ?? 0) + KIT_PRICE))]);
const OWN_NUMBERS = new Set(["10", "15", "24", "25"]);
/** The words and numbers a quote must share with the detail it proves. */
export const words = (s: string) => new Set((s.toLowerCase().match(/\d[\d,.]*\d|\d|[a-zà-ÿ]{4,}/g) ?? []).map((w) => w.replace(/,/g, "")));

/** With `own` (a still of their own land goes along) its caption is checked as part of the text.
 * Everything wrong with a draft (Dutch); empty = its text may be approved. The source pages and the address are checked apart. */
export function mailIssues(m: { subject: string; body: string; details: unknown }, p: { name: string; country: string; language: string }, s: OutreachSettings, own?: OwnCaption | null): string[] {
  const out: string[] = stillWordIssues(m.body, !!own);
  const body = own ? withCaption(m.body.trim(), ownCaption(own.place, own.placed)) : m.body.trim(), subject = m.subject.trim(), details = cleanDetails(m.details);
  // the specific detail and its source
  if (!details.length) out.push("geen specifiek detail met bron (details: [{ inMail, quote, sourceUrl }])");
  for (const d of details) {
    const label = `detail "${d.inMail.slice(0, 40)}"`;
    if (!/^https:\/\/[^\s]+\.[a-z]{2,}/i.test(d.sourceUrl)) out.push(`${label}: geen geldige bron (https)`);
    if (d.inMail.length < 6 || !body.replace(/\s+/g, " ").includes(d.inMail)) out.push(`${label} staat niet in de mail`);
    const q = words(d.quote), name = words(p.name);
    if (d.quote.length < 12 || ![...words(d.inMail)].some((w) => q.has(w) && !name.has(w))) out.push(`${label}: het citaat van de bron dekt het detail niet`);
  }
  // no claim we cannot prove
  for (const [re, what] of CLAIMS) { const hit = re.exec(`${subject}\n${body}`); if (hit) out.push(`bewering die we niet kunnen bewijzen (${what}): "${hit[0]}"`); }
  if (/\bdrones?\b|\bwe (fly|flew|film(ed)?)\b/i.test(body.replace(NO_DRONE, " "))) out.push("we vliegen geen drone: zeg alleen dat het zonder drone is");
  if (/\bfree\b(?![^.?!\n]{0,30}\b(preview|still|frame|image)\b)/i.test(body.replace(/drone[- ]free|feel free/gi, " "))) out.push("gratis mag alleen over het voorbeeldbeeld (preview still) gaan");
  if (/\b24[ -]?(hours?|h|uur|uren)\b/i.test(body) && !/\b(pay|paid|payment|betal\w*)\b/i.test(body)) out.push("24 uur telt vanaf de betaling: zeg dat erbij");
  const noLinks = body.replace(LINKS, " ");
  const sourced = new Set(details.flatMap((d) => d.quote.match(NUMBER) ?? []).map(plainNumber));
  for (const n of new Set(noLinks.match(NUMBER) ?? [])) {
    const v = plainNumber(n);
    if (sourced.has(v) || (n.startsWith("$") ? PRICES.has(v) : v.length < 2 || OWN_NUMBERS.has(v))) continue;
    out.push(`getal ${n} staat in geen enkele bron${n.startsWith("$") ? " en is geen prijs van ons" : ""}`);
  }
  // plain text, one link of our own at most
  if (/<\/?[a-z][^>]*>|\*\*|\]\(|^#{1,4} /im.test(body)) out.push("geen platte tekst (HTML of opmaak)");
  const links = body.match(LINKS) ?? [];
  if (links.some((u) => !/^(https?:\/\/)?(www\.)?plotflight\.com(\/|$|[?#.,])/i.test(u))) out.push("link naar een andere site dan plotflight.com");
  if (links.length > 1) out.push("hoogstens één link");
  if (/unsubscribe|\{\{/i.test(body)) out.push("de afmeldregel en het adres komen er vanzelf onder: laat ze uit de tekst");
  // length and subject
  const n = wordCount(m.body.trim());   // without a caption, as for the example stills
  if (n < 30) out.push(`te kort (${n} woorden, minstens 30)`);
  if (n > 130) out.push(`te lang (${n} woorden, hoogstens 130)`);
  if (subject.length < 6 || subject.length > 60 || /^\s*(re|fwd?|fw)\s*:/i.test(subject) || /urgent|act now|free|last chance|final notice|!/i.test(subject) || (subject.length > 8 && subject === subject.toUpperCase()))
    out.push("onderwerp: 6 tot 60 tekens, eerlijk, geen Re:, geen uitroepteken, geen lokwoorden of hoofdletters");
  // the footer
  if (!FOOTER[p.language]) out.push(`geen voettekst voor taal "${p.language}"`);
  const a = postalAddressIssue(s.postalAddress);
  if (a) out.push(a);
  return out;
}

const plainEntities = (s: string) => s.replace(/&nbsp;|&#160;|&#xa0;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;|&#34;/gi, '"').replace(/&#0?39;|&apos;|&rsquo;|&lsquo;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
  .replace(/&#(\d{2,6});/g, (_m, d: string) => { try { return String.fromCodePoint(Number(d)); } catch { return " "; } });
/** The visible text of a page or an HTML mail. */
export const visibleText = (html: string) => plainEntities(html.replace(/<(script|style|template|noscript|head)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, " ").replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d)>/gi, "\n").replace(/<[^>]*>/g, "\u0000"));
const squash = (s: string) => s.replace(/\u0000/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, "").toLowerCase();
/** Are these words literally on the page (markup, spacing and quote style aside)? */
export const quoteOnPage = (quote: string, html: string): boolean => quote.trim().length > 0 && squash(visibleText(html)).includes(squash(quote));

// ------------------------------------------------------------------ the message
/** `about`: the page that says who we are and how a stranger can check that (only where it exists in that language). */
const FOOTER: Record<string, { ad: string; out: string; about?: string }> = {
  en: { about: `Who we are and how to check us: ${SITE_URL}/about`, ad: "This is a commercial message (advertisement).", out: `Unsubscribe with one click: ${UNSUB} or reply "unsubscribe"; we will not e-mail you again.` },
  nl: { ad: "Dit is een commercieel bericht (reclame).", out: `Afmelden met één klik: ${UNSUB} of antwoord "unsubscribe"; we mailen u dan niet meer.` },
};
export const unsubscribeUrl = (token: string) => `${SITE_URL}/u/${encodeURIComponent(token)}`;

/**
 * The complete message: text with footer, and the RFC 8058 one-click opt-out on plotflight.com's own address. With a
 * `variant` (lib/plotStills.ts) also an HTML part of the same words; "still" adds one picture of another property with
 * its caption, in both parts; "own" the still of their own listing (`own`) with its caption. The caption comes in here, after the checks on the draft, because its figures are ours.
 */
export function buildPlotMessage(o: { to: string; from: string; subject: string; body: string; token: string; mailId: string; language: string; region?: string | null; variant?: string | null; own?: OwnStill | null; s: OutreachSettings }): OutgoingMessage {
  const f = FOOTER[o.language] ?? FOOTER.en, url = unsubscribeUrl(o.token);
  const body = o.body.trim().replace(/\n{3,}/g, "\n\n");
  if (o.variant === "own" && !o.own) throw new Error("het eigen beeld van deze mail ontbreekt");   // its words speak of the picture
  const picture = o.variant === "own" ? ownPicture(o.own!, o.mailId) : o.variant === "still" && o.language === "en" ? examplePicture(stillFor(o.region, `${o.subject}\n${body}`)) : null;
  const text = `${picture ? withCaption(body, picture.caption) : body}\n\n--\n${o.s.senderName}\n${o.s.postalAddress}${f.about ? `\n${f.about}` : ""}\n\n${f.ad}\n${f.out.replace(UNSUB, url)}\n`;
  return {
    from: `"${o.s.senderName.replace(/["\r\n]/g, "")}" <${o.from}>`,
    to: o.to,
    subject: o.subject.replace(/[\r\n]+/g, " ").trim(),
    text,
    ...(o.variant ? plotHtml(text, picture) : {}),
    headers: {
      "List-Unsubscribe": `<mailto:${o.from}?subject=${encodeURIComponent(`unsubscribe ${o.token}`)}>, <${url}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      "X-PlotFlight-Mail-Id": o.mailId,
    },
  };
}

// ------------------------------------------------------------------ incoming mail
export type InKind = "hard_bounce" | "soft_bounce" | "complaint" | "unsubscribe" | "reply" | "auto_reply" | "report" | "other";
export interface InMail { kind: InKind; from: string; subject: string; text: string; recipient: string | null; mailId: string | null; token: string | null; detail: string; refs: string[]; messageId: string | null }

const splitPart = (raw: string): [string, string] => { const m = /\r?\n\r?\n/.exec(raw); return m ? [raw.slice(0, m.index), raw.slice(m.index + m[0].length)] : [raw, ""]; };
const headerOf = (head: string, name: string) => {
  const m = new RegExp(`^${name}:[ \\t]*(.*(?:\\r?\\n[ \\t].*)*)`, "im").exec(head);
  return m ? m[1].replace(/\r?\n[ \t]+/g, " ").trim() : "";
};
const decodeBytes = (b: Buffer, charset: string) => { try { return new TextDecoder(charset || "utf-8").decode(b); } catch { return b.toString("utf8"); } };
const qp = (s: string) => Buffer.concat(s.replace(/=\r?\n/g, "").split(/(=[0-9A-F]{2})/i).map((x) => (/^=[0-9A-F]{2}$/i.test(x) ? Buffer.from(x.slice(1), "hex") : Buffer.from(x, "utf8"))));
const decodeWords = (s: string) => s.replace(/\?=\s+=\?/g, "?==?").replace(/=\?([^?\s]+)\?([BQ])\?([^?]*)\?=/gi, (_m, cs: string, enc: string, t: string) =>
  decodeBytes(enc.toUpperCase() === "B" ? Buffer.from(t, "base64") : qp(t.replace(/_/g, " ")), cs));

/** The readable text of a raw message: the first text/plain part, else the text of its HTML. */
export function readableText(raw: string, depth = 0): string {
  const [head, body] = splitPart(raw);
  const type = headerOf(head, "Content-Type"), enc = headerOf(head, "Content-Transfer-Encoding").toLowerCase();
  const boundary = /boundary="?([^";\r\n]+)"?/i.exec(type)?.[1];
  if (boundary && depth < 5) {
    const parts = body.split(`--${boundary}`).slice(1).filter((x) => !x.startsWith("--")).map((x) => x.replace(/^\r?\n/, ""));
    const typed = parts.map((x) => ({ x, t: headerOf(splitPart(x)[0], "Content-Type").toLowerCase() || "text/plain" })).filter((q) => !/attachment/i.test(headerOf(splitPart(q.x)[0], "Content-Disposition")));
    const pick = typed.find((q) => q.t.startsWith("text/plain")) ?? typed.find((q) => q.t.startsWith("multipart/")) ?? typed.find((q) => q.t.startsWith("text/html"));
    return pick ? readableText(pick.x, depth + 1) : "";
  }
  const cs = /charset="?([^";\s]+)/i.exec(type)?.[1] ?? "utf-8";
  const text = enc === "base64" ? decodeBytes(Buffer.from(body, "base64"), cs) : enc === "quoted-printable" ? decodeBytes(qp(body), cs) : body;
  return (/text\/html/i.test(type) ? visibleText(text).replace(/\u0000/g, "") : text).replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").trim();
}
/** Our own footer line (29 Dec): a mail program that quotes without "> " still never makes an answer look like an opt-out. */
const OUR_OPT_OUT = /(Unsubscribe with one click|Afmelden met één klik)[\s\S]{0,400}?(e-mail you again|dan niet meer)\.?/gi;
/** What they wrote themselves, above or below the quoted mail (which holds our own word "unsubscribe"). */
export function ownWords(text: string): string {
  const lines = text.replace(OUR_OPT_OUT, "").split("\n"), out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*>/.test(l)) continue;
    if (/^-{2,}\s*(Original Message|Forwarded)/i.test(l) || /^_{10,}$/.test(l) || /^From: .+/.test(l)) break;
    // "On ... wrote:" (one or two lines): with "> " under it only those lines go, else everything under it is the quote
    const two = /^(On|Op|Le|Am)\b/.test(l) ? [l, `${l} ${lines[i + 1] ?? ""}`].findIndex((x) => /(wrote|schreef|écrit|schrieb)\s*:?\s*$/.test(x.trim())) : -1;
    if (two >= 0) {
      const next = lines.slice(i + 1 + two).find((x) => x.trim());
      if (next && !/^\s*>/.test(next)) break;
      i += two;
      continue;
    }
    out.push(l);
  }
  return out.join("\n").trim();
}

/** What an incoming message is, with readable text. Bounces and complaints are read by crashIntake.classifyInbound. */
export function readInbound(raw: string): InMail {
  const c = classifyInbound(raw), [head] = splitPart(raw);
  const subject = decodeWords(headerOf(head, "Subject")), full = readableText(raw);
  const base = {
    from: c.from ?? "", subject, text: (ownWords(full) || full).slice(0, 4000), recipient: c.recipient, token: /^\s*unsubscribe\s+([A-Za-z0-9_-]{10,64})/i.exec(subject)?.[1] ?? null, detail: c.detail ?? "",
    mailId: /^X-PlotFlight-Mail-Id:\s*([A-Za-z0-9_-]+)/im.exec(raw)?.[1] ?? null,
    refs: [...new Set(`${headerOf(head, "In-Reply-To")} ${headerOf(head, "References")}`.match(/<[^<>\s]+>/g) ?? [])].slice(0, 20),
    messageId: headerOf(head, "Message-ID") || null,
  };
  if (c.kind === "hard_bounce" || c.kind === "soft_bounce" || c.kind === "complaint" || c.kind === "other") return { ...base, kind: c.kind };
  if (/report domain:/i.test(subject) && /dmarc|postmaster|report/i.test(base.from)) return { ...base, kind: "report" };
  if (base.token) return { ...base, kind: "unsubscribe" };
  const auto = headerOf(head, "Auto-Submitted");
  if ((auto && !/^no\b/i.test(auto)) || headerOf(head, "X-Autoreply") || headerOf(head, "X-Autorespond")) return { ...base, kind: "auto_reply" };
  if (quickReplyLabel(`${subject}\n${ownWords(full)}`) === "unsubscribe") return { ...base, kind: "unsubscribe" };
  return { ...base, kind: "reply" };
}
