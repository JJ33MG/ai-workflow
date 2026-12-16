// The Etsy shop's order handling, the part of the Etsy agent that keeps running while Jarne has the shop stopped
// (15 Dec, businesses.ts keepRunning): the listings stay online, so a buyer can still order. A paid order is picked
// up (sync_sales), sent to Printful (fulfil_receipt, with the buyer's own print file for a personalized item) and
// its tracking number passed on to Etsy (sync_shipments). Everything else the shop agent did (new listings, photos,
// prices, SEO, Printify, the strategy tasks) is in archive/src/agents/etsyPod.ts; see archive/README.md.
import sharp from "sharp";
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import * as etsy from "../integrations/etsy.js";
import * as printful from "../integrations/printful.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { recordCost } from "../lib/budget.js";
import { askJson } from "../lib/claude.js";
import { variantFromSku } from "../lib/catalog.js";
import { catalogEntry, type CatalogVariant } from "../lib/catalogSetup.js";
import { designUrl, renderPrintFile, saveDesign } from "../lib/design.js";
import { designRulesFor, type DesignStyle } from "../lib/designStyles.js";
import { toEurCents } from "../lib/money.js";
import { checkName, designText, fitName, personalizationOf } from "../lib/personalize.js";
import { enqueue } from "../lib/tasks.js";
import type { AgentDefinition, TaskContext } from "./types.js";

const ID = "etsy-pod";
const RECEIPTS_CURSOR = "etsy.receipts.since";

/** Etsy's API returns text with HTML entities (&#39;, &amp;); stored and sent back as plain text. */
export function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** A variant a listing sells, with the print file made for it. Stored on Listing.variants. */
export interface ListingVariant extends CatalogVariant {
  sku: string;
  file: string;
}

const DesignReviewSchema = z.object({
  textAsRendered: z.string(),
  ok: z.boolean(),
  problems: z.array(z.string()),
});

/**
 * A second pair of eyes on the rendered design, as a buyer and a print shop would see it: exact
 * spelling and spacing of the slogan, nothing colliding or cut off, readable on a mug, and no
 * trademark risk. Uses the review model (cheaper than the designer).
 */
export async function reviewDesign(png: Buffer, slogan: string, style?: DesignStyle) {
  const small = await sharp(png).flatten({ background: "#ffffff" }).resize(1000, 800, { fit: "inside" }).png().toBuffer();
  return askJson({
    agentId: ID,
    purpose: "pod_design_review",
    model: config.kdp.reviewModel,
    effort: "low",
    maxTokens: 2000,
    schema: DesignReviewSchema,
    images: [small],
    system:
      "You are the quality check of a print shop. Be strict: this design goes on a mug or shirt sold to real customers, and a typo, " +
      "collision or trademark gets the product returned or the shop banned. First write down exactly the text you see (textAsRendered), " +
      "then judge it.",
    prompt:
      `Intended text: "${slogan}"\n\nReject (ok=false) if any of these is true, and list each problem briefly:\n` +
      "- the text differs from the intended text: a misspelling, a missing or extra word, words run together without a space;\n" +
      "- any letter touches or crosses a frame, banner, box, icon, line or other text, or sits outside its frame;\n" +
      "- text is on a curve, rotated, tilted, uneven or squashed;\n" +
      "- any text is too small to read on a mug (tiny captions or small print);\n" +
      "- an icon, drawing or ornament is unclear, broken, overlapping, or looks like clip-art gone wrong;\n" +
      "- the layout looks unbalanced or amateurish;\n" +
      "- it names or imitates a brand, character, celebrity, film/TV/song quote or trademarked phrase, or could offend.\n" +
      `Design rules it should follow: ${designRulesFor(style)}`,
  });
}

