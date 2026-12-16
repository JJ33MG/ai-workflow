// Jarne's Etsy strategy of 29 Nov, as tasks of the Etsy agent: check the Printify print size, a lifestyle photo
// first, launch prices with a real two-week sale, collection SEO, auto-renew off outside the collections, and the
// 12 best illustrated designs again in the new format. Everything that changes live listings asks Jarne first, with
// the photos or a before/after card; his Approve queues the task that applies it.
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import * as etsy from "../integrations/etsy.js";
import * as printify from "../integrations/printify.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { askJson } from "../lib/claude.js";
import { designsDir } from "../lib/design.js";
import {
  COLLECTIONS,
  SALE_DAYS,
  SALE_STEPS,
  bestIllustrated,
  cameraLabel,
  collectionLabel,
  collectionOf,
  launchPrice,
  launchVariantPrices,
  leadPhotos,
  liveTwin,
  mergePrintAreas,
  rootRedo,
  redoMode,
  type LaunchPrice,
  type PrintArea,
  type RedoMode,
} from "../lib/etsyStrategy.js";
import { SEARCH_PATTERNS, cleanSeo } from "../lib/seo.js";
import { enqueue } from "../lib/tasks.js";
import { LAUNCH_KEY, createPrintifyListing, loadPrintifyCatalog, printifyCatalog, putLifestyleFirst, shopId, type LaunchPlan } from "./printifyFlow.js";
import type { TaskContext } from "./types.js";

const ID = "etsy-pod";
const eur = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;
const dayNl = (d: Date) => d.toISOString().slice(0, 10).split("-").reverse().join("-");
const keepAlive = async (taskId?: string) => {
  if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
};
const etsyReady = async () => !config.dryRun && etsy.isEtsyConfigured() && (await etsy.isEtsyConnected());
const pendingOf = (kind: string) => db.approval.count({ where: { kind, status: "pending" } });

// ---------- 1. hoodie print size: what Printify really has ----------

/** Logs Printify's print areas per product (every size), and for the newest hoodie its placement, print file and mockups. */
async function printifyPrintCheck(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!printify.isPrintifyConfigured()) return { skipped: "Printify niet gekoppeld" };
  const catalog = printifyCatalog().length ? printifyCatalog() : await loadPrintifyCatalog();
  const lines: string[] = [];
  for (const c of catalog) {
    const variants = await printify.variantsWithPlaceholders(c.blueprintId, c.providerId).catch(() => []);
    const ours = new Set(c.variants.map((v) => v.id));
    const sizes = new Map<string, string[]>();
    for (const v of variants.filter((x) => ours.has(x.id))) {
      for (const p of v.placeholders) {
        const key = `${p.position} ${p.width}×${p.height} (${(p.width / 300).toFixed(1)}×${(p.height / 300).toFixed(1)} in bij 300 dpi)`;
        sizes.set(key, [...(sizes.get(key) ?? []), v.options.size ?? v.title]);
      }
    }
    lines.push(`${c.label}: opgeslagen ${c.placeholder.width}×${c.placeholder.height}; bij Printify: ${[...sizes.entries()].map(([k, s]) => `${k} voor ${[...new Set(s)].join("/")}`).join("; ") || "onbekend"}`);
  }
  const hoodie = await db.listing.findFirst({ where: { supplier: "printify", productType: "hoodie", printifyProductId: { not: null } }, orderBy: { createdAt: "desc" } });
  if (hoodie) {
    const p = await printify.getProduct(await shopId(), hoodie.printifyProductId!);
    const placed = (p.print_areas ?? []).flatMap((a) => a.placeholders.map((ph) => `${ph.position}: ${ph.images.map((im) => `x ${im.x}, y ${im.y}, scale ${im.scale}, hoek ${im.angle}`).join(" | ")}`));
    lines.push(`Nieuwste hoodie "${hoodie.title.slice(0, 60)}": plaatsing ${placed.join("; ")}`);
    const file = hoodie.designFile ? await readFile(path.join(designsDir(), hoodie.designFile)).catch(() => null) : null;
    if (file) {
      const meta = await sharp(file).metadata();
      const { info } = await sharp(file).trim().toBuffer({ resolveWithObject: true });
      lines.push(`Printbestand ${meta.width}×${meta.height} px; ontwerp zelf ${info.width}×${info.height} px = ${(info.width / 300).toFixed(1)}×${(info.height / 300).toFixed(1)} inch, ${-(info.trimOffsetTop ?? 0)} px onder de bovenrand`);
    }
    const lead = leadPhotos(p.images);
    lines.push(`Mockups: ${p.images.length}, camera's ${[...new Set(p.images.map((i) => cameraLabel(i.src)))].join(", ")}`);
    lines.push(`Lifestyle-mockup: ${lead.lifestyle ?? "geen"}`, `Vlakke mockup: ${lead.flat ?? "geen"}`);
  }
  await log.info(`Printify-printmaten gecontroleerd:\n${lines.join("\n")}`, undefined, taskId);
  return { lines: lines.length };
}

// ---------- 2. lifestyle photo first on the existing Printify listings ----------

interface PhotoPlan {
  listingId: string;
  etsyListingId: string;
  title: string;
  lifestyle: string;
  flat: string | null;
}

