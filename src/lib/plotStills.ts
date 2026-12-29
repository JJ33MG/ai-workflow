// PlotFlight's cold mail: the standard wording, one inline still of another property, and the HTML part (29 Dec, Jarne:
// the mails must be "zo professioneel mogelijk"). The first paragraph stays written per listing; this file holds what is
// the same for everyone. Pure, apart from reading our own picture files (made by src/scripts/plotMailStills.ts).
//
// The still is of ANOTHER property and its caption says so, in both parts of the mail. It sits inside the mail (cid):
// Outlook blocks remote pictures, and a picture loaded from our server would tell us who opened the mail.
// Test: half the prospects get the still, half the same mail without it (vendor numbers on pictures in cold mail
// disagree). Both halves have the same words and the same layout, so the still with its caption is the only difference.
//
// Since the evening of 29 Dec a mail may carry a still of the recipient's OWN listing instead (`OwnStill`, stored per mail):
// only for a parcel that is proven (`checkOwnStill`: the wrong parcel is worse than no picture), with its own caption and
// with words that offer the full video and no longer the still that is already there.
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { draftVariant } from "./crashMail.js";

// ------------------------------------------------------------------ the wording
export const NOUNS = ["tract", "parcel", "property", "land"] as const;
/** What follows the personal first paragraph. No sign-off: the footer carries the sender's name and address. */
export const standardText = (noun: (typeof NOUNS)[number]) => [
  "We turn a listing like this into a short 3D flyover, made from public maps and aerial photos, without a drone. The outline of the land is drawn in. It is not a survey.",
  `I can make you a free preview still of ${noun === "land" ? "the land" : `this ${noun}`}, with our watermark. The full video with a one-page fact sheet is $99 and arrives within 24 hours of payment. Examples: https://plotflight.com`,
  "Shall I send you the still?",
].join("\n\n");

/** The same place in the mail when the still of their own land is already in it. */
export const ownText = (noun: (typeof NOUNS)[number]) => [
  `We turn a listing like this into a short 3D flyover, made from public maps and aerial photos, without a drone. Below is a free preview still of ${noun === "land" ? "the land" : `this ${noun}`}.`,
  "The full video with a one-page fact sheet is $99 and arrives within 24 hours of payment. Examples: https://plotflight.com",
  `Shall I make the full video of ${noun === "land" ? "the land" : `this ${noun}`}?`,
].join("\n\n");
/** Our standard paragraphs swapped for the ones that fit the picture; the personal part and any other text stay as they are. */
export function swapStandard(body: string, own: boolean): string {
  for (const noun of NOUNS) {
    const [from, to] = own ? [standardText(noun), ownText(noun)] : [ownText(noun), standardText(noun)];
    if (body.includes(from)) return body.replace(from, () => to);
  }
  return body;
}
/** Words and picture that do not fit each other (Dutch). */
export function stillWordIssues(body: string, own: boolean): string[] {
  if (own && /\b(can|could|will|would|shall|should|may|let) (I|we|me|us)\b[^.?!]{0,60}\b(still|preview)\b|\bI(?:'d| can| could| will|'ll| would)[^.?!]{0,60}\b(still|preview)\b/i.test(body)) return ["de tekst biedt nog een beeld aan dat er al bij zit"];
  if (!own && /\b(below|above|attached|here) is\b[^.?!]{0,30}\b(still|preview|picture|image)\b/i.test(body)) return ["de tekst noemt een beeld dat er niet bij zit"];
  return [];
}

// ------------------------------------------------------------------ their own listing
export const PROOFS = ["tax_id", "listing_map", "coordinates"] as const;
export const PLACED = ["public_map", "listing_map"] as const;
export const OWN_MAX_BYTES = 150_000;
/** The official acres may differ this much from the listed ones. */
const ACRES_OFF = 0.03;
export interface OwnCaption { place: string; placed?: string | null }
export interface OwnStill extends OwnCaption { height: number; jpeg: Buffer }
export const ownCaption = (place: string, placed?: string | null) => placed === "listing_map"
  ? `Your ${place}: outline from the public parcel map, placed to match the map on your listing. Preview, not a survey.`
  : `Your ${place}, drawn from the public parcel map. Preview, not a survey.`;

