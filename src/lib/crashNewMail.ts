// Crash Explainer: the new first mail (Jarne, 29 Dec: "dat er gefocust wordt om de e-mail zo goed mogelijk te maken,
// misschien met voorbeelden erin ... zo professioneel mogelijk"; 92 sent, 0 replies). The old mails described the
// animation and asked permission to show one; this one shows it: one still of our own demo inside the mail and one link
// to the page where that demo plays. The words are fixed, so Jarne approves exactly what leaves; the only thing that
// changes per firm is its name and the crash type its own website lists (CrashLead.focus). No model, no cost.
//
// Off until Jarne approved it: setting crashExplainer.settings `newMail` (default false). On: new leads get "v4" (with the
// still) or "v4p" (the same words as plain text), half each; old drafts that have not left are written again.
//
// Why the still sits inside the mail (cid) and is not loaded from our server: Outlook blocks remote pictures by default
// (support.microsoft.com, "Block or unblock automatic picture downloads"), and a picture loaded from us would show who
// opened the mail, which we do not want to know. Vendor numbers on pictures in cold mail disagree (Reply.io: 13% fewer
// replies; lemlist: no difference with 1-2 pictures), hence the half without. The text part always says the same.
// Honesty: the demo is named as an invented scenario, ours is an illustration, never a reconstruction, a result or a client.
import { readFileSync } from "node:fs";
import type { CrashSettings } from "./crashExplainer.js";
import { draftVariant, shortFirmName } from "./crashMail.js";
import type { PfSettings } from "./pfLeads.js";

export const NEW_MAIL_MAX_WORDS = 90;
export const DEMO_LINK = "https://crashexplainer.com/demo";
export const PF_SAMPLE_LINK = "https://crashexplainer.com/product-failure-exhibits#sample";
export const NEW_MAIL_LINKS = [DEMO_LINK, PF_SAMPLE_LINK];

const LISTS: Record<string, string> = {
  truck: "truck accident", motorcycle: "motorcycle accident", rideshare: "rideshare accident",
  pedestrian: "pedestrian accident", bicycle: "bicycle accident", car: "car accident",
};
type Lead = { firmName: string; focus?: string | null };
type Mail = { subject: string; body: string };
const price = (s: CrashSettings) => `$${(s.packages[0].priceUsdCents / 100).toLocaleString("en-US")}`;

export function firstMail(lead: Lead, s: CrashSettings): Mail {
  const lists = lead.focus && LISTS[lead.focus] ? `Your website lists ${LISTS[lead.focus]} cases. ` : "";
  return { subject: "Crash animation for a demand package", body: [
    `Hi ${shortFirmName(lead.firmName)} team,`,
    `${lists}When fault is disputed, words and a police sketch leave the adjuster to picture the crash. An animation shows it.`,
    `Our 43-second demo (invented scenario): ${DEMO_LINK}`,
    `We make yours from the police report, diagram and photos: ${price(s)}, first draft within 72 hours of payment. It is marked as an illustration, not an expert reconstruction.`,
    "For your first case, we send a free still of your crash within 24 hours, before you pay. Ask on that page or reply.",
  ].join("\n\n") };
}

/** The one follow-up, plain text; it stands on its own, so firms that got an older first mail can get it too. */
export function followUpMail(lead: Lead, subject: string, s: CrashSettings): Mail {
  return { subject, body: [
    `Hi ${shortFirmName(lead.firmName)} team,`,
    "A short follow-up: you can judge our crash animations on your own case before you pay.",
    `For your first case, we send one free still of your crash within 24 hours. The full video is ${price(s)}, marked as an illustration.`,
    `The 43-second demo (invented scenario) and the short request form: ${DEMO_LINK}`,
    "If this is not for you, a one-word reply is enough.",
  ].join("\n\n") };
}

/** Product-liability defense firms; their own site says they defend these cases (lib/pfLeads.ts looksLikePfDefense). */
export function pfFirstMail(firm: string | null, s: Pick<PfSettings, "priceFromUsd" | "priceToUsd">): Mail {
  const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
  return { subject: "Exhibit boards for product defense", body: [
    firm ? `Hi ${shortFirmName(firm)} team,` : "Hi team,",
    "Your website lists product liability defense. When a case turns on how a part failed, your expert's findings have to be clear to people who never held the part.",
    `A sample exhibit (fictional product): ${PF_SAMPLE_LINK}`,
    `We draw the boards and a short fly-through from your expert's report, drawings and photos. Every callout names its source. ${usd(s.priceFromUsd)} to ${usd(s.priceToUsd)} per set, fixed quote first. Illustrative, not an engineering opinion.`,
    "We sign your NDA before you send anything. Is there a matter where this would help?",
  ].join("\n\n") };
}