/** Looks up the lifestyle mockup of every live Printify listing and asks Jarne, with the photos, to put it first. */
async function photoOrderProposal(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!printify.isPrintifyConfigured()) return { skipped: "Printify niet gekoppeld" };
  // A new proposal replaces an earlier one that still waits (same listings, newer photos).
  await db.approval.updateMany({ where: { kind: "printify_photo_order", status: "pending" }, data: { status: "rejected", decidedAt: new Date() } });
  const shop = await shopId();
  const rows = await db.listing.findMany({ where: { supplier: "printify", status: "active", etsyListingId: { not: null }, printifyProductId: { not: null } }, orderBy: { createdAt: "asc" } });
  const plan: PhotoPlan[] = [];
  const without: string[] = [];
  for (const r of rows) {
    const p = await printify.getProduct(shop, r.printifyProductId!).catch(() => null);
    const lead = p ? leadPhotos(p.images) : { lifestyle: null, flat: null };
    if (lead.lifestyle) plan.push({ listingId: r.id, etsyListingId: r.etsyListingId!, title: r.title, lifestyle: lead.lifestyle, flat: lead.flat });
    else without.push(`${r.title.slice(0, 50)} (camera's: ${[...new Set((p?.images ?? []).map((i) => cameraLabel(i.src)))].join(", ") || "geen"})`);
    await keepAlive(taskId);
  }
  if (!plan.length) {
    await log.info(`Eerste foto: geen enkele live Printify-listing heeft een lifestyle-mockup (${without.length} bekeken)`, undefined, taskId);
    return { plan: 0 };
  }
  await requestApproval({
    agentId: ID,
    kind: "printify_photo_order",
    title: `Lifestylefoto als eerste foto op ${plan.length} Printify-listing(s)`,
    details:
      `Hierboven per listing de nieuwe eerste foto (${plan.some((p) => /hanging/.test(cameraLabel(p.lifestyle))) ? "sfeerfoto: met model als Printify die heeft, anders aan een hanger" : "met model of in een sfeer"}), daarna de vlakke mockup die tweede wordt. ` +
      `Er wordt niets verwijderd behalve, bij een listing met al 10 foto's, de laatste foto om plaats te maken.\n` +
      plan.map((p, i) => `${i + 1}. ${p.title.slice(0, 70)}`).join("\n") +
      (without.length ? `\nGeen sfeerfoto bij Printify (blijft zoals het is): ${without.length}` : ""),
    payload: {
      plan,
      photos: plan.flatMap((p, i) => [
        { url: p.lifestyle, caption: `${i + 1}. nieuwe 1e foto · ${p.title.slice(0, 80)}` },
        ...(p.flat ? [{ url: p.flat, caption: `${i + 1}. 2e foto (vlak)` }] : []),
      ]).slice(0, 40),
    },
  });
  await log.info(`Voorstel lifestylefoto vooraan (${plan.length} listing(s)) naar Jarne gestuurd${without.length ? `\nZonder sfeerfoto bij Printify:\n${without.join("\n")}` : ""}`, undefined, taskId);
  return { plan: plan.length };
}

registerApprovalExecutor("printify_photo_order", async (p) => {
  await enqueue(ID, "apply_photo_order", { plan: p.plan });
  return "De foto's worden nu omgezet: lifestylefoto eerst, de vlakke mockup tweede.";
});

/** After Jarne's Approve: the lifestyle mockup first and the flat one second on each listing. Safe to repeat. */
async function applyPhotoOrder(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!(await etsyReady())) return { skipped: "dry run of Etsy niet gekoppeld" };
  const plan = (payload.plan as PhotoPlan[] | undefined) ?? [];
  const done: string[] = [];
  const failed: string[] = [];
  for (const p of plan) {
    try {
      const outcome = await putLifestyleFirst(p.etsyListingId, [
        { src: p.lifestyle, variant_ids: [], position: "front", is_default: false },
        ...(p.flat ? [{ src: p.flat, variant_ids: [], position: "front", is_default: true }] : []),
      ]);
      await db.listing.update({ where: { id: p.listingId }, data: { imageUrl: p.lifestyle } });
      done.push(`${p.title.slice(0, 50)}: ${outcome}`);
    } catch (err) {
      failed.push(`${p.title.slice(0, 50)}: ${(err as Error).message.slice(0, 120)}`);
    }
    await keepAlive(taskId);
  }
  await log.info(`Lifestylefoto vooraan op ${done.length} listing(s)\n${done.join("\n")}${failed.length ? `\nMislukt:\n${failed.join("\n")}` : ""}`, undefined, taskId);
  if (failed.length && !done.length) throw new Error(`Foto's omzetten mislukte: ${failed[0]}`);
  return { done: done.length, failed: failed.length };
}

// ---------- 3. launch prices without a permanent discount, plus a real two-week sale ----------

const APPAREL = ["tshirt", "sweatshirt", "hoodie"];