async function syncSales(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "etsy not connected" };
  const since = (await getSetting<number>(RECEIPTS_CURSOR)) ?? Math.floor(Date.now() / 1000) - 7 * 86400;
  const receipts = await etsy.getPaidReceiptsSince(since);
  let newSales = 0;
  let cursor = since;
  for (const r of receipts) {
    cursor = Math.max(cursor, r.create_timestamp);
    const exists = await db.sale.findUnique({
      where: { source_externalId: { source: "etsy", externalId: String(r.receipt_id) } },
    });
    if (exists) continue;
    // Sale and fulfil task in one transaction: a restart in between must not leave a sale without an order.
    await db.$transaction([
      db.sale.create({
        data: {
          agentId: ID,
          source: "etsy",
          externalId: String(r.receipt_id),
          amountCents: etsy.moneyToCents(r.grandtotal),
          currency: r.grandtotal.currency_code,
          occurredAt: new Date(r.create_timestamp * 1000),
          data: r as unknown as object,
        },
      }),
      db.task.create({ data: { agentId: ID, type: "fulfil_receipt", payload: { receiptId: String(r.receipt_id) } } }),
    ]);
    newSales++;
  }
  await setSetting(RECEIPTS_CURSOR, cursor);
  if (newSales > 0) await log.info(`${newSales} new Etsy sale(s)`, undefined, taskId);
  return { newSales };
}

/**
 * Printful order lines for an Etsy receipt. The buyer's size and colour come from the SKU
 * ("PF-<variant>"); listings without variants use their one variant. Listings that aren't ours
 * (placed by hand, fulfilled by Printful's own Etsy integration) are skipped.
 */
export type OrderItem = {
  variantId: number;
  quantity: number;
  fileUrl: string;
  placement?: string;
  /** Personalized listings: the buyer's text and what is needed to draw their own print file. */
  personal?: { transactionId: number; text: string | null; listingId: string; variant: ListingVariant | null };
};

export function orderItemsFor(
  transactions: etsy.EtsyReceipt["transactions"],
  listings: { id?: string; etsyListingId: string | null; printfulVariant: number | null; designFile: string; variants: unknown; title: string; personalized?: boolean }[],
): OrderItem[] {
  const items: OrderItem[] = [];
  for (const t of transactions) {
    const listing = listings.find((l) => l.etsyListingId === String(t.listing_id));
    if (!listing?.printfulVariant) continue; // not one of ours
    const variants = (listing.variants as ListingVariant[] | null) ?? [];
    if (!variants.length) {
      items.push({ variantId: listing.printfulVariant, quantity: t.quantity, fileUrl: designUrl(listing.designFile) });
      continue;
    }
    const wanted = variantFromSku(t.sku);
    const v = variants.find((x) => x.variantId === wanted) ?? (variants.length === 1 ? variants[0] : undefined);
    if (!v) throw new Error(`Unknown size/colour (SKU "${t.sku ?? ""}") for "${listing.title}": fulfil this order by hand`);
    const item: OrderItem = { variantId: v.variantId, quantity: t.quantity, fileUrl: designUrl(v.file), placement: v.placement };
    if (listing.personalized) {
      const raw = personalizationOf(t);
      item.personal = { transactionId: t.transaction_id, text: raw === null ? null : decodeEntities(raw), listingId: listing.id ?? "", variant: v };
    }
    items.push(item);
  }
  return items;
}

const NameModerationSchema = z.object({ ok: z.boolean(), reason: z.string() });

/**
 * Draws the buyer's own print file for a personalized item and checks it like a new design: the text
 * must be printable and decent, and the rendered result must read correctly with nothing cut off.
 * Returns the file URL, or the reason Jarne has to look at it first.
 */
async function personalPrintFile(item: OrderItem, receiptId: string, approvedText: string | undefined): Promise<{ url: string } | { problem: string; preview?: string }> {
  const p = item.personal!;
  const listing = await db.listing.findUniqueOrThrow({ where: { id: p.listingId } });
  const check = approvedText !== undefined ? { ok: true as const, text: approvedText } : checkName(p.text);
  if (!check.ok) return { problem: `${check.reason} (koper typte: "${check.text}")` };
  const entry = catalogEntry(listing.productType);
  if (!p.variant || !entry) return { problem: "het product van deze listing staat niet meer in de catalogus" };

  if (approvedText === undefined) {
    const verdict = await askJson({
      agentId: ID,
      purpose: "pod_name_check",
      essential: true, // a paid order must not wait for tomorrow's budget
      model: config.kdp.reviewModel,
      effort: "low",
      maxTokens: 300,
      schema: NameModerationSchema,
      system: "You check text a customer wants printed on a gift. Allow names, nicknames and short friendly words. Refuse insults, slurs, sexual or hateful text, brand names and celebrity names.",
      prompt: `Customer text: "${check.text}"`,
    });
    if (!verdict.ok) return { problem: `de tekst "${check.text}" werd tegengehouden: ${verdict.reason}` };
  }

  const svg = await fitName(listing.designSvg, check.text);
  const v = p.variant;
  const png = await renderPrintFile(svg, entry.layout, v.width, v.height, v.ink);
  const file = await saveDesign(png, `order-${receiptId}-${p.transactionId}-${v.variantId}`);
  const preview = await sharp(Buffer.from(svg), { density: 150 }).png().toBuffer();
  const review = await reviewDesign(preview, designText(svg));
  if (!review.ok) return { problem: `de kwaliteitscontrole keurde de print af: ${review.problems.join("; ")}`, preview: designUrl(file) };
  return { url: designUrl(file) };
}

