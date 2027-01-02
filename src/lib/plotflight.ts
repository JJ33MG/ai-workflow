// PlotFlight (Jarne, 24 Dec: "begin maar te bouwen aan de website"): pure rules for the order form and the site's
// clean URLs. The site itself is static (productions/plotflight_site/site) and served by the Brain on plotflight.com.

import { echoText } from "./echoText.js";
import { HOUSE, HOUSE_PACKAGE, type HousePhotos } from "./plotHouse.js";

// home_inside = the house film (29 Dec): outside from above, then the rooms in 3D from the customer's photos (lib/plotHouse.ts).
// plan5 = the monthly agency plan (5 videos a month); preview = one free watermarked still, no payment (24 Dec).
export const PACKAGES = ["home", "home_inside", "land", "bundle10", "bundle25", "plan5", "preview", "custom"] as const;
/** The listing kit (5 stills, a 15 s teaser, a square version): an add-on for single orders only. */
export const KIT_PACKAGES: readonly string[] = ["home", "land"];
export const KIT_PRICE = 29;
export const BASE_PRICE: Partial<Record<string, number>> = { home: 49, home_inside: HOUSE.price, land: 99, bundle10: 390, bundle25: 790, plan5: 149 };
export const ROLES = ["private", "agent", "investor", "notary", "other"] as const;
export type Package = (typeof PACKAGES)[number];

export interface PlotOrder {
  /** "" on the short request for a free still: that form asks no name, and the mails then greet "Hi there". */
  name: string; email: string; role: string; country: string; address: string; package: Package;
  county?: string; listing?: string; notes?: string; kit?: boolean; source?: OrderSource;
  /** Only on an order from the Dutch pages (/nl): its mails are Dutch. Same dollar prices and pay links (Jarne, 29 Dec). */
  lang?: "nl";
  /** Only on a house film: the customer ticked that we may use the photos and that the seller agrees; and the photos. */
  photoRights?: true; house?: HousePhotos;
}
export type OrderCheck = { ok: true; order: PlotOrder } | { ok: false; error: string; spam?: boolean };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Which ad or link the visitor came from (28 Dec, the Google Search test): the utm labels of the page address, which the
// site carries along in its own links (site/js/source.js) and sends with the form. No cookie, nothing stored in the browser.
export const SOURCE_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type OrderSource = Partial<Record<(typeof SOURCE_KEYS)[number], string>>;