/** What Printify charges for the cheapest size of each garment: from a live product, else the stored catalogue. */
async function garmentCosts(): Promise<Map<string, { costCents: number; shippingCents: number; label: string }>> {
  const catalog = printifyCatalog().length ? printifyCatalog() : await loadPrintifyCatalog();
  const shop = await shopId();
  const out = new Map<string, { costCents: number; shippingCents: number; label: string }>();
  for (const typeId of APPAREL) {
    const c = catalog.find((x) => x.typeId === typeId);
    if (!c) continue;
    let cost = c.costCents;
    const live = await db.listing.findFirst({ where: { supplier: "printify", productType: typeId, printifyProductId: { not: null } }, orderBy: { createdAt: "desc" } });
    if (live) {
      const p = await printify.getProduct(shop, live.printifyProductId!).catch(() => null);
      const costs = (p?.variants ?? []).filter((v) => v.is_enabled && v.cost).map((v) => v.cost!);
      if (costs.length) cost = Math.min(...costs);
    }
    if (cost) out.set(typeId, { costCents: cost, shippingCents: c.shippingCents, label: c.label.replace(" (Printify)", "") });
  }
  return out;
}

/** The launch prices with one sale percentage for all garments (one Etsy sale), each keeping at least €3. */
export function launchPlans(costs: Map<string, { costCents: number; shippingCents: number }>, usdToEur: number): LaunchPrice[] {
  const first = [...costs].map(([typeId, c]) => launchPrice({ typeId, ...c, usdToEur }));
  const common = Math.min(...first.map((p) => p.salePct), SALE_STEPS[0]);
  return [...costs].map(([typeId, c]) => launchPrice({ typeId, ...c, usdToEur, salePct: common }));
}

/** Works out the launch prices with the profit per product and asks Jarne with a picture card. Changes nothing live. */
async function priceProposal(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!printify.isPrintifyConfigured()) return { skipped: "Printify niet gekoppeld" };
  if (await pendingOf("launch_prices")) return { skipped: "er wacht al een prijsvoorstel op Jarne" };
  const costs = await garmentCosts();
  if (!costs.size) throw new Error("Geen Printify-kosten bekend: draai eerst printify_setup");
  const plans = launchPlans(costs, config.budget.usdToEur);
  const rows = await db.listing.findMany({ where: { supplier: "printify", status: "active", productType: { in: APPAREL } }, orderBy: { productType: "asc" } });
  const sale = plans[0].salePct;
  const from = new Date();
  const until = new Date(from.getTime() + SALE_DAYS * 86_400_000);
  const lines = plans.map((p) => {
    const c = costs.get(p.typeId)!;
    return (
      `${(c as { label?: string }).label ?? p.typeId}: ${eur(p.priceCents)} (doel ~$${Math.round(p.targetCents / 100 / config.budget.usdToEur)}), ` +
      `winst ${eur(p.profitCents)}; in de sale ${eur(p.salePriceCents)}, winst ${eur(p.saleProfitCents)} (Printify ${eur(c.costCents)} + verzending ${eur(c.shippingCents)})`
    );
  });
  const perListing = rows.map((r) => {
    const p = plans.find((x) => x.typeId === r.productType);
    return p ? `• ${r.title.slice(0, 44)}: ${eur(r.priceCents)} → ${eur(p.priceCents)}, winst ${eur(p.profitCents)}` : null;
  }).filter(Boolean);
  await requestApproval({
    agentId: ID,
    kind: "launch_prices",
    title: "Startprijzen zonder vaste korting, plus een echte sale van 2 weken",
    details:
      `Per product (kleinste maat; 2XL/3XL iets hoger zodat de winst blijft):\n${lines.join("\n")}\n` +
      `Sale: ${Math.round(sale * 100)}% van ${dayNl(from)} t/m ${dayNl(until)}, daarna de normale prijs. Elk stuk houdt minstens €3 winst, ook in de sale.\n` +
      `Eerst zelf in Etsy (Marketing → Sales en kortingen) de doorlopende 20%-sale stoppen, dan Approve; de nieuwe sale zet je daar ook (Etsy's API kan geen sales maken).\n` +
      `${rows.length} live listing(s):\n${perListing.join("\n")}`,
    payload: { plans: Object.fromEntries(plans.map((p) => [p.typeId, p])), saleFrom: from.toISOString(), saleUntil: until.toISOString() },
  });
  await log.info(`Prijsvoorstel naar Jarne (kaart):\n${lines.join("\n")}`, undefined, taskId);
  return { plans: plans.length, listings: rows.length };
}

registerApprovalExecutor("launch_prices", async (p) => {
  const plan: LaunchPlan = { approvedAt: new Date().toISOString(), plans: p.plans as Record<string, LaunchPrice>, saleFrom: String(p.saleFrom), saleUntil: String(p.saleUntil) };
  await setSetting(LAUNCH_KEY, plan);
  await enqueue(ID, "apply_launch_prices", {});
  const pct = Math.round((Object.values(plan.plans)[0]?.salePct ?? 0) * 100);
  return (
    `De nieuwe prijzen gaan nu naar Etsy (via Printify); nieuwe producten krijgen ze ook.\n` +
    `Zet in Etsy → Marketing → Sales en kortingen: de 20%-sale uit, en een sale van ${pct}% op de kleding van ${dayNl(new Date(plan.saleFrom))} t/m ${dayNl(new Date(plan.saleUntil))}.`
  );
});