async function fulfilReceipt(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const receiptId = String(payload.receiptId);
  const sale = await db.sale.findUniqueOrThrow({
    where: { source_externalId: { source: "etsy", externalId: receiptId } },
  });
  const r = sale.data as unknown as etsy.EtsyReceipt;

  const listings = await db.listing.findMany({ where: { etsyListingId: { in: r.transactions.map((t) => String(t.listing_id)) } } });
  const items = orderItemsFor(r.transactions, listings);
  if (items.length === 0) return { skipped: "no POD items" };

  // Personalized items get their own print file with the buyer's name; anything doubtful goes to Jarne first.
  const approvedTexts = (payload.approvedTexts as Record<string, string> | undefined) ?? {};
  for (const item of items.filter((i) => i.personal)) {
    const p = item.personal!;
    const result = await personalPrintFile(item, receiptId, approvedTexts[String(p.transactionId)]);
    if ("url" in result) {
      item.fileUrl = result.url;
      await log.info(`Gepersonaliseerde print gemaakt voor bestelling ${receiptId}: "${p.text}"`, { file: result.url }, taskId);
      continue;
    }
    await requestApproval({
      agentId: ID,
      kind: "personal_text",
      title: `Naam controleren voor Etsy-bestelling ${receiptId}`,
      details:
        `Gepersonaliseerde bestelling: ${result.problem}.` +
        (result.preview ? ` Voorbeeld van de print: ${result.preview}.` : "") +
        ` Goedkeuren = printen zoals de koper het typte ("${p.text ?? ""}"). Afwijzen = niets bestellen; stuur de koper dan een bericht via Etsy.`,
      payload: { receiptId, approvedTexts: { ...approvedTexts, [String(p.transactionId)]: p.text ?? "" } },
    });
    return { waitingForApproval: "personal_text" };
  }
  for (const item of items) delete item.personal;
  if (config.dryRun || !printful.isPrintfulConfigured()) {
    await log.warn(`Dry run: receipt ${receiptId} needs fulfilment by hand`, { items }, taskId);
    return { dryRun: true };
  }

  // Safe to re-run: if a try already created the order (and the reply got lost), do not send it twice.
  // An error here throws, so the task is retried later rather than risking a second order.
  const existingOrder = await printful.getOrderByExternalId(`etsy-${receiptId}`);
  const reuse = existingOrder?.status === "draft" && existingOrder.costs ? { id: existingOrder.id, status: existingOrder.status, costs: existingOrder.costs } : null;
  if (existingOrder && !reuse) {
    await log.info(`Printful-bestelling etsy-${receiptId} bestond al (${existingOrder.status}); niet opnieuw geplaatst`, undefined, taskId);
    return { alreadyOrdered: true };
  }
  const order = reuse ?? await printful.createDraftOrder({
    externalId: `etsy-${receiptId}`,
    recipient: {
      name: r.name,
      address1: r.first_line,
      address2: r.second_line ?? undefined,
      city: r.city,
      state_code: r.state ?? undefined,
      country_code: r.country_iso,
      zip: r.zip,
    },
    items,
  });
  const costCents = Math.round(Number(order.costs.total) * 100);
  const currency = order.costs.currency;

  if (toEurCents(costCents, currency) <= config.budget.approvalLimitCents) {
    await confirmPrintfulOrder({ orderId: order.id, costCents, currency, receiptId });
    await log.info(`Printful order ${order.id} confirmed for receipt ${receiptId}`, undefined, taskId);
    return { orderId: order.id, confirmed: true };
  }
  await requestApproval({
    agentId: ID,
    kind: "printful_order_confirm",
    title: `Printful-bestelling bevestigen voor Etsy-bestelling ${receiptId}`,
    details: `Conceptbestelling ${order.id} ligt boven de limiet voor automatisch goedkeuren.`,
    amountCents: costCents,
    currency,
    payload: { orderId: order.id, costCents, currency, receiptId },
  });
  return { orderId: order.id, confirmed: false };
}

