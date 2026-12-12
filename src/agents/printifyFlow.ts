// Garments through Printify (Jarne, 26 Nov): the catalogue (colours, sizes, print area, shipping per
// garment at a European print provider), making a product from a design, Jarne's approval, publishing
// to Etsy through Printify's own Etsy connection, and linking the Etsy listing back.
// Orders for these listings are fulfilled by Printify itself; the Printful order flow skips them
// (they have no printfulVariant).
import { getSetting, setSetting, db } from "../db.js";
import { toDigest } from "../lib/notify.js";
import * as printify from "../integrations/printify.js";
import { requestApproval } from "../lib/approvals.js";
import type { CatalogEntry, CatalogVariant } from "../lib/catalogSetup.js";
import { designUrl, renderPrintFile, saveDesign } from "../lib/design.js";
import { PRINTIFY_PROVIDER, PRINTIFY_TYPES, chooseBlueprint, chooseProvider, extraPhotos, inkFor, pickProductVariants, pickVariants, productBody, retailPrice, type PrintifyType } from "../lib/printifyCatalog.js";
import * as etsy from "../integrations/etsy.js";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { designsDir } from "../lib/design.js";
import { findSamePhoto, launchVariantPrices, leadPhotos, type LaunchPrice } from "../lib/etsyStrategy.js";
import type { TaskContext } from "./types.js";

const CATALOG_KEY = "printify.catalog";
const SETUP_KEY = "printify.setup";
const EU_PRICE_COUNTRY = "DE";
/** Printify print areas are 300 dpi (a T-shirt front is 3402 × 4273 px, about 11 × 14 in). */
const PRINTIFY_DPI = 300;

export interface PrintifyCatalogEntry {
  typeId: string;
  label: string;
  noun: string;
  facts: string;
  blueprintId: number;
  providerId: number;
  placeholder: { width: number; height: number; position?: string };
  shippingCents: number;
  /** Last known cost per variant (from a product), in cents; 0 until the first product is made. */
  costCents: number;
  variants: { id: number; color: string; size: string }[];
  /** How the design sits (clothes: chest; mugs: wrap; posters and totes: centred). */
  layout?: "chest" | "mug-wrap" | "center";
  /** Lowest shop price in cents (clothes €24.99). */
  minPriceCents?: number;
}

const APPAREL_TYPES = new Set(["tshirt", "hoodie", "sweatshirt"]);

let catalog: PrintifyCatalogEntry[] = [];

/** Print providers' countries, asked once per provider. */
const providerCountry = new Map<number, string>();
async function countryOf(id: number): Promise<string> {
  if (!providerCountry.has(id)) providerCountry.set(id, (await printify.providerDetail(id).catch(() => null))?.location?.country ?? "");
  return providerCountry.get(id)!;
}

/** Other Printify products worth selling (Jarne, 27 Nov): which ones an EU provider prints. */
const EXPLORE: { label: string; include: RegExp[]; exclude?: RegExp }[] = [
  { label: "Puzzel", include: [/puzzle/i] },
  { label: "Fleece- of sherpadeken", include: [/blanket/i] },
  { label: "Kussen", include: [/pillow/i], exclude: /case only/i },
  { label: "Kerstbal / ornament", include: [/ornament/i] },
  { label: "Canvas", include: [/canvas/i], exclude: /tote|bag|shoe/i },
  { label: "Telefoonhoesje", include: [/phone case|iphone|samsung/i] },
  { label: "Stickers", include: [/sticker/i] },
  { label: "Notitieboek", include: [/journal|notebook/i] },
  { label: "Schort", include: [/apron/i] },
  { label: "Sokken", include: [/socks/i] },
  { label: "Deurmat", include: [/doormat|door mat/i] },
  { label: "Thermosbeker / tumbler", include: [/tumbler/i] },
  { label: "Petje / beanie", include: [/cap\b|hat\b|beanie/i], exclude: /bottle/i },
  { label: "Kindershirt", include: [/kids|youth|toddler/i, /tee|t-shirt/i] },
  { label: "Baby-rompertje", include: [/baby|infant/i, /bodysuit|onesie/i] },
  { label: "Hondenbandana / huisdier", include: [/pet|dog/i] },
  { label: "Wandklok", include: [/clock/i] },
  { label: "Speelkaarten", include: [/playing cards/i] },
];