/** After Jarne's Approve: the launch price per size on every live Printify garment, through Printify to Etsy. */
async function applyLaunchPrices(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !printify.isPrintifyConfigured()) return { skipped: "dry run of Printify niet gekoppeld" };
  const plan = await getSetting<LaunchPlan>(LAUNCH_KEY);
  if (!plan) throw new Error("Geen goedgekeurde startprijzen");
  const catalog = printifyCatalog().length ? printifyCatalog() : await loadPrintifyCatalog();
  const shop = await shopId();
  const rows = await db.listing.findMany({ where: { supplier: "printify", status: { in: ["active", "publishing", "uploaded"] }, productType: { in: Object.keys(plan.plans) }, printifyProductId: { not: null } } });
  const done: string[] = [];
  const failed: string[] = [];
  for (const r of rows) {
    try {
      const target = plan.plans[r.productType];
      const ship = catalog.find((c) => c.typeId === r.productType)?.shippingCents ?? 0;
      const p = await printify.getProduct(shop, r.printifyProductId!);
      const priced = launchVariantPrices(p.variants.filter((v) => v.is_enabled), target, ship);
      if (!priced.length) continue;
      await printify.updateProduct(shop, r.printifyProductId!, { variants: priced });
      if (p.external?.id) await printify.publishProduct(shop, r.printifyProductId!, ["variants"]);
      const price = Math.min(...priced.map((v) => v.price));
      await db.listing.update({ where: { id: r.id }, data: { priceCents: price } });
      done.push(`${r.title.slice(0, 50)}: ${eur(price)}`);
    } catch (err) {
      failed.push(`${r.title.slice(0, 50)}: ${(err as Error).message.slice(0, 120)}`);
    }
    await keepAlive(taskId);
  }
  await log.info(`Startprijzen gezet op ${done.length} listing(s)\n${done.join("\n")}${failed.length ? `\nMislukt:\n${failed.join("\n")}` : ""}`, undefined, taskId);
  if (failed.length && !done.length) throw new Error(`Prijzen zetten mislukte: ${failed[0]}`);
  return { done: done.length, failed: failed.length };
}

// ---------- 4. SEO for the three collections, and auto-renew off outside them ----------

const SEO_BEFORE = "seo.collections.before";
const SEO_BATCH = 6;

const PhraseSchema = z.object({ listings: z.array(z.object({ etsyListingId: z.string(), phrases: z.array(z.string()) })) });
const CollectionSeoSchema = z.object({ listings: z.array(z.object({ etsyListingId: z.string(), title: z.string(), tags: z.array(z.string()) })) });

interface SeoChange {
  listingId: string;
  etsyListingId: string;
  phrase: string;
  competition: number | null;
  before: { title: string; tags: string[] };
  after: { title: string; tags: string[] };
}

/** The phrase with the least competition on Etsy; when Etsy cannot be asked, the writer's first choice. */
export function leastCompetition(counts: { phrase: string; count: number | null }[]): { phrase: string; count: number | null } {
  const known = counts.filter((c) => c.count !== null && c.count > 0);
  if (!known.length) return counts[0];
  return known.reduce((a, b) => (b.count! < a.count! ? b : a));
}

/** The before/after text on the approval card. */
export function seoCardText(changes: SeoChange[]): string {
  return changes
    .map((c, i) => `${i + 1}. Voor: ${c.before.title}\n   Na: ${c.after.title}\n   Zoekzin: "${c.phrase}"${c.competition !== null ? ` (${c.competition} concurrenten op Etsy)` : ""}`)
    .join("\n");
}

/**
 * New titles and tags for the live listings in the three collections: one long search phrase per listing (the one
 * with the least competition on Etsy), then the title and 13 tags around it. Sent to Jarne as before/after cards,
 * per batch, with the product photos; nothing changes on Etsy until he approves.
 */