/** The five labels only, plain characters, at most 100 each; undefined when nothing is left. Never refuses an order. */
export function orderSource(raw: unknown): OrderSource | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: OrderSource = {};
  for (const k of SOURCE_KEYS) {
    if (!Object.hasOwn(raw, k)) continue;
    const v = str((raw as Record<string, unknown>)[k], 1000).replace(/[^A-Za-z0-9 ._+-]+/g, " ").trim().slice(0, 100).trim();
    if (v) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

// What the server says when a field is wrong, in the language of the form.
const WRONG = {
  en: { name: "Please enter your name.", email: "Please enter a valid email address.", address: "Please enter the address or parcel number.", country: "Please choose the country.", state: "Sorry, we do not make videos of parcels in North Carolina at the moment.", package: "Please choose a package.", consent: "Please tick the box so we may email you about this order.", place: "Please enter the county and choose the state: they tell us where the parcel map is.", photoRights: "Please tick the box that we may use your photos and that the seller agrees." },
  nl: { name: "Vul uw naam in.", email: "Vul een geldig e-mailadres in.", address: "Vul het adres of het perceelnummer in.", country: "Kies het land.", state: "We maken op dit moment geen video's van percelen in North Carolina.", package: "Kies een pakket.", consent: "Vink het vakje aan, zodat we u over deze aanvraag mogen mailen.", place: "Vul de gemeente in.", photoRights: "Vink aan dat we uw foto's mogen gebruiken en dat de verkoper akkoord is." },
};
/** The Dutch form says `site: "nl"`; the browser's own language (`lang`) never makes an English order Dutch. */
export const isDutchForm = (body: unknown): boolean => (body as { site?: unknown } | null | undefined)?.site === "nl";

const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[a-z]{2,}$/i;

/** The form as posted; a filled honeypot field `website` is a bot (dropped without telling it). */
/** Jarne, 30 Dec: "Oké, sla North Carolina over": that state asks a surveyor's licence for maps people can measure from. */
export const closedState = (country: string, ...where: string[]) => country === "United States" && where.some((w) => /\bnorth carolina\b(?=\s*(?:\d{5}(?:-\d{4})?|,?\s*(?:usa?|united states))?\s*$)/i.test(w) || /[\s,]N\.?C\.?(?=\s*(?:\d{5}(?:-\d{4})?|,?\s*USA?)?\s*$)/.test(w));
export function validateOrder(body: unknown, houseLive = HOUSE.live): OrderCheck {
  const b = (body ?? {}) as Record<string, unknown>;
  if (str(b.website, 200)) return { ok: false, error: "spam", spam: true };
  const nl = isDutchForm(b), wrong = WRONG[nl ? "nl" : "en"];
  const name = str(b.name, 120), email = str(b.email, 200), address = str(b.address, 500), country = str(b.country, 60);
  // The site's own names (agency10, private_seller, listingUrl) are accepted beside ours (review 24 Dec).
  const rawPkg = str(b.package, 20);
  const pkg = (({ agency10: "bundle10", agency25: "bundle25" } as Record<string, string>)[rawPkg] ?? rawPkg) as Package;
  // The short form for a free still (31 Dec) asks only an email and where the property is: no name, and no tick, because
  // asking us to mail the still is itself the request. The Dutch one (2 Jan) asks the municipality instead of county and state.
  const short = pkg === "preview", state = short && !nl ? str(b.state, 30) : "";
  const county = [str(b.county, 120 - (state ? state.length + 2 : 0)), state].filter(Boolean).join(", ");
  if (!name && !short) return { ok: false, error: wrong.name };
  if (!EMAIL.test(email)) return { ok: false, error: wrong.email };
  if (!address) return { ok: false, error: wrong.address };
  if (!country) return { ok: false, error: wrong.country };
  if (closedState(country, address, county)) return { ok: false, error: wrong.state };
  if (!PACKAGES.includes(pkg) || (pkg === HOUSE_PACKAGE && !houseLive)) return { ok: false, error: wrong.package };
  if (short && country === "United States" && "state" in b && (!state || !str(b.county, 120))) return { ok: false, error: wrong.place };
  const ticked = (v: unknown) => v === true || v === "true" || v === "on";
  if (short && nl && "county" in b && !county) return { ok: false, error: wrong.place };
  if (!short && !ticked(b.consent)) return { ok: false, error: wrong.consent };
  if (pkg === HOUSE_PACKAGE && !ticked(b.photoRights)) return { ok: false, error: wrong.photoRights };
  const rawRole = str(b.role, 20) === "private_seller" ? "private" : str(b.role, 20);
  const role = (ROLES as readonly string[]).includes(rawRole) ? rawRole : "other";
  const order: PlotOrder = { name, email, role, country, address, package: pkg };
  const listing = str(b.listing, 500) || str(b.listingUrl, 500), notes = str(b.notes, 2000);
  if (county) order.county = county;
  if (/^https?:\/\//i.test(listing)) order.listing = listing;
  if (notes) order.notes = notes;
  if ((b.kit === true || b.kit === "true" || b.kit === "on") && KIT_PACKAGES.includes(pkg)) order.kit = true;
  if (pkg === HOUSE_PACKAGE) order.photoRights = true;
  const source = orderSource(b.source);
  if (source) order.source = source;
  if (nl) order.lang = "nl";
  return { ok: true, order };
}

/** A request path to a file under the site folder: clean URLs become folder/index.html; null for anything outside it. */
export function sitePathFor(urlPath: string): string | null {
  let p: string;
  try { p = decodeURIComponent(urlPath.split("?")[0]); } catch { return null; }
  if (p.includes("\0") || p.split("/").some((s) => s === ".." || s.startsWith("."))) return null;
  p = p.replace(/^\/+/, "");
  if (!p || p.endsWith("/")) return `${p}index.html`;
  if (/\.[a-z0-9]{2,5}$/i.test(p)) return p;
  return `${p}/index.html`;
}

// ------------------------------------------------------------------ customer emails (Jarne, 24 Dec: "dat ze hun gegevens
// invullen en dat we naar die mail gewoon de uitslag sturen")
export interface MailParts { subject: string; text: string; html: string }
export interface DeliveredFile { label: string; url: string }
type OrderLike = PlotOrder & { id: string };

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nlHello = (name: string) => (name ? `Beste ${name},` : "Dag,");
export const first = (name: string) => name.split(/\s+/)[0] || "there";
const PACKAGE_LABEL: Record<Package, string> = { home: "Home neighborhood video", home_inside: "House film, outside and inside", land: "Land parcel video", bundle10: "Bundle of 10 videos", bundle25: "Bundle of 25 videos", plan5: "Agency plan (5 videos each month)", preview: "Free preview clip and still", custom: "Custom order" };
const KIT_TEXT = "the listing kit (5 stills, a 15-second teaser and a square version)";
const labelOf = (o: PlotOrder) => PACKAGE_LABEL[o.package] + (o.kit ? " with " + KIT_TEXT : "");

/** The least this order costs, in US cents; null when a person agreed the price (custom) or there is none (preview). */
export function priceCentsOf(o: { package: string; kit?: boolean }): number | null {
  const base = BASE_PRICE[o.package];
  return base === undefined ? null : (base + (o.kit && KIT_PACKAGES.includes(o.package) ? KIT_PRICE : 0)) * 100;
}
/** What the customer pays for this order, as shown in mails. */
export function priceOf(o: PlotOrder): string {
  const nl = o.lang === "nl";
  if (o.package === "preview") return nl ? "gratis" : "free";
  const base = BASE_PRICE[o.package];
  if (base === undefined) return nl ? "op maat" : "a quote";
  return o.package === "plan5" ? "$" + base + (nl ? " per maand" : " per month") : "$" + (base + (o.kit ? KIT_PRICE : 0));
}
export const SIGN = "PlotFlight · drone-free property flyovers · hello@plotflight.com";
export const html = (paras: string[]) => `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#1d1d1d;max-width:560px">${paras.map((p) => `<p>${p}</p>`).join("")}<p style="color:#777;font-size:12px">${esc(SIGN)}</p></div>`;

/** Right after the form: what we got and what happens next. Payment only after our check. */
export function orderReceivedEmail(order: OrderLike): MailParts {
  const o = { ...order, name: echoText(order.name, 80), address: echoText(order.address), country: echoText(order.country, 60), ...(order.county ? { county: echoText(order.county, 120) } : {}) };
  if (o.lang === "nl") return nlReceived(o);
  const what = labelOf(o) + " for: " + o.address + (o.county ? ", " + o.county : "") + " (" + o.country + ")";
  const preview = o.package === "preview";
  const next = preview
    ? ["What happens next: we check the official map data for this property and email you a 6-second preview clip and one still of it within 24 hours. It is free and there is nothing to pay.",
      "If you like it, you can order the full flyover video and fact sheet from that email."]
    : ["What happens next: we first check that the official map data for this property is good enough for a flyover (cadastre, elevation, aerial photos). You only pay once we confirm we can make it; we email you within a few hours with the payment link.",
      "After payment you get the video (16:9 and 9:16)" + (o.kit ? ", " + KIT_TEXT : "") + " and the one-page fact sheet by email within 24 hours."];
  const lines = ["Hi " + first(o.name) + ",", "Thanks for your " + (preview ? "request" : "order") + " with PlotFlight. We received: " + what + ". Order number: " + o.id + ".", ...next, "Questions? Just reply to this email."];
  const subject = preview ? "Your free PlotFlight preview (" + o.id + ")" : "Your PlotFlight order " + o.id + ": we're checking your property";
  return { subject, text: [...lines, "", SIGN].join("\n\n"), html: html(lines.map(esc)) };
}

/** The result: download links for the video files and the fact sheet. */
export function deliveryEmail(o: OrderLike, files: DeliveredFile[], note = ""): MailParts {
  if (o.lang === "nl") return nlDelivery(o, files, note);
  const preview = o.package === "preview", house = o.package === HOUSE_PACKAGE;
  const intro = ["Hi " + first(o.name) + ",", preview
    ? "Your free PlotFlight preview of " + o.address + " is ready (" + o.id + ")."
    : house ? "Your house film for " + o.address + " is ready (order " + o.id + ")."
    : "Your PlotFlight flyover for " + o.address + " is ready (order " + o.id + ")."];
  const outro = [
    ...(note ? [note] : []),
    preview
      ? "This is a short, silent piece of what the full flyover shows. Want the video (16:9 and 9:16) and the one-page fact sheet with the source of every fact? Order here and it arrives within 24 hours of payment: https://plotflight.com/order?package=land"
      : "The boundary comes from the official parcel layer, not a survey; every fact on the sheet names its source. If anything is not right, reply and we fix it or refund you.",
    ...(house ? ["The rooms are built from your photos, with simplified furniture. We delete your photos and floor plan 60 days from now."] : []),
    ...(preview ? ["The boundary comes from the official parcel layer, not a survey."] : []),
  ];
  const text = [...intro, files.map((f) => f.label + ": " + f.url).join("\n"), ...outro, "", SIGN].join("\n\n");
  const list = "<ul>" + files.map((f) => '<li><a href="' + esc(f.url) + '">' + esc(f.label) + "</a></li>").join("") + "</ul>";
  const body = html([...intro.map(esc), "@@LIST@@", ...outro.map(esc)]).replace("<p>@@LIST@@</p>", list);
  return { subject: preview ? "Your free PlotFlight preview is ready (" + o.id + ")" : house ? "Your house film is ready (" + o.id + ")" : "Your PlotFlight flyover is ready (" + o.id + ")", text, html: body };
}

/** Stripe payment link per package (setting plotflight.settings), tied to the order and its email. */
export type PayLinks = Partial<Record<string, string>>;
export const PAY_LINK_KEYS = ["home", "home_kit", "land", "land_kit", "bundle10", "bundle25", "plan5", "home_inside"] as const;
export function payLinkFor(links: PayLinks, o: OrderLike): string | null {
  if (o.package === "preview" || o.package === "custom") return null;
  // With the kit only the kit's own link counts: never the cheaper link for a dearer order.
  const base = links[o.kit ? o.package + "_kit" : o.package];
  if (!base || !/^https:\/\/buy\.stripe\.com\//.test(base)) return null;
  return base + (base.includes("?") ? "&" : "?") + "client_reference_id=" + encodeURIComponent(o.id) + "&prefilled_email=" + encodeURIComponent(o.email);
}

/** After our check: we can make it, here is the payment link; delivery within 24 hours of payment. */
export function confirmEmail(o: OrderLike, payUrl: string, price: string, note = ""): MailParts {
  if (o.lang === "nl") return nlConfirm(o, payUrl, price, note);
  const house = o.package === HOUSE_PACKAGE;
  const lines = [
    `Hi ${first(o.name)},`,
    house ? `Good news: we checked the official map data and your photos for ${o.address}, and we can make your house film (order ${o.id}).`
      : `Good news: the official map data for ${o.address} is good enough for a sharp flyover (order ${o.id}).`,
    ...(note ? [note] : []),
    labelOf(o) + ": " + price + ". Pay securely with Stripe here: " + payUrl,
    o.package === "plan5"
      ? "The plan gives you 5 videos each month, each with its fact sheet and your logo; send the addresses by replying to this email. Each video arrives within 24 hours of the address. Cancel any time; the month you paid for stays yours."
      : house ? `Once the payment is in, you get the film (16:9 and 9:16), the same film without our name in it for the MLS, and the fact sheet by email within ${HOUSE.hours} hours. If the film is not right, we fix it or refund you.`
      : "Once the payment is in, you get the video (16:9 and 9:16)" + (o.kit ? ", " + KIT_TEXT : "") + " and the fact sheet by email within 24 hours. If the video is not right, we fix it or refund you.",
  ];
  return { subject: `PlotFlight: we can make your ${house ? "house film" : "flyover"} (${o.id})`, text: [...lines, "", SIGN].join("\n\n"), html: html(lines.map(esc)) };
}

// ------------------------------------------------------------------ the same mails in Dutch, for an order from /nl (29 Dec)
const NL_LABEL: Record<Package, string> = { home: "Video van een woning en haar buurt", home_inside: "Woningfilm, buiten en binnen", land: "Video van een perceel grond", bundle10: "Bundel van 10 video's", bundle25: "Bundel van 25 video's", plan5: "Kantoorplan (5 video's per maand)", preview: "Gratis filmpje en beeld", custom: "Aanvraag op maat" };
const NL_KIT = "het beeldpakket (5 beelden, een teaser van 15 seconden en een vierkante versie)";
export const NL_COUNTRY: Record<string, string> = { Belgium: "België", Netherlands: "Nederland", "Other (tell us in the notes)": "ander land" };
// The film and the sheet are in Dutch for a parcel in Flanders or the Netherlands (land_flyover --lang nl); elsewhere there is no Dutch text yet, and that is said before paying.
export const nlEnglish = (o: PlotOrder) => o.country === "Belgium" || o.country === "Netherlands" ? [] : ["Voor een perceel in een ander land is de tekst in de film en op de fiche in het Engels."];
const NL_DOLLAR = "De prijs is in Amerikaanse dollar; uw bank rekent het bedrag om naar euro.";
const nlLabel = (o: PlotOrder) => NL_LABEL[o.package] + (o.kit ? " met " + NL_KIT : "");
const nlSign = "PlotFlight · video van grond en woningen zonder drone · hello@plotflight.com";
export const nlMail = (subject: string, lines: string[], files: DeliveredFile[] = [], at = lines.length): MailParts => {
  const body = lines.map((l) => `<p>${esc(l)}</p>`);
  if (files.length) body.splice(at, 0, "<ul>" + files.map((f) => `<li><a href="${esc(f.url)}">${esc(f.label)}</a></li>`).join("") + "</ul>");
  const text = [...lines];
  if (files.length) text.splice(at, 0, files.map((f) => `${f.label}: ${f.url}`).join("\n"));
  return { subject, text: [...text, "", nlSign].join("\n\n"), html: `<div lang="nl" style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#1d1d1d;max-width:560px">${body.join("")}<p style="color:#777;font-size:12px">${esc(nlSign)}</p></div>` };
};

const nlWhen = (o: PlotOrder) => o.package === HOUSE_PACKAGE ? `Binnen ${HOUSE.hours} uur na uw betaling krijgt u de film (liggend 16:9 en staand 9:16), dezelfde film zonder onze naam erin, en de feitenfiche van één pagina per mail.` : o.package.startsWith("bundle")
  ? "Zodra de betaling binnen is, stuurt u ons de adressen. Elke video (liggend 16:9 en staand 9:16) komt met haar feitenfiche en uw logo binnen 24 uur nadat we het adres kregen."
  : o.package === "plan5" ? "Zodra de betaling binnen is, stuurt u ons de adressen. Elke video komt met haar feitenfiche en uw logo binnen 24 uur nadat we het adres kregen."
    : `Binnen 24 uur na uw betaling krijgt u de video (liggend 16:9 en staand 9:16)${o.kit ? `, ${NL_KIT}` : ""} en de feitenfiche van één pagina per mail.`;

function nlReceived(o: OrderLike): MailParts {
  const what = `${nlLabel(o)}, voor: ${o.address}${o.county ? `, ${o.county}` : ""} (${NL_COUNTRY[o.country] ?? o.country})`;
  const preview = o.package === "preview", custom = o.package === "custom";
  const next = preview
    ? ["Wat er nu gebeurt: we kijken na of de officiële kaartgegevens van dit perceel volstaan en mailen u binnen 24 uur een filmpje van 6 seconden en één beeld, met de perceelgrens en een watermerk. Het is gratis, u hoeft niets te betalen.",
      "Bevalt het u, dan kunt u vanuit die mail de volledige video met feitenfiche bestellen."]
    : custom
      ? ["Wat er nu gebeurt: we bekijken uw aanvraag en mailen u binnen enkele uren een prijsvoorstel. Er wordt nu niets aangerekend."]
      : ["Wat er nu gebeurt: we kijken eerst na of de officiële gegevens van dit perceel (kadasterplan, hoogtemetingen, luchtfoto) goed genoeg zijn voor een video. U betaalt pas nadat we bevestigd hebben dat we hem kunnen maken. We mailen u binnen enkele uren, met de betaallink erbij.",
        nlWhen(o), ...nlEnglish(o)];
  return nlMail(preview ? `Uw gratis filmpje van PlotFlight (${o.id})` : `Uw ${custom ? "aanvraag" : "bestelling"} bij PlotFlight (${o.id}): we kijken uw perceel na`, [
    nlHello(o.name), `Bedankt voor uw ${preview || custom ? "aanvraag" : "bestelling"}. Dit hebben we ontvangen: ${what}. Uw nummer is ${o.id}.`, ...next, "Hebt u een vraag? Antwoord gewoon op deze mail."]);
}

function nlConfirm(o: OrderLike, payUrl: string, price: string, note: string): MailParts {
  const house = o.package === HOUSE_PACKAGE;
  return nlMail(`PlotFlight: we kunnen uw ${house ? "film" : "video"} maken (${o.id})`, [
    nlHello(o.name),
    house ? `Goed nieuws: we hebben de officiële kaartgegevens en uw foto's van ${o.address} nagekeken en we kunnen uw woningfilm maken (bestelling ${o.id}).`
      : `Goed nieuws: de officiële kaartgegevens van ${o.address} zijn goed genoeg voor een scherpe video (bestelling ${o.id}).`,
    ...(note ? [note] : []),
    `${nlLabel(o)}: ${price}. ${NL_DOLLAR} U betaalt veilig via Stripe: ${payUrl}`,
    o.package === "plan5"
      ? "Met het kantoorplan krijgt u 5 video's per maand, elk met een feitenfiche en met uw logo. Stuur de adressen als antwoord op deze mail. Elke video komt binnen 24 uur nadat we het adres kregen. U kunt op elk moment opzeggen; de betaalde maand blijft van u."
      : `${nlWhen(o)} Klopt er iets niet, dan maken we de ${house ? "film" : "video"} opnieuw of krijgt u uw geld terug.`,
    ...nlEnglish(o),
    "Bestelt u als consument? Door te betalen vraagt u ons om meteen te beginnen. Het herroepingsrecht van 14 dagen vervalt dan zodra we geleverd hebben. Onze voorwaarden: https://plotflight.com/nl/voorwaarden",
  ]);
}

function nlDelivery(o: OrderLike, files: DeliveredFile[], note: string): MailParts {
  const preview = o.package === "preview";
  const outro = preview
    ? ["Dit is een kort stukje, zonder geluid, van wat de volledige video laat zien. Wilt u de video (liggend en staand) met de feitenfiche en de bron van elk feit? Bestel hem hier; hij komt binnen 24 uur na uw betaling: https://plotflight.com/nl/bestellen?package=land",
      "De grens komt van het officiële kadasterplan en is geen opmeting."]
    : ["De grens komt van het officiële kadasterplan en is geen opmeting. Bij elk feit op de fiche staat de bron.",
      ...(o.country === "Belgium" ? ["De fiche vervult de informatieplicht niet: de P-score en de G-score, het bodemattest en het stedenbouwkundig uittreksel vraagt u apart aan."] : []),
      ...(o.package === HOUSE_PACKAGE ? ["De kamers zijn nagebouwd op basis van uw foto's, met vereenvoudigde meubels. We wissen uw foto's en plattegrond over 60 dagen."] : []),
      "Klopt er iets niet? Antwoord op deze mail. We maken de video opnieuw of u krijgt uw geld terug."];
  const lines = [nlHello(o.name), preview ? `Uw gratis filmpje van ${o.address} is klaar (${o.id}).` : `Uw video van ${o.address} is klaar (bestelling ${o.id}).`, ...(note ? [note] : []), ...outro];
  return nlMail(preview ? `Uw gratis filmpje van PlotFlight is klaar (${o.id})` : `Uw video van PlotFlight is klaar (${o.id})`, lines, files, 2);
}