/** For each idea: the first catalogue product with an EU printer (name, provider, country), or none. */
export async function printifyExplore(blueprints?: printify.Blueprint[]): Promise<string[]> {
  const all = blueprints ?? (await printify.listBlueprints());
  const lines: string[] = [];
  for (const e of EXPLORE) {
    const t = { typeId: "x", label: e.label, noun: "", colors: [], facts: "", match: { include: e.include, exclude: e.exclude ?? /^$/ } } as PrintifyType;
    const found = await findProduct(t, all);
    const title = found ? all.find((b) => b.id === found.blueprintId)?.title : "";
    lines.push(found ? `✅ ${e.label}: ${title} · ${found.providerTitle} (${found.country})` : `— ${e.label}: geen drukker in de EU`);
  }
  return lines;
}

/** A product that is not clothing: the first matching catalogue product with an EU print provider. */
async function findProduct(t: PrintifyType, blueprints: printify.Blueprint[]): Promise<{ blueprintId: number; providerId: number; providerTitle: string; country: string } | null> {
  for (const bp of chooseBlueprint(blueprints, t).slice(0, 8)) {
    const providers = await printify.providersFor(bp.id).catch(() => []);
    const withCountry = await Promise.all(providers.map(async (p) => ({ ...p, country: await countryOf(p.id) })));
    const eu = chooseProvider(withCountry);
    if (eu) return { blueprintId: bp.id, providerId: eu.id, providerTitle: eu.title, country: eu.country };
  }
  return null;
}
export const loadPrintifyCatalog = async () => {
  catalog = (await getSetting<PrintifyCatalogEntry[]>(CATALOG_KEY)) ?? [];
  return catalog;
};
export const printifyCatalog = () => catalog;

/** The launch prices Jarne approved (strategy of 29 Nov), per product type; none until he approves them. */
export const LAUNCH_KEY = "pricing.launch";
export interface LaunchPlan {
  approvedAt: string;
  plans: Record<string, LaunchPrice>;
  saleFrom: string;
  saleUntil: string;
}

export async function shopId(): Promise<number> {
  const setup = await getSetting<{ shopId: number | null }>(SETUP_KEY);
  if (setup?.shopId) return setup.shopId;
  const shop = (await printify.listShops()).find((s) => /etsy/i.test(s.sales_channel));
  if (!shop) throw new Error("Printify ziet geen Etsy-winkel: koppel Etsy in Printify");
  return shop.id;
}