async function collectionSeo(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!(await etsyReady())) return { skipped: "dry run of Etsy niet gekoppeld" };
  // Listings already proposed (waiting, approved or applied) are skipped; a withdrawn or rejected proposal may come again.
  const asked = new Set(
    (await db.approval.findMany({ where: { kind: "collection_seo", status: { in: ["pending", "approved", "executed"] } }, select: { payload: true } }))
      .flatMap((a) => ((a.payload as { changes?: { listingId: string }[] } | null)?.changes ?? []).map((c) => c.listingId)),
  );
  const rows = (await db.listing.findMany({ where: { status: "active", etsyListingId: { not: null } }, orderBy: { createdAt: "desc" } }))
    .filter((r) => collectionOf(r) && !asked.has(r.id));
  if (!rows.length) return { asked: 0, note: "alle collectielistings zijn al voorgelegd" };
  let batches = 0;
  for (let i = 0; i < rows.length && batches < 3; i += SEO_BATCH) {
    const items = rows.slice(i, i + SEO_BATCH);
    const brief = items.map((r) => ({ etsyListingId: r.etsyListingId, collection: collectionLabel(collectionOf(r)!), product: r.productType, title: r.title, tags: r.tags, about: r.description.slice(0, 250) }));
    const system =
      "You write Etsy SEO for illustrated print-on-demand clothing and gifts in three collections: mountains and hiking, ocean and beach, dogs and cats. " +
      `How buyers search on Etsy:\n- ${SEARCH_PATTERNS.join("\n- ")}\nEnglish, no trademarks, nothing untrue.`;
    const { listings: ideas } = await askJson({
      agentId: ID,
      purpose: "collection_seo_phrases",
      effort: "low",
      schema: PhraseSchema,
      system,
      prompt: `For each listing give 3 long search phrases (4 to 7 words) a buyer would really type to find exactly this item, most specific first, e.g. 'retro mountain sunset shirt hiking gift'.\n${JSON.stringify(brief)}`,
    });
    const chosen = new Map<string, { phrase: string; count: number | null }>();
    for (const r of items) {
      const phrases = (ideas.find((x) => x.etsyListingId === r.etsyListingId)?.phrases ?? []).slice(0, 3);
      if (!phrases.length) continue;
      const counts = [];
      for (const phrase of phrases) counts.push({ phrase, count: await etsy.searchCount(phrase).catch(() => null) });
      chosen.set(r.etsyListingId!, leastCompetition(counts));
      await keepAlive(taskId);
    }
    const { listings: written } = await askJson({
      agentId: ID,
      purpose: "collection_seo",
      effort: "medium",
      schema: CollectionSeoSchema,
      system,
      prompt:
        "Rewrite title and tags. The title starts with the given search phrase (in Title Case, the words may be reordered to read naturally), " +
        "then who it is for and the occasion; 70 to 120 characters, no word more than twice. Exactly 13 tags, each at most 20 characters, " +
        "multi-word phrases from the same search, all different.\n" +
        JSON.stringify(brief.filter((b) => chosen.has(b.etsyListingId!)).map((b) => ({ ...b, searchPhrase: chosen.get(b.etsyListingId!)!.phrase }))),
    });
    const changes: SeoChange[] = [];
    for (const r of items) {
      const next = written.find((w) => w.etsyListingId === r.etsyListingId);
      const clean = next && cleanSeo(next.title, next.tags);
      const pick = chosen.get(r.etsyListingId!);
      if (!clean || !pick || clean.title === r.title) continue;
      changes.push({ listingId: r.id, etsyListingId: r.etsyListingId!, phrase: pick.phrase, competition: pick.count, before: { title: r.title, tags: r.tags }, after: clean });
    }
    if (!changes.length) continue;
    await requestApproval({
      agentId: ID,
      kind: "collection_seo",
      title: `Nieuwe titels en tags voor ${changes.length} collectielisting(s)`,
      details: `${seoCardText(changes)}\nDe 13 nieuwe tags per listing staan in het logboek. Na Approve worden ze op Etsy gezet; de oude worden bewaard.`,
      payload: { changes, listingIds: changes.map((c) => c.listingId), card: true },
    });
    await log.info(`SEO-voorstel collecties naar Jarne:\n${changes.map((c) => `${c.after.title}\n  tags: ${c.after.tags.join(", ")}`).join("\n")}`, undefined, taskId);
    batches++;
  }
  return { batches };
}

registerApprovalExecutor("collection_seo", async (p) => {
  await enqueue(ID, "apply_collection_seo", { changes: p.changes });
  return "De nieuwe titels en tags worden nu op Etsy gezet.";
});

/** After Jarne's Approve: the new titles and tags on Etsy; the old ones are kept to undo. Safe to repeat. */
async function applyCollectionSeo(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!(await etsyReady())) return { skipped: "dry run of Etsy niet gekoppeld" };
  const changes = (payload.changes as SeoChange[] | undefined) ?? [];
  const before = (await getSetting<Record<string, { title: string; tags: string[] }>>(SEO_BEFORE)) ?? {};
  let done = 0;
  for (const c of changes) {
    before[c.listingId] ??= c.before;
    await setSetting(SEO_BEFORE, before);
    await etsy.updateListingSeo(c.etsyListingId, c.after.title, c.after.tags);
    await db.listing.update({ where: { id: c.listingId }, data: { title: c.after.title, tags: c.after.tags } });
    done++;
    await keepAlive(taskId);
  }
  await log.info(`Nieuwe titels en tags op ${done} collectielisting(s)`, undefined, taskId);
  return { done };
}

/** Listings outside the three collections stop renewing themselves (free, nothing is removed or deleted). */
async function autorenewOff(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!(await etsyReady())) return { skipped: "dry run of Etsy niet gekoppeld" };
  const live = await etsy.getActiveListings();
  const rows = new Map((await db.listing.findMany({ where: { etsyListingId: { in: live.map((l) => String(l.listing_id)) } }, select: { etsyListingId: true, niche: true } })).map((r) => [r.etsyListingId, r.niche]));
  let off = 0;
  let kept = 0;
  for (const l of live) {
    if (collectionOf({ niche: rows.get(String(l.listing_id)) ?? "", title: l.title, tags: l.tags })) {
      kept++;
      continue;
    }
    if (l.should_auto_renew === false) continue;
    await etsy.setAutoRenew(String(l.listing_id), false);
    off++;
    await keepAlive(taskId);
  }
  await log.info(`Automatisch verlengen uitgezet op ${off} listing(s) buiten de collecties (niets verwijderd); ${kept} collectielisting(s) blijven verlengen`, undefined, taskId);
  return { off, kept };
}