export interface OwnStillData { place: string; placed: string; listedAcres: number; officialAcres: number; parcelIds: string[]; proof: string; height: number }
/** May this picture be shown as their own land? The parcel must be proven by the listing page and its acres must fit. */
export async function checkOwnStill(b: Record<string, unknown>, jpeg: Buffer): Promise<({ ok: true } & OwnStillData) | { ok: false; error: string }> {
  const no = (error: string) => ({ ok: false as const, error });
  const place = typeof b.place === "string" ? b.place.trim() : "", proof = String(b.proof ?? ""), placed = String(b.placed ?? "public_map");
  const listedAcres = Number(b.listedAcres), officialAcres = Number(b.officialAcres);
  const parcelIds = Array.isArray(b.parcelIds) ? b.parcelIds.map((x) => String(x).trim()) : [];
  if (!(PROOFS as readonly string[]).includes(proof)) return no(`proof: ${PROOFS.join(" | ")} (wat op de pagina van de listing bewijst dat dit het perceel is)`);
  if (!(PLACED as readonly string[]).includes(placed)) return no(`placed: ${PLACED.join(" | ")}`);
  if (!parcelIds.length || parcelIds.length > 40 || parcelIds.some((x) => !/^(?=.*\d)[0-9A-Z.\- ]{3,40}$/i.test(x) || /[a-z]{4,}/i.test(x))) return no("parcelIds: de officiële nummers van ALLE percelen (nooit een naam)");
  if (!(listedAcres > 0) || !(officialAcres > 0)) return no("listedAcres en officialAcres zijn nodig");
  if (Math.abs(officialAcres - listedAcres) / listedAcres > ACRES_OFF) return no(`de officiële ${officialAcres} acres wijken meer dan 3% af van de ${listedAcres} van de listing: niet zeker genoeg`);
  if (place.length < 8 || place.length > 90 || /[\r\n<>]|https?:|www\./i.test(place) || !new RegExp(`^${String(listedAcres).replace(".", "\\.")}(\\+/-|±)? acres\\b`).test(place.replace(/,(?=\d{3})/g, "")))
    return no(`place: één regel die begint met "${listedAcres} acres", bv. "${listedAcres} acres on Wakelon Road"`);
  if (jpeg.length > OWN_MAX_BYTES) return no(`het beeld is ${jpeg.length} bytes, hoogstens ${OWN_MAX_BYTES}`);
  const m = await sharp(jpeg).metadata().catch(() => null);
  if (m?.format !== "jpeg" || m.width !== 960 || !m.height || m.height < 400 || m.height > 720 || m.exif) return no("het beeld moet een JPEG zijn van 960 px breed en 400 tot 720 px hoog, zonder EXIF");
  return { ok: true, place, placed, listedAcres, officialAcres, parcelIds, proof, height: Math.round(m.height / 2) };
}

// ------------------------------------------------------------------ the examples
/** Figures as on plotflight.com/examples (a test compares them). Only land; every crop leaves the buildings nearby out. */
export const PLOT_STILLS = {
  blanco: { acres: 15, county: "Blanco County", state: "Texas", height: 314, alt: "3D view of a wooded hillside with its outline drawn in, an example of another property" },
  brewster: { acres: 161.9, county: "Brewster County", state: "Texas", height: 270, alt: "3D view of dry canyon land with its outline drawn in, an example of another property" },
  hale: { acres: 76.8, county: "Hale County", state: "Texas", height: 270, alt: "3D view of flat farmland with its outline drawn in, an example of another property" },
  watauga: { acres: 20.2, county: "Watauga County", state: "North Carolina", height: 233, alt: "3D view of a wooded mountainside with its outline drawn in, an example of another property" },
  bridger: { acres: 233.4, county: "Gallatin County", state: "Montana", height: 270, alt: "3D view of mountain ranch land with its outline drawn in, an example of another property" },
} as const;
export type StillSlug = keyof typeof PLOT_STILLS;
export const caption = (slug: StillSlug) => { const x = PLOT_STILLS[slug]; return `Example of another property: ${x.acres} acres in ${x.county}, ${x.state}.`; };