const SHIPPED_KEY = "etsy.shipped";
/** Orders older than this are not checked any more (delivered long ago, or fulfilled by hand). */
const SHIPMENT_WINDOW_DAYS = 45;

/**
 * Tells Etsy when Printful has shipped an order, with the tracking number, so the buyer gets the
 * shipping email and the shop's on-time record stays clean. Checks recent sales hourly; safe to re-run.
 */
async function syncShipments(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !printful.hasPrintfulToken() || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) {
    return { skipped: "dry run, or Printful/Etsy not connected" };
  }
  const shipped = new Set((await getSetting<string[]>(SHIPPED_KEY)) ?? []);
  const sales = await db.sale.findMany({
    where: { source: "etsy", occurredAt: { gte: new Date(Date.now() - SHIPMENT_WINDOW_DAYS * 86_400_000) } },
    select: { externalId: true },
  });
  let marked = 0;
  for (const { externalId } of sales) {
    if (shipped.has(externalId)) continue;
    const order = await printful.getOrderByExternalId(`etsy-${externalId}`);
    const shipment = order?.shipments?.find((s) => s.tracking_number);
    if (!shipment) continue; // not ours, or not shipped yet
    try {
      await etsy.addReceiptTracking(externalId, shipment.tracking_number, shipment.carrier.toLowerCase());
    } catch (err) {
      if (/403|insufficient|scope/i.test((err as Error).message)) {
        throw new Error(
          "Etsy weigert het verzendnummer: de koppeling mist het recht om bestellingen bij te werken. Koppel Etsy één keer opnieuw via " +
            `${config.publicUrl}/auth/etsy/start?token=JOUW_ADMIN_TOKEN`,
        );
      }
      throw err;
    }
    shipped.add(externalId);
    await setSetting(SHIPPED_KEY, [...shipped]);
    await log.info(`Bestelling ${externalId} verzonden: track & trace ${shipment.tracking_number} (${shipment.carrier}) staat op Etsy`, undefined, taskId);
    marked++;
  }
  return { checked: sales.length, marked };
}

async function confirmPrintfulOrder(p: Record<string, unknown>): Promise<string> {
  await printful.confirmOrder(Number(p.orderId));
  await recordCost({
    agentId: ID,
    category: "printful",
    amountCents: Number(p.costCents),
    currency: String(p.currency),
    note: `Printful order ${p.orderId} (Etsy receipt ${p.receiptId})`,
  });
  return `Printful order ${p.orderId} confirmed`;
}

registerApprovalExecutor("printful_order_confirm", confirmPrintfulOrder);
registerApprovalExecutor("personal_text", async (p) => {
  await enqueue(ID, "fulfil_receipt", { receiptId: p.receiptId, approvedTexts: p.approvedTexts });
  return "Bestelling wordt nu bij Printful geplaatst";
});

export const etsyPodAgent: AgentDefinition = {
  id: ID,
  name: "Etsy-agent",
  phase: 1,
  businessId: "etsy-pod",
  chatTasks: ["sync_sales", "sync_shipments"],
  description: "Handelt Etsy-bestellingen af terwijl de winkel gestopt is: verkoop ophalen, bij Printful bestellen, track & trace op Etsy.",
  dependsOn: ["database", "claude", "etsy", "printful"],
  taskInfo: {
    sync_sales: "Nieuwe betaalde Etsy-bestellingen ophalen als verkopen",
    fulfil_receipt: "De Printful-bestelling maken voor een Etsy-verkoop (automatisch bevestigd onder de uitgavelimiet)",
    sync_shipments: "Verzonden Printful-bestellingen met hun track & trace op Etsy als verzonden markeren",
  },
  handlers: {
    sync_sales: syncSales,
    fulfil_receipt: fulfilReceipt,
    sync_shipments: syncShipments,
  },
};