// ---------- 5. the 12 best illustrated designs again, big print and lifestyle photo ----------

const REDO_KEY = "etsy.redo.best";

/** Makes the 12 best illustrated designs again on Printify (new large print, lifestyle photo first) and asks Jarne with the photos. */
async function redoBestDesigns(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !printify.isPrintifyConfigured()) return { skipped: "dry run of Printify niet gekoppeld" };
  const catalog = printifyCatalog().length ? printifyCatalog() : await loadPrintifyCatalog();
  // Clothes and bags (the collections' products since 29 Nov); no mugs.
  const types = new Set(catalog.map((c) => c.typeId).filter((t) => t !== "mug"));
  // Before 1 Dec a run could pick the previous run's copies as designs: fold those chains back to the original.
  const done = rootRedo((await getSetting<Record<string, string>>(REDO_KEY)) ?? {});
  await setSetting(REDO_KEY, done);
  // The redone products themselves are copies, never a design to redo again.
  const copies = new Set(Object.values(done));
  const rows = await db.listing.findMany({ where: { source: "agent", designSvg: { not: "" }, status: { in: ["active", "ended", "uploaded"] } } });
  const best = bestIllustrated(rows.filter((r) => types.has(r.productType) && !copies.has(r.id)), Math.min(12, Number(payload.count) || 12));
  for (const r of best) {
    if (done[r.id]) continue;
    try {
      done[r.id] = await createPrintifyListing({ typeId: r.productType, niche: r.niche, title: r.title, description: r.description, tags: r.tags, svg: r.designSvg });
      await setSetting(REDO_KEY, done);
    } catch (err) {
      await log.warn(`Opnieuw maken mislukt voor ${r.title}: ${(err as Error).message.slice(0, 160)}`, undefined, taskId);
    }
    await keepAlive(taskId);
  }
  const ids = best.map((r) => done[r.id]).filter(Boolean);
  // Products made in an earlier run for a design that is no longer among the best never go on Etsy: off Printify too.
  const shop = await shopId();
  const dropped = Object.entries(done).filter(([old]) => !best.some((r) => r.id === old)).map(([, id]) => id);
  for (const row of await db.listing.findMany({ where: { id: { in: dropped }, status: { in: ["uploaded", "removed"] }, etsyListingId: null } })) {
    if (row.printifyProductId) await printify.deleteProduct(shop, row.printifyProductId).catch(() => undefined);
    await db.listing.update({ where: { id: row.id }, data: { status: "removed", printifyProductId: null, error: "niet meer bij de 12 beste ontwerpen" } });
  }
  if (!ids.length) return { made: 0 };
  const items = await redoItems(best.filter((r) => done[r.id]).map((r) => ({ oldId: r.id, newId: done[r.id] })));
  if (!items.length) return { made: 0 };
  // The earlier card said the old versions stay next to the new ones (Jarne, 1 Dec: that doubles the prints); this one replaces it.
  await db.approval.updateMany({ where: { kind: "printify_publish", status: "pending", title: { contains: "beste ontwerpen opnieuw" } }, data: { status: "rejected", decidedAt: new Date() } });
  // There is one redo card at a time: the new one replaces any still waiting.
  await db.approval.updateMany({ where: { kind: "printify_redo", status: "pending" }, data: { status: "rejected", decidedAt: new Date() } });
  const photos: { url: string; caption: string }[] = [];
  for (const [i, it] of items.entries()) {
    if (it.oldPhoto && it.mode !== "new") photos.push({ url: it.oldPhoto, caption: `${i + 1}. nu live · ${it.title.slice(0, 70)}` });
    if (it.newPhoto) photos.push({ url: it.newPhoto, caption: `${i + 1}. nieuw: grotere print · ${MODE_NL[it.mode]}` });
  }
  const count = (m: RedoMode) => items.filter((x) => x.mode === m).length;
  await requestApproval({
    agentId: ID,
    kind: "printify_redo",
    title: `${items.length} beste ontwerpen met grotere print, in de plaats van de huidige listing`,
    details:
      `Deze ${items.length} ontwerpen staan al op Etsy. Ze komen er niet dubbel op: na Approve krijgt de bestaande listing de grotere print ` +
      `(${count("update")}x, zelfde listing, favorieten en geschiedenis blijven)` +
      (count("replace") ? `, of gaat de nieuwe versie online en de oude offline (${count("replace")}x, ander product of andere drukker)` : "") +
      (count("new") ? `; ${count("new")}x staat de oude versie niet meer op Etsy en komt de nieuwe erbij` : "") +
      `. Per ontwerp eerst de foto van nu, dan de nieuwe.\n` +
      items.map((x, i) => `${i + 1}. ${x.title.slice(0, 70)} · ${MODE_NL[x.mode]}`).join("\n"),
    payload: { redo: items, photos },
  });
  await log.info(`${items.length} beste ontwerpen opnieuw gemaakt; voorstel om de live listings te vervangen naar Jarne\n${items.map((x) => `${x.title.slice(0, 60)}: ${x.mode}${x.etsyListingId ? ` (Etsy ${x.etsyListingId})` : ""}`).join("\n")}`, undefined, taskId);
  return { made: items.length };
}