/** Reads colours, sizes, print area and European shipping per garment and stores the catalogue. */
export async function printifySetup(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!printify.isPrintifyConfigured()) throw new Error("PRINTIFY_API_TOKEN ontbreekt in Railway");
  const old = new Map((await loadPrintifyCatalog()).map((c) => [c.typeId, c.costCents]));
  const out: PrintifyCatalogEntry[] = [];
  const lines: string[] = [];
  let blueprints: printify.Blueprint[] | null = null;
  for (const t of PRINTIFY_TYPES) {
    let blueprintId = t.blueprintId ?? 0;
    let providerId = PRINTIFY_PROVIDER;
    let where = "";
    if (!t.blueprintId) {
      blueprints ??= await printify.listBlueprints();
      const found = await findProduct(t, blueprints);
      if (!found) {
        lines.push(`${t.label}: geen drukker in de EU gevonden`);
        continue;
      }
      ({ blueprintId, providerId } = found);
      where = ` · ${found.providerTitle} (${found.country})`;
    }
    const all = await printify.variantsWithPlaceholders(blueprintId, providerId);
    const picked = t.blueprintId ? pickVariants(all, t.colors, 4) : pickProductVariants(all, t);
    if (!picked.length) {
      lines.push(`${t.label}: geen van de gewenste kleuren of maten bij deze drukker`);
      continue;
    }
    const zones = all.find((v) => v.id === picked[0].id)?.placeholders ?? [];
    const front = zones.find((p) => p.position === "front") ?? zones[0];
    if (!front) {
      lines.push(`${t.label}: geen printzone`);
      continue;
    }
    const ship = await printify.shippingFor(blueprintId, providerId);
    const ids = new Set(picked.map((p) => p.id));
    const profiles = ship.profiles.filter((p) => p.variant_ids.some((id) => ids.has(id)));
    const eu = profiles.filter((p) => p.countries.includes(EU_PRICE_COUNTRY));
    const shippingCents = Math.max(0, ...(eu.length ? eu : profiles).map((p) => p.first_item.cost));
    out.push({
      typeId: t.typeId,
      label: t.label,
      noun: t.noun,
      facts: t.facts,
      blueprintId,
      providerId,
      placeholder: { width: front.width, height: front.height, ...(front.position !== "front" ? { position: front.position } : {}) },
      shippingCents,
      costCents: old.get(t.typeId) ?? 0,
      variants: picked,
      layout: t.layout ?? "chest",
      minPriceCents: t.minPriceCents ?? 2499,
    });
    lines.push(`${t.label}: ${[...new Set(picked.map((p) => (t.blueprintId ? p.color : p.size)))].join(", ")} · ${picked.length} varianten · printzone ${front.width}×${front.height} · verzending EU €${(shippingCents / 100).toFixed(2)}${where}`);
  }
  await setSetting(CATALOG_KEY, out);
  catalog = out;
  await log.info(`Printify-aanbod klaar:\n${lines.join("\n")}`, undefined, taskId);
  // Once: tell Jarne what else an EU printer makes (Jarne, 27 Nov: "let me know what's interesting").
  if (!(await getSetting<boolean>("printify.explored"))) {
    const ideas = await printifyExplore(blueprints ?? undefined).catch(() => [] as string[]);
    if (ideas.length) {
      await log.info(`Printify: wat een drukker in de EU nog meer maakt`, { ideas }, taskId);
      await toDigest("etsy", `Printify klaar: ${out.length} producttypes; ${ideas.length} extra mogelijkheden → Activiteit`, { kind: "printify_setup" });
      await setSetting("printify.explored", true);
    }
  }
  return { types: out.length };
}

/** Printify garments as catalogue entries for the daily design batch (prices are estimates until the first product). */
export function printifyEntries(): (CatalogEntry & { printify: true })[] {
  return catalog.map((c) => {
    const floor = c.minPriceCents ?? 2499;
    const price = c.costCents ? retailPrice(c.costCents + c.shippingCents, c.shippingCents, floor) : c.typeId === "tshirt" ? 2999 : APPAREL_TYPES.has(c.typeId) ? 4499 : Math.max(floor, 2499);
    const variants: CatalogVariant[] = c.variants.map((v) => ({
      variantId: v.id,
      size: v.size,
      color: v.color,
      ink: inkFor(v.color),
      priceCents: price,
      costUsd: 0,
      placement: "front",
      width: c.placeholder.width,
      height: c.placeholder.height,
    }));
    return {
      typeId: c.typeId,
      label: c.label,
      enabled: true,
      productId: c.blueprintId,
      layout: c.layout ?? ("chest" as const),
      taxonomyId: null,
      shippingProfileId: null,
      shippingProfileTitle: null,
      variants,
      printify: true as const,
    };
  });
}

