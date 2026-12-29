// PlotFlight's cold mail: the standard wording, one inline still of another property, and the HTML part (29 Dec, Jarne:
// the mails must be "zo professioneel mogelijk"). The first paragraph stays written per listing; this file holds what is
// the same for everyone. Pure, apart from reading our own picture files (made by src/scripts/plotMailStills.ts).
//
// The still is of ANOTHER property and its caption says so, in both parts of the mail. It sits inside the mail (cid):
// Outlook blocks remote pictures, and a picture loaded from our server would tell us who opened the mail.
// Test: half the prospects get the still, half the same mail without it (vendor numbers on pictures in cold mail
// disagree). Both halves have the same words and the same layout, so the still with its caption is the only difference.
import { readFileSync } from "node:fs";
import { draftVariant } from "./crashMail.js";

// ------------------------------------------------------------------ the wording
export const NOUNS = ["tract", "parcel", "property", "land"] as const;
/** What follows the personal first paragraph. No sign-off: the footer carries the sender's name and address. */
export const standardText = (noun: (typeof NOUNS)[number]) => [
  "We turn a listing like this into a short 3D flyover, made from public maps and aerial photos, without a drone. The outline of the land is drawn in. It is not a survey.",
  `I can make you a free preview still of ${noun === "land" ? "the land" : `this ${noun}`}, with our watermark. The full video with a one-page fact sheet is $99 and arrives within 24 hours of payment. Examples: https://plotflight.com`,
  "Shall I send you the still?",
].join("\n\n");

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
export type PlotVariant = "still" | "plain";
/** Half each, stable per prospect. */
export const plotVariant = (prospectId: string): PlotVariant => (draftVariant(prospectId) === "v2" ? "still" : "plain");

// ------------------------------------------------------------------ the message
export interface InlineStill { filename: string; content: Buffer; contentType: string; cid: string; contentDisposition: "inline" }
/** The body with the caption as its own paragraph, under the one that says what we make. */
export function withCaption(body: string, slug: StillSlug): string {
  const p = body.split(/\n{2,}/), at = p.findIndex((x) => /flyover/i.test(x));
  p.splice(at < 0 ? Math.min(2, p.length) : at + 1, 0, caption(slug));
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
export function plotHtml(text: string, slug: StillSlug | null): { html: string; attachments?: InlineStill[] } {
  const cut = text.lastIndexOf("\n--\n");
  const [main, foot] = cut < 0 ? [text, ""] : [text.slice(0, cut), text.slice(cut + 4)];
  const x = slug ? PLOT_STILLS[slug] : null, cid = `${slug}@plotflight.com`;
  const paras = main.trim().split(/\n{2,}/).map((p) => (x && p === caption(slug!)
    ? `<p style="margin:0 0 16px;font-size:13px;line-height:1.5"><img src="cid:${cid}" width="480" height="${x.height}" alt="${esc(x.alt)}" style="display:block;width:100%;max-width:480px;height:auto;border:0;margin:0 0 6px">${esc(p)}</p>`
    : `<p style="margin:0 0 16px">${linked(p)}</p>`));
  const [sender = "", ...rest] = foot.trim().split("\n");
  const footer = foot ? `<p style="margin:0 0 16px">${esc(sender)}</p><p style="margin:24px 0 0;font-size:12px;line-height:1.5">${rest.filter((l) => l.trim()).map(linked).join("<br>")}</p>` : "";
  return {
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;max-width:560px">${paras.join("")}${footer}</div>`,
    ...(slug ? { attachments: [{ filename: `example-${slug}.jpg`, content: readFileSync(new URL(`../plotflight/mail/${slug}.jpg`, import.meta.url)), contentType: "image/jpeg", cid, contentDisposition: "inline" as const }] } : {}),
  };
}