interface RedoItem {
  oldId: string;
  /** The live Etsy listing it replaces, if any. */
  etsyListingId?: string | null;
  newId: string;
  mode: RedoMode;
  title: string;
  oldPhoto: string | null;
  newPhoto: string | null;
}

const MODE_NL: Record<RedoMode, string> = {
  update: "vervangt de print op de live listing",
  replace: "nieuwe listing online, de oude offline",
  new: "nieuw (de oude staat niet op Etsy)",
};

/** Per design: how the new print takes the place of the version on Etsy, with the photo of now and of the new one. */
async function redoItems(pairs: { oldId: string; newId: string }[]): Promise<RedoItem[]> {
  const shop = await shopId();
  const newIds = new Set(pairs.map((p) => p.newId));
  const all = await db.listing.findMany({ where: { status: { not: "removed" } } });
  const rows = new Map(all.map((r) => [r.id, r]));
  // The live listing of each design, which can be another row than the design the pick chose (an older upload, Printify vs Printful).
  const others = all.filter((r) => !newIds.has(r.id));
  const out: RedoItem[] = [];
  for (const p of pairs) {
    const pick = rows.get(p.oldId);
    const old = pick ? (liveTwin(pick, others) ?? pick) : undefined;
    const fresh = rows.get(p.newId);
    if (!old || !fresh?.printifyProductId || fresh.status !== "uploaded") continue;
    const live = old.status === "active" && Boolean(old.etsyListingId);
    const oldIsPrintify = old.supplier === "printify" && Boolean(old.printifyProductId);
    const [a, b] = await Promise.all([
      oldIsPrintify ? printify.getProduct(shop, old.printifyProductId!).catch(() => null) : null,
      printify.getProduct(shop, fresh.printifyProductId).catch(() => null),
    ]);
    const same = Boolean(a && b && a.blueprint_id === b.blueprint_id && a.print_provider_id === b.print_provider_id && mergePrintAreas((a.print_areas ?? []) as PrintArea[], (b.print_areas ?? []) as PrintArea[]));
    const lead = b ? leadPhotos(b.images) : { lifestyle: fresh.imageUrl, flat: null };
    out.push({
      oldId: old.id,
      etsyListingId: old.status === "active" ? old.etsyListingId : null,
      newId: fresh.id,
      mode: redoMode({ live, printify: oldIsPrintify }, same),
      title: old.title,
      oldPhoto: old.imageUrl ?? (old.etsyListingId ? await etsy.getMainImageUrl(Number(old.etsyListingId)).catch(() => null) : null),
      newPhoto: lead.lifestyle ?? lead.flat,
    });
  }
  return out;
}

registerApprovalExecutor("printify_redo", async (p) => {
  await enqueue(ID, "apply_redo", { redo: p.redo });
  return "De live listings krijgen nu de grotere print; niets komt er dubbel op.";
});

const REDO_APPLIED = "etsy.redo.applied";

/** After Jarne's Approve: each design ends up on Etsy once, with the new print. Safe to repeat. */
async function applyRedo(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!(await etsyReady()) || !printify.isPrintifyConfigured()) return { skipped: "dry run of Etsy/Printify niet gekoppeld" };
  const shop = await shopId();
  const applied = (await getSetting<Record<string, string>>(REDO_APPLIED)) ?? {};
  const lines: string[] = [];
  for (const it of (payload.redo as RedoItem[] | undefined) ?? []) {
    if (applied[it.newId]) continue;
    const old = await db.listing.findUnique({ where: { id: it.oldId } });
    const fresh = await db.listing.findUnique({ where: { id: it.newId } });
    if (!old || !fresh?.printifyProductId) continue;
    let mode = it.mode;
    if (mode === "update") {
      try {
        const [a, b] = await Promise.all([printify.getProduct(shop, old.printifyProductId!), printify.getProduct(shop, fresh.printifyProductId)]);
        const areas = mergePrintAreas((a.print_areas ?? []) as PrintArea[], (b.print_areas ?? []) as PrintArea[]);
        if (!areas) throw new Error("printzones passen niet");
        await printify.updateProduct(shop, old.printifyProductId!, { print_areas: areas });
        // Only the photos change on Etsy: title, tags, text and prices stay as they are.
        await printify.publishProduct(shop, old.printifyProductId!, ["images"]);
        // printifyLink puts the lifestyle photo first again once Printify is done.
        await db.listing.update({ where: { id: old.id }, data: { status: "publishing", designSvg: fresh.designSvg, designFile: fresh.designFile } });
        await printify.deleteProduct(shop, fresh.printifyProductId).catch(() => undefined);
        await db.listing.update({ where: { id: fresh.id }, data: { status: "removed", printifyProductId: null, error: `print op de live listing gezet (${old.title.slice(0, 40)})` } });
      } catch (err) {
        await log.warn(`Print vervangen lukte niet voor ${old.title.slice(0, 50)} (${(err as Error).message.slice(0, 120)}); de nieuwe versie vervangt de oude listing`, undefined, taskId);
        mode = "replace";
      }
    }
    if (mode !== "update") {
      await printify.publishProduct(shop, fresh.printifyProductId);
      await db.listing.update({ where: { id: fresh.id }, data: { status: "publishing" } });
      if (mode === "replace" && old.etsyListingId && old.status === "active") {
        await etsy.deactivateListing(old.etsyListingId);
        await db.listing.update({ where: { id: old.id }, data: { status: "ended", error: "vervangen door de versie met grotere print" } });
      }
    }
    applied[it.newId] = mode;
    await setSetting(REDO_APPLIED, applied);
    lines.push(`${old.title.slice(0, 60)}: ${MODE_NL[mode]}`);
    await keepAlive(taskId);
  }
  await log.info(`Grotere print op ${lines.length} ontwerp(en), niets dubbel\n${lines.join("\n")}`, undefined, taskId);
  return { done: lines.length };
}