/** Makes one Printify product from a design (not yet on Etsy) and saves it as a listing waiting for approval. */
export async function createPrintifyListing(i: {
  typeId: string;
  niche: string;
  title: string;
  description: string;
  tags: string[];
  svg: string;
}): Promise<string> {
  const c = catalog.find((x) => x.typeId === i.typeId);
  if (!c) throw new Error(`Geen Printify-aanbod voor ${i.typeId}: draai printify_setup`);
  const shop = await shopId();
  const listing = await db.listing.create({
    data: {
      niche: i.niche,
      title: i.title,
      description: i.description,
      tags: i.tags,
      productType: c.typeId,
      priceCents: 0,
      currency: "EUR",
      designSvg: i.svg,
      designFile: "",
      supplier: "printify",
    },
  });
  const files: Record<"light" | "dark", string> = { light: "", dark: "" };
  const imageIds: Record<"light" | "dark", string> = { light: "", dark: "" };
  for (const ink of ["light", "dark"] as const) {
    if (!c.variants.some((v) => inkFor(v.color) === ink)) continue;
    files[ink] = await saveDesign(await renderPrintFile(i.svg, c.layout ?? "chest", c.placeholder.width, c.placeholder.height, ink, PRINTIFY_DPI), `${listing.id}-printify-${ink}`);
    imageIds[ink] = (await printify.uploadImage(files[ink], designUrl(files[ink]))).id;
  }
  // A first price to create the product with; the real one follows from Printify's cost.
  const provisional = c.variants.map((v) => ({ ...v, priceCents: 4999 }));
  const created = await printify.createProduct(shop, productBody({ title: i.title, description: i.description, tags: i.tags, blueprintId: c.blueprintId, providerId: c.providerId, variants: provisional, imageIds, position: c.placeholder.position }));
  // A price per size from Printify's cost (S to XL cost the same; 2XL and 3XL a little more).
  // Printify's costs are treated as euros (if they are dollars, that only overestimates them).
  // Once Jarne approved the launch prices (no permanent discount), new products follow them.
  const launch = (await getSetting<LaunchPlan>(LAUNCH_KEY))?.plans[c.typeId];
  const enabled = created.variants.filter((v) => v.is_enabled);
  const priced = launch ? launchVariantPrices(enabled, launch, c.shippingCents) : pricePerVariant(enabled, c.shippingCents, c.minPriceCents);
  const price = Math.min(...priced.map((v) => v.price));
  const cost = Math.min(...created.variants.filter((v) => v.is_enabled).map((v) => v.cost ?? 0));
  await printify.updateProduct(shop, created.id, { variants: priced });
  if (cost && cost !== c.costCents) {
    c.costCents = cost;
    await setSetting(CATALOG_KEY, catalog);
  }
  await db.listing.update({
    where: { id: listing.id },
    // The lifestyle mockup (a person wearing it) is the photo Jarne approves and the first photo on Etsy.
    data: { printifyProductId: created.id, priceCents: price, designFile: files.dark || files.light, status: "uploaded", imageUrl: leadPhotos(created.images).lifestyle ?? created.images.find((im) => im.is_default)?.src ?? created.images[0]?.src ?? null },
  });
  return listing.id;
}

/** One approval for the new Printify products, with a photo link per product. */
export async function requestPrintifyPublish(listingIds: string[], extra?: string) {
  const rows = await db.listing.findMany({ where: { id: { in: listingIds } } });
  if (!rows.length) return;
  await requestApproval({
    agentId: "etsy-pod",
    kind: "printify_publish",
    title: `${rows.length} Printify-product(en) op Etsy zetten`,
    details:
      `${extra ? `${extra}\n` : ""}Bekijk ze eerst (foto per product). Na goedkeuring zet Printify ze op Etsy en verzorgt het de bestellingen.\n` +
      rows.map((r) => `• ${r.title} · €${(r.priceCents / 100).toFixed(2)}${r.imageUrl ? `\n  ${r.imageUrl}` : ""}`).join("\n"),
    payload: { listingIds: rows.map((r) => r.id) },
  });
}