export type NewVariant = "v4" | "v4p";
/** Half the leads get the still, stable per lead. */
export const newVariant = (leadId: string): NewVariant => (draftVariant(leadId) === "v2" ? "v4" : "v4p");
/** A link exactly as we write it: "/demo" is not "/demonstrative-evidence...". */
const exact = (l: string) => new RegExp(`${l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w/#?-])`, "g");
/** One of the texts above (first, follow-up or product liability), told by its own link. */
export const isNewMail = (body: string) => NEW_MAIL_LINKS.some((l) => exact(l).test(body));
/** The mail promises the left-turn demo: true when the site does not have it (then the mail is held). */
export const demoMissing = (s: CrashSettings) => !s.demos.some((d) => /left-turn/i.test(d.title));
/** The text without our own two links, for the "no other link" checks. */
export const withoutOwnLinks = (t: string) => NEW_MAIL_LINKS.reduce((x, l) => x.replace(exact(l), ""), t);

// ------------------------------------------------------------------ the still and the HTML part
interface Still { file: string; cid: string; link: string; alt: string }
export const STILLS: Record<"v4" | "pf4", Still> = {
  v4: { file: "demo-left-turn.jpg", cid: "demo-left-turn@crashexplainer.com", link: DEMO_LINK, alt: "Still from our demo animation, an invented scenario: an SUV turns left across the path of a sedan" },
  pf4: { file: "sample-board.jpg", cid: "sample-board@crashexplainer.com", link: PF_SAMPLE_LINK, alt: "Part of our sample exhibit board, a fictional product: a crack at the bend of a steel bracket" },
};
export interface InlineStill { filename: string; content: Buffer; contentType: string; cid: string; contentDisposition: "inline" }

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const LINK_STYLE = "color:#1a4f8b";
/** Escaped text with its web addresses as links (shown without https://). */
const linked = (t: string) => t.split(/(https?:\/\/[^\s"<>]+)/).map((x, i) => (i % 2 ? `<a href="${esc(x)}" style="${LINK_STYLE}">${esc(x.replace(/^https?:\/\//, ""))}</a>` : esc(x))).join("");

/**
 * The HTML part and the still for a variant that has one; {} for every other mail (plain text only, as before). Built
 * from the finished text itself, so both parts always say the same: paragraphs, the still above the line with its link,
 * and the whole footer (sender, address, ad notice, opt-out) in smaller but readable type.
 */
export function stillParts(variant: string | null | undefined, text: string): { html?: string; attachments?: InlineStill[] } {
  const still = variant === "v4" || variant === "pf4" ? STILLS[variant] : null;
  if (!still || !text.includes(still.link)) return {};
  const cut = text.lastIndexOf("\n--\n");
  const [main, foot] = cut < 0 ? [text, ""] : [text.slice(0, cut), text.slice(cut + 4)];
  const img = `<a href="${esc(still.link)}"><img src="cid:${still.cid}" width="480" alt="${esc(still.alt)}" style="display:block;width:100%;max-width:480px;height:auto;border:0"></a>`;
  const paras = main.trim().split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px">${p.includes(still.link) ? img.replace("<a ", "<a style=\"display:block;margin:0 0 8px\" ") : ""}${linked(p).replace(/\n/g, "<br>")}</p>`);
  const [sender = "", ...rest] = foot.trim().split("\n");
  const footer = foot ? `<p style="margin:0 0 16px">${esc(sender)}</p><p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#5f6368">${rest.filter((l) => l.trim()).map(linked).join("<br>")}</p>` : "";
  return {
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#202124;max-width:560px">${paras.join("")}${footer}</div>`,
    attachments: [{ filename: still.file, content: readFileSync(new URL(`../crashExplainer/mail/${still.file}`, import.meta.url)), contentType: "image/jpeg", cid: still.cid, contentDisposition: "inline" }],
  };
}