/** Read-only: per design among the best, every version that exists (live on Etsy, Printify draft, copies), in the log. */
async function redoCheck(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const done = (await getSetting<Record<string, string>>(REDO_KEY)) ?? {};
  const applied = (await getSetting<Record<string, string>>(REDO_APPLIED)) ?? {};
  const all = await db.listing.findMany({ where: { status: { not: "removed" } } });
  const byId = new Map(all.map((r) => [r.id, r]));
  const lines: string[] = [];
  const show = (r: (typeof all)[number]) => `${r.id} ${r.status} ${r.supplier} etsy=${r.etsyListingId ?? "-"} printify=${r.printifyProductId ?? "-"} ${r.productType} "${r.title.slice(0, 50)}"`;
  for (const [oldId, newId] of Object.entries(done)) {
    const old = byId.get(oldId);
    const fresh = byId.get(newId);
    lines.push(`ONTWERP ${old ? show(old) : `${oldId} (weg)`}`);
    lines.push(`  kopie ${fresh ? show(fresh) : `${newId} (verwijderd)`}${applied[newId] ? ` toegepast=${applied[newId]}` : ""}`);
    if (old) {
      for (const r of all) if (r.id !== oldId && r.id !== newId && ((old.designSvg && r.designSvg === old.designSvg) || r.title.trim().toLowerCase() === old.title.trim().toLowerCase())) lines.push(`  zelfde ${show(r)}`);
    }
  }
  let drafts = "";
  if (printify.isPrintifyConfigured() && !config.dryRun) {
    const products = await printify.listAllProducts(await shopId()).catch(() => []);
    const off = products.filter((p) => !p.external?.id);
    drafts = `\nPrintify: ${products.length} producten, ${off.length} niet op Etsy:\n${off.map((p) => `  ${p.id} "${p.title.slice(0, 60)}"`).join("\n")}`;
  }
  await log.info(`Redo-controle (${Object.keys(done).length} ontwerpen)\n${lines.join("\n")}${drafts}`, undefined, taskId);
  return { designs: Object.keys(done).length };
}

export const strategyHandlers = {
  redo_check: redoCheck,
  printify_print_check: printifyPrintCheck,
  photo_order_proposal: photoOrderProposal,
  apply_photo_order: applyPhotoOrder,
  price_proposal: priceProposal,
  apply_launch_prices: applyLaunchPrices,
  collection_seo: collectionSeo,
  apply_collection_seo: applyCollectionSeo,
  autorenew_off: autorenewOff,
  redo_best_designs: redoBestDesigns,
  apply_redo: applyRedo,
};

export const strategyTaskInfo: Record<keyof typeof strategyHandlers, string> = {
  printify_print_check: "Printify-printzones per maat, de plaatsing van de nieuwste hoodie, de printgrootte in inch en de mockup-links in het logboek zetten",
  photo_order_proposal: "Per live Printify-listing de lifestyle-mockup zoeken en Jarne met de foto's vragen die als eerste foto te zetten",
  apply_photo_order: "Na Jarnes akkoord: lifestylefoto eerst, vlakke mockup tweede op de Printify-listings",
  price_proposal: "Startprijzen zonder vaste korting (T-shirt ~$22, sweater ~$32, hoodie ~$36) met een sale van 2 weken en de winst per product, als kaart ter goedkeuring",
  apply_launch_prices: "Na Jarnes akkoord: de startprijzen per maat op alle Printify-kleding zetten",
  collection_seo: `Titels en tags van de live listings in de collecties ${COLLECTIONS.map((c) => c.label.toLowerCase()).join(", ")} herschrijven rond één lange zoekzin (minste concurrentie), als voor/na-kaart ter goedkeuring`,
  apply_collection_seo: "Na Jarnes akkoord: de nieuwe titels en tags van de collectielistings op Etsy zetten",
  autorenew_off: "Automatisch verlengen uitzetten op alle listings buiten de drie collecties (gratis, niets verwijderd)",
  redo_best_designs: "De 12 beste geïllustreerde ontwerpen opnieuw maken met grote print en lifestylefoto, en Jarne vragen ze in de plaats van de live listing te zetten (foto van nu en nieuw)",
  redo_check: "Alleen lezen: per ontwerp bij de 12 beste alle versies (live op Etsy, Printify-concept, kopieën) in het logboek",
  apply_redo: "Na Jarnes akkoord: de live listings krijgen de grotere print (of de nieuwe versie vervangt de oude); nooit twee keer hetzelfde ontwerp op Etsy",
};