/** Approved: Printify publishes each product to Etsy. */
export async function publishPrintify(p: Record<string, unknown>): Promise<string> {
  const ids = Array.isArray(p.listingIds) ? (p.listingIds as string[]) : [];
  const shop = await shopId();
  const rows = await db.listing.findMany({ where: { id: { in: ids }, printifyProductId: { not: null } } });
  let done = 0;
  for (const r of rows) {
    await printify.publishProduct(shop, r.printifyProductId!);
    await db.listing.update({ where: { id: r.id }, data: { status: "publishing" } });
    done++;
  }
  return `${done} product(en) naar Etsy gestuurd via Printify; ze staan er binnen een paar minuten.`;
}

/** Links products Printify published to their Etsy listing (so SEO, stats and the dashboard see them). */
export async function printifyLink(): Promise<number> {
  const waiting = await db.listing.findMany({ where: { supplier: "printify", status: "publishing", printifyProductId: { not: null } } });
  if (!waiting.length) return 0;
  const shop = await shopId();
  let linked = 0;
  for (const r of waiting) {
    const p = await printify.getProduct(shop, r.printifyProductId!);
    const etsyId = p.external?.id;
    if (!etsyId) continue;
    // The hourly Etsy sync may already have found it as an unknown listing: this row replaces that one.
    await db.listing.deleteMany({ where: { etsyListingId: etsyId, id: { not: r.id } } });
    await db.listing.update({ where: { id: r.id }, data: { etsyListingId: etsyId, status: "active" } });
    await topUpPhotos({ ...r, etsyListingId: etsyId }, p).catch(() => undefined);
    // Jarne approved publishing this product with its lifestyle photo first and the flat mockup second.
    await putLifestyleFirst(etsyId, p.images).catch(() => undefined);
    linked++;
  }
  return linked;
}

/** Jarne's own Printify products: a price with at least €5 profit, then the same approval. */
export async function printifyOwn(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const shop = await shopId();
  const products = await printify.listProducts(shop);
  const known = new Map(
    (await db.listing.findMany({ where: { printifyProductId: { not: null } }, select: { id: true, printifyProductId: true, status: true } })).map((r) => [r.printifyProductId, r]),
  );
  // An earlier request for these products is replaced by this one (with the new prices).
  await db.approval.updateMany({ where: { kind: "printify_publish", status: "pending", title: { contains: "Printify" } }, data: { status: "rejected", decidedAt: new Date() } });
  const ids: string[] = [];
  for (const p of products) {
    const row0 = known.get(p.id);
    if (p.external?.id || (row0 && row0.status !== "uploaded")) continue;
    const c = catalog.find((x) => x.blueprintId === p.blueprint_id);
    const ship = c?.shippingCents ?? 500;
    const priced = pricePerVariant(p.variants.filter((v) => v.is_enabled), ship);
    const price = Math.min(...priced.map((v) => v.price));
    await printify.updateProduct(shop, p.id, { variants: priced });
    if (row0) {
      await db.listing.update({ where: { id: row0.id }, data: { priceCents: price } });
      ids.push(row0.id);
      continue;
    }
    const row = await db.listing.create({
      data: {
        niche: "jarne",
        title: p.title,
        description: p.description,
        tags: p.tags,
        productType: c?.typeId ?? "tshirt",
        priceCents: price,
        currency: "EUR",
        designSvg: "",
        designFile: "",
        supplier: "printify",
        source: "jarne",
        printifyProductId: p.id,
        status: "uploaded",
        imageUrl: p.images.find((im) => im.is_default)?.src ?? p.images[0]?.src ?? null,
      },
    });
    ids.push(row.id);
  }
  if (ids.length) await requestPrintifyPublish(ids, "Jouw eigen Printify-ontwerpen, met een prijs die ook met 20% korting nog minstens €5 winst geeft.");
  await log.info(`Printify: ${ids.length} eigen product(en) geprijsd en klaar voor jouw akkoord`, undefined, taskId);
  return { products: ids.length };
}

