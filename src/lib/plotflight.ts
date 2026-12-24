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
  const pkg = str(b.package, 20) as Package;
  if (!name) return { ok: false, error: "Please enter your name." };
  if (!EMAIL.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (!address) return { ok: false, error: "Please enter the address or parcel number." };
  if (!country) return { ok: false, error: "Please choose the country." };
  if (!PACKAGES.includes(pkg)) return { ok: false, error: "Please choose a package." };
  if (b.consent !== true && b.consent !== "true" && b.consent !== "on") return { ok: false, error: "Please tick the box so we may email you about this order." };
  const role = (ROLES as readonly string[]).includes(str(b.role, 20)) ? str(b.role, 20) : "other";
  const order: PlotOrder = { name, email, role, country, address, package: pkg };
  const county = str(b.county, 120), listing = str(b.listing, 500), notes = str(b.notes, 2000);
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