const BY_STATE: [StillSlug, string][] = [
  ["bridger", "MT ID WY CO UT OR WA AK CA"],
  ["brewster", "NM AZ NV"],
  ["hale", "OK KS NE SD ND IA IL IN MN MO OH DE FL LA MS"],
  ["watauga", "NC SC VA WV TN KY GA AL PA NY NJ MD MA CT RI VT NH ME MI WI AR HI DC"],
];
/** The example nearest in kind (what the mail says about the land) and in state; Texas and unknown: the wooded hillside. */
export function stillFor(region: string | null | undefined, words: string): StillSlug {
  if (/\b(farmland|cropland|row crops?|irrigated|center pivots?|tillable)\b/i.test(words)) return "hale";
  const r = (region ?? "").toUpperCase();
  if (r === "TX" && /\b(canyons?|desert|trans-pecos|terlingua|big bend)\b/i.test(words)) return "brewster";
  return BY_STATE.find(([, states]) => r && states.split(" ").includes(r))?.[0] ?? "blanco";
}

// ------------------------------------------------------------------ the test
export type PlotVariant = "still" | "plain";   // a mail with their own still is "own", outside this test
/** Half each, stable per prospect. */
export const plotVariant = (prospectId: string): PlotVariant => (draftVariant(prospectId) === "v2" ? "still" : "plain");

// ------------------------------------------------------------------ the message
export interface InlineStill { filename: string; content: Buffer; contentType: string; cid: string; contentDisposition: "inline" }
/** The one picture of a mail, with the words under it. */
export interface MailPicture { caption: string; alt: string; height: number; cid: string; filename: string; content: () => Buffer }
export const examplePicture = (slug: StillSlug): MailPicture => ({
  caption: caption(slug), alt: PLOT_STILLS[slug].alt, height: PLOT_STILLS[slug].height, cid: `${slug}@plotflight.com`, filename: `example-${slug}.jpg`,
  content: () => readFileSync(new URL(`../plotflight/mail/${slug}.jpg`, import.meta.url)),
});
export const ownPicture = (o: OwnStill, mailId: string): MailPicture => ({
  caption: ownCaption(o.place, o.placed), alt: `3D view of your ${o.place} with the outline drawn in`, height: o.height, cid: `own-${mailId}@plotflight.com`, filename: "your-land-preview.jpg", content: () => o.jpeg,
});
/** The body with the caption as its own paragraph, under the one that says what we make. */
export function withCaption(body: string, words: string): string {
  const p = body.split(/\n{2,}/), at = p.findIndex((x) => /flyover/i.test(x));
  p.splice(at < 0 ? Math.min(2, p.length) : at + 1, 0, words);
  return p.join("\n\n");
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
/** Escaped text with its web addresses as links, shown without https://; punctuation after an address stays outside. */
const linked = (t: string) => t.split(/(https?:\/\/[^\s"<>]*[^\s"<>.,;:!?)])/)
  .map((x, i) => (i % 2 ? `<a href="${esc(x)}" style="color:inherit">${esc(x.replace(/^https?:\/\//, ""))}</a>` : esc(x))).join("").replace(/\n/g, "<br>");

/**
 * The HTML part, built from the finished text, so both parts always say the same. The layout of Crash Explainer's mail
 * (15px, footer 12px, at most 560px wide), but without any colour of our own: a mail program in dark mode then uses its
 * own light text.
 */
export function plotHtml(text: string, x: MailPicture | null): { html: string; attachments?: InlineStill[] } {
  const cut = text.lastIndexOf("\n--\n");
  const [main, foot] = cut < 0 ? [text, ""] : [text.slice(0, cut), text.slice(cut + 4)];
  const paras = main.trim().split(/\n{2,}/).map((p) => (x && p === x.caption
    ? `<p style="margin:0 0 16px;font-size:13px;line-height:1.5"><img src="cid:${x.cid}" width="480" height="${x.height}" alt="${esc(x.alt)}" style="display:block;width:100%;max-width:480px;height:auto;border:0;margin:0 0 6px">${esc(p)}</p>`
    : `<p style="margin:0 0 16px">${linked(p)}</p>`));
  const [sender = "", ...rest] = foot.trim().split("\n");
  const footer = foot ? `<p style="margin:0 0 16px">${esc(sender)}</p><p style="margin:24px 0 0;font-size:12px;line-height:1.5">${rest.filter((l) => l.trim()).map(linked).join("<br>")}</p>` : "";
  return {
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;max-width:560px">${paras.join("")}${footer}</div>`,
    ...(x ? { attachments: [{ filename: x.filename, content: x.content(), contentType: "image/jpeg", cid: x.cid, contentDisposition: "inline" as const }] } : {}),
  };
}