/** Etsy price per size: each variant's own cost plus shipping, at least €5 profit with the 20% sale. */
export function pricePerVariant(variants: { id: number; cost?: number }[], shippingCents: number, floorCents = 2499) {
  return variants.map((v) => ({ id: v.id, price: retailPrice((v.cost ?? 0) + shippingCents, shippingCents, floorCents), is_enabled: true }));
}

/** Fills an Etsy listing up to 10 photos with Printify's other mockups, then the design itself on white. */
async function topUpPhotos(r: { etsyListingId: string | null; designFile: string; title: string; productType?: string }, product: printify.PrintifyProduct): Promise<number> {
  if (!r.etsyListingId) return 0;
  let have = (await etsy.getListingImageIds(r.etsyListingId)).length;
  let added = 0;
  for (const src of extraPhotos(product.images, have)) {
    const img = await fetch(src).then((res) => (res.ok ? res.arrayBuffer() : null)).catch(() => null);
    if (!img) continue;
    await etsy.uploadListingImage(r.etsyListingId, await sharp(Buffer.from(img)).png().toBuffer(), ++have);
    added++;
  }
  // Still short (Printify made few mockups): close-ups of the print, a colour collage and a size card.
  if (have < 8) {
    const shots = (
      await Promise.all(
        product.images.slice(0, 4).map((i) => fetch(i.src).then((res) => (res.ok ? res.arrayBuffer() : null)).catch(() => null)),
      )
    ).filter((b): b is ArrayBuffer => b !== null).map((b) => Buffer.from(b));
    for (const shot of shots.slice(0, 2)) {
      if (have >= 10) break;
      const meta = await sharp(shot).metadata();
      const w = meta.width ?? 1000;
      const h = meta.height ?? 1000;
      const crop = await sharp(shot)
        .extract({ left: Math.round(w * 0.25), top: Math.round(h * 0.22), width: Math.round(w * 0.5), height: Math.round(h * 0.5) })
        .resize(2000, 2000)
        .png()
        .toBuffer();
      await etsy.uploadListingImage(r.etsyListingId, crop, ++have);
      added++;
    }
    if (shots.length >= 2 && have < 10) {
      const tiles = await Promise.all(shots.slice(0, 4).map((b) => sharp(b).resize(1000, 1000, { fit: "cover" }).png().toBuffer()));
      const collage = await sharp({ create: { width: 2000, height: 2000, channels: 3, background: "#ffffff" } })
        .composite(tiles.map((input, k) => ({ input, left: (k % 2) * 1000, top: Math.floor(k / 2) * 1000 })))
        .png()
        .toBuffer();
      await etsy.uploadListingImage(r.etsyListingId, collage, ++have);
      added++;
    }
    // The size card is for clothes only.
    if (have < 10 && APPAREL_TYPES.has(r.productType ?? "tshirt")) {
      await etsy.uploadListingImage(r.etsyListingId, await sizeCard(), ++have);
      added++;
    }
  }
  if (have < 10 && r.designFile) {
    const art = await readFile(path.join(designsDir(), r.designFile)).catch(() => null);
    if (art) {
      const onWhite = await sharp(art).resize(2000, 2000, { fit: "contain", background: "#ffffff" }).flatten({ background: "#ffffff" }).png().toBuffer();
      await etsy.uploadListingImage(r.etsyListingId, onWhite, ++have);
      added++;
    }
  }
  return added;
}

/** Tops up the photos of every Printify listing already on Etsy. */
export async function printifyPhotos(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const shop = await shopId();
  const rows = await db.listing.findMany({ where: { supplier: "printify", etsyListingId: { not: null }, printifyProductId: { not: null }, status: "active" } });
  let added = 0;
  const counts: string[] = [];
  for (const r of rows) {
    try {
      const product = await printify.getProduct(shop, r.printifyProductId!);
      const onEtsy = (await etsy.getListingImageIds(r.etsyListingId!)).length;
      counts.push(`${r.title.slice(0, 40)}: Etsy ${onEtsy}, Printify ${product.images.length} (${product.images.filter((i) => !i.is_selected_for_publishing).length} niet verstuurd)`);
      added += await topUpPhotos(r, product);
    } catch (err) {
      await log.warn(`Foto's aanvullen mislukt voor ${r.title}: ${(err as Error).message.slice(0, 160)}`, undefined, taskId);
    }
  }
  await log.info(`Printify-listings: ${added} foto('s) toegevoegd aan ${rows.length} listing(s), tot 10 per listing\n${counts.join("\n")}`, undefined, taskId);
  return { added, listings: rows.length };
}

