// PlotFlight (Jarne, 24 Dec: "begin maar te bouwen aan de website"): pure rules for the order form and the site's
// clean URLs. The site itself is static (productions/plotflight_site/site) and served by the Brain on plotflight.com.

export const PACKAGES = ["home", "land", "bundle10", "bundle25", "custom"] as const;
export const ROLES = ["private", "agent", "investor", "other"] as const;
export type Package = (typeof PACKAGES)[number];

export interface PlotOrder {
  name: string; email: string; role: string; country: string; address: string; package: Package;
  county?: string; listing?: string; notes?: string;
}
export type OrderCheck = { ok: true; order: PlotOrder } | { ok: false; error: string; spam?: boolean };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[a-z]{2,}$/i;

/** The form as posted; a filled honeypot field `website` is a bot (dropped without telling it). */
export function validateOrder(body: unknown): OrderCheck {
  const b = (body ?? {}) as Record<string, unknown>;
  if (str(b.website, 200)) return { ok: false, error: "spam", spam: true };
  const name = str(b.name, 120), email = str(b.email, 200), address = str(b.address, 500), country = str(b.country, 60);
  // The site's own names (agency10, private_seller, listingUrl) are accepted beside ours (review 24 Dec).
  const rawPkg = str(b.package, 20);
  const pkg = (({ agency10: "bundle10", agency25: "bundle25" } as Record<string, string>)[rawPkg] ?? rawPkg) as Package;
  if (!name) return { ok: false, error: "Please enter your name." };
  if (!EMAIL.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (!address) return { ok: false, error: "Please enter the address or parcel number." };
  if (!country) return { ok: false, error: "Please choose the country." };
  if (!PACKAGES.includes(pkg)) return { ok: false, error: "Please choose a package." };
  if (b.consent !== true && b.consent !== "true" && b.consent !== "on") return { ok: false, error: "Please tick the box so we may email you about this order." };
  const rawRole = str(b.role, 20) === "private_seller" ? "private" : str(b.role, 20);
  const role = (ROLES as readonly string[]).includes(rawRole) ? rawRole : "other";
  const order: PlotOrder = { name, email, role, country, address, package: pkg };
  const county = str(b.county, 120), listing = str(b.listing, 500) || str(b.listingUrl, 500), notes = str(b.notes, 2000);
  if (county) order.county = county;
  if (/^https?:\/\//i.test(listing)) order.listing = listing;
  if (notes) order.notes = notes;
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

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const first = (name: string) => name.split(/\s+/)[0] || "there";
const PACKAGE_LABEL: Record<Package, string> = { home: "Home neighbourhood video", land: "Land parcel video", bundle10: "Bundle of 10 videos", bundle25: "Bundle of 25 videos", custom: "Custom order" };
const SIGN = "PlotFlight · drone-free property flyovers · hello@plotflight.com";
const html = (paras: string[]) => `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#1d1d1d;max-width:560px">${paras.map((p) => `<p>${p}</p>`).join("")}<p style="color:#777;font-size:12px">${esc(SIGN)}</p></div>`;

/** Right after the form: what we got and what happens next. Payment only after our check. */
export function orderReceivedEmail(o: OrderLike): MailParts {
  const what = `${PACKAGE_LABEL[o.package]} for: ${o.address}${o.county ? `, ${o.county}` : ""} (${o.country})`;
  const lines = [
    `Hi ${first(o.name)},`,
    `Thanks for your order with PlotFlight. We received: ${what}. Order number: ${o.id}.`,
    "What happens next: we first check that the official map data for this property is good enough for a flyover (cadastre, elevation, aerial photos). You only pay once we confirm we can make it; we email you within a few hours with the payment link.",
    "After payment you get the video (16:9 and 9:16) and the one-page fact sheet by email within 24 hours.",
    "Questions? Just reply to this email.",
  ];
  return { subject: `Your PlotFlight order ${o.id}: we're checking your property`, text: [...lines, "", SIGN].join("\n\n"), html: html(lines.map(esc)) };
}

/** The result: download links for the video files and the fact sheet. */
export function deliveryEmail(o: OrderLike, files: DeliveredFile[], note = ""): MailParts {
  const intro = [`Hi ${first(o.name)},`, `Your PlotFlight flyover for ${o.address} is ready (order ${o.id}).`];
  const outro = [
    ...(note ? [note] : []),
    "The boundary comes from the official parcel layer, not a survey; every fact on the sheet names its source. If anything is not right, reply and we fix it or refund you.",
  ];
  const text = [...intro, files.map((f) => `${f.label}: ${f.url}`).join("\n"), ...outro, "", SIGN].join("\n\n");
  const list = `<ul>${files.map((f) => `<li><a href="${esc(f.url)}">${esc(f.label)}</a></li>`).join("")}</ul>`;
  return { subject: `Your PlotFlight flyover is ready (${o.id})`, text, html: html([...intro.map(esc), list, ...outro.map(esc)]).replace(`<p>${list}</p>`, list) };
}

/** Stripe payment link per package (set in the Brain, setting plotflight.payLinks), tied to the order and its email. */
export function payLinkFor(links: Partial<Record<Package, string>>, o: OrderLike): string | null {
  const base = links[o.package];
  if (!base || !/^https:\/\/buy\.stripe\.com\//.test(base)) return null;
  return `${base}${base.includes("?") ? "&" : "?"}client_reference_id=${encodeURIComponent(o.id)}&prefilled_email=${encodeURIComponent(o.email)}`;
}

/** After our check: we can make it, here is the payment link; delivery within 24 hours of payment. */
export function confirmEmail(o: OrderLike, payUrl: string, price: string, note = ""): MailParts {
  const lines = [
    `Hi ${first(o.name)},`,
    `Good news: the official map data for ${o.address} is good enough for a sharp flyover (order ${o.id}).`,
    ...(note ? [note] : []),
    `${PACKAGE_LABEL[o.package]}: ${price}. Pay securely with Stripe here: ${payUrl}`,
    "Once the payment is in, you get the video (16:9 and 9:16) and the fact sheet by email within 24 hours. If the video is not right, we fix it or refund you.",
  ];
  return { subject: `PlotFlight: we can make your flyover (${o.id})`, text: [...lines, "", SIGN].join("\n\n"), html: html(lines.map(esc)) };
}