/** A simple, honest size note (no measurements we cannot guarantee). */
async function sizeCard(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 2000"><rect width="2000" height="2000" fill="#F6F1E7"/>
  <text x="1000" y="620" text-anchor="middle" font-family="League Spartan" font-weight="900" font-size="150" fill="#2B3A67">UNISEX FIT</text>
  <text x="1000" y="880" text-anchor="middle" font-family="League Spartan" font-weight="900" font-size="230" fill="#C8472B">S · M · L · XL · 2XL · 3XL</text>
  <text x="1000" y="1130" text-anchor="middle" font-family="sans-serif" font-size="80" fill="#2B3A67">True to size for a classic fit.</text>
  <text x="1000" y="1250" text-anchor="middle" font-family="sans-serif" font-size="80" fill="#2B3A67">Size up one for a relaxed, oversized look.</text>
  <text x="1000" y="1480" text-anchor="middle" font-family="sans-serif" font-size="64" fill="#6B6B6B">Printed on demand in Europe · see the size chart in the menu</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** A small grey thumbnail to recognise the same photo after Etsy re-encoded it. */
async function thumbOf(url: string | Buffer): Promise<Uint8Array | null> {
  const buf = typeof url === "string" ? await fetch(url).then((res) => (res.ok ? res.arrayBuffer() : null)).catch(() => null) : url;
  if (!buf) return null;
  return new Uint8Array(await sharp(Buffer.from(buf as ArrayBuffer)).resize(24, 24, { fit: "fill" }).greyscale().raw().toBuffer());
}

const ETSY_MAX_PHOTOS = 10;

/**
 * Puts Printify's lifestyle mockup first on an Etsy listing and the flat front mockup second. A photo that is
 * already on the listing is moved (recognised by its thumbnail), a missing one is uploaded; with 10 photos the last
 * one makes room. Safe to repeat: a second run finds both photos in place. Returns what it did, or null when
 * Printify has no lifestyle mockup for this product.
 */
export async function putLifestyleFirst(etsyId: string, images: printify.PrintifyProduct["images"]): Promise<string | null> {
  const lead = leadPhotos(images);
  if (!lead.lifestyle) return null;
  const done: string[] = [];
  for (const [rank, src] of [[1, lead.lifestyle], [2, lead.flat]] as const) {
    if (!src) continue;
    const want = await thumbOf(src);
    if (!want) continue;
    const onEtsy = await etsy.getListingImages(etsyId);
    const thumbs = await Promise.all(onEtsy.map((im) => thumbOf(im.url)));
    const at = findSamePhoto(want, thumbs.map((t) => t ?? new Uint8Array()));
    if (at === rank - 1) continue; // already in place
    if (at >= 0) {
      await etsy.setImageRank(etsyId, onEtsy[at].id, rank);
      done.push(`foto ${at + 1} → ${rank}`);
      continue;
    }
    if (onEtsy.length >= ETSY_MAX_PHOTOS) await etsy.deleteListingImage(etsyId, onEtsy[onEtsy.length - 1].id);
    const img = await fetch(src).then((res) => (res.ok ? res.arrayBuffer() : null)).catch(() => null);
    if (!img) continue;
    await etsy.uploadListingImage(etsyId, await sharp(Buffer.from(img)).png().toBuffer(), rank);
    done.push(`nieuw op ${rank}`);
  }
  return done.join(", ") || "stond al goed";
}
