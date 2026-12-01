import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import * as etsy from "../integrations/etsy.js";
import * as printful from "../integrations/printful.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { recordCost } from "../lib/budget.js";
import { askJson, askText } from "../lib/claude.js";
import { PRINTABLE, buildInventory, productType, skuFor, variantFromSku } from "../lib/catalog.js";
import { catalogEntry, enabledTypes, findCatalog, getCatalog, type CatalogEntry, type CatalogVariant } from "../lib/catalogSetup.js";
import { DesignLayoutError, designUrl, designsDir, getPrintSize, prepareDesign, renderPrintFile, renderPrintable, sanitizeSvg, saveDesign, sideSize } from "../lib/design.js";
import { startOfDay, toEurCents } from "../lib/money.js";
import { findEtsySetup, mostUsedId, saveReturnPolicy } from "../lib/etsySetup.js";
import { campaignBrief, todayIso } from "../lib/marketing.js";
import { maxDiscountPct, priceFor, saleProfit } from "../lib/pricing.js";
import { findPrintfulSetup } from "../lib/printfulSetup.js";
import { MAX_PHOTOS, ffmpegAvailable, makeListingVideo } from "../lib/video.js";
import {
  MAX_NAME_CHARS,
  PERSONALIZATION_EXTRA_CENTS,
  PERSONALIZATION_QUESTION,
  exampleName,
  checkName,
  designText,
  fitName,
  intendedText,
  normalizeTemplate,
  personalizationOf,
  personalizationCard,
  templateProblems,
} from "../lib/personalize.js";
import { deliveryDays, profileOrigin } from "../lib/euShipping.js";
import { PRINTFUL_RETIRED, retireSelection } from "../lib/catalogRetire.js";
import { PRINTIFY_TYPES } from "../lib/printifyCatalog.js";
import { frozenUntil, isFrozen, mugCloseUp, pickTitleTest } from "../lib/shopGuards.js";
import { createHash } from "node:crypto";
import * as printify from "../integrations/printify.js";
import { createPrintifyListing, loadPrintifyCatalog, printifyEntries, printifyLink, printifyOwn, printifyPhotos, printifySetup, publishPrintify, requestPrintifyPublish } from "./printifyFlow.js";
import { FONT_GUIDE, SHOP_LOOK, STYLE_BRIEFS, STYLES, batchStyles, designRulesFor, personalizedDay, type DesignStyle } from "../lib/designStyles.js";
import { enqueue, enqueueOnce } from "../lib/tasks.js";
import { strategyHandlers, strategyTaskInfo } from "./etsyStrategy.js";
import type { AgentDefinition, TaskContext } from "./types.js";

const ID = "etsy-pod";
const ETSY_LISTING_FEE_USD_CENTS = 20;
const RECEIPTS_CURSOR = "etsy.receipts.since";

/**
 * Short, direct titles (Etsy's own advice since 2025): who it is for and what it is first, then the
 * design's hook. The extra search words belong in the 13 tags, not in a long comma list.
 */
export const TITLE_RULE =
  "60 to 80 characters, format '[who it is for] [product] – [the design's hook]', e.g. 'Respiratory Therapist Mug – Dear Santa, Just Good Sats'; " +
  "personalized items start with 'Personalized', e.g. 'Personalized Grandpa Mug with Name – Best Grandpa Ever'; " +
  "write the recipient in full, never abbreviated (Respiratory Therapist, not RT); the hook is the design's text in full (never cut short) or, if that is too long, another complete phrase; " +
  "never write the placeholder 'Name' anywhere except in 'with Name'; " +
  "no comma lists of gift occasions or synonyms, no repeated words, no ALL CAPS; the extra search words go in the tags";

const IdeasSchema = z.object({
  ideas: z.array(
    z.object({
      niche: z.string(),
      /** niche | quote | cartoon | print | seasonal (see designStyles.ts). */
      style: z.string(),
      /** One listing per product, each with the text that suits that product. */
      listings: z.array(
        z.object({
          product: z.string(),
          slogan: z.string(),
          designBrief: z.string(),
          title: z.string(),
          description: z.string(),
          tags: z.array(z.string()),
        }),
      ),
    }),
  ),
});
type Idea = z.infer<typeof IdeasSchema>["ideas"][number];
type ListingText = Idea["listings"][number];
/** What one design is drawn from. */
type DesignInput = { slogan: string; niche: string; designBrief: string; personalized?: boolean; style?: DesignStyle };

/** Same text (ignoring case, spaces and punctuation) = same design, so it is drawn once. */
export const sloganKey = (slogan: string) => slogan.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Etsy limits: title ≤ 140 chars, ≤ 13 tags of ≤ 20 chars each. */
export function normaliseListing<T extends { title: string; tags: string[] }>(l: T): T {
  const tags = [...new Set(l.tags.map((t) => t.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim()))]
    .filter((t) => t.length > 0 && t.length <= 20)
    .slice(0, 13);
  return { ...l, title: l.title.slice(0, 140).trim(), tags };
}

/**
 * Etsy requires sellers to say in the description when an item was created with AI (Creativity
 * Standards). Every listing gets this paragraph; MARKER finds it so it is never added twice.
 */
export const AI_DISCLOSURE_MARKER = "AI design tools";
export const AI_DISCLOSURE =
  "About this design: it was created by our shop with the help of AI design tools, then reviewed and finalized by us. " +
  "It is printed and shipped by our print-on-demand production partner.";
export const AI_DISCLOSURE_DIGITAL =
  "About this design: it was created by our shop with the help of AI design tools, then reviewed and finalized by us. " +
  "This is a digital download: no physical item is shipped.";

/** The description with the AI disclosure at the end, unless it already has one. */
export function withAiDisclosure(description: string, digital = false): string {
  if (description.includes(AI_DISCLOSURE_MARKER)) return description;
  return `${description.trimEnd()}\n\n${digital ? AI_DISCLOSURE_DIGITAL : AI_DISCLOSURE}`;
}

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

/** A file of a printable wall-art listing, stored on Listing.variants. */
export interface DigitalFile {
  name: string;
  width: number;
  height: number;
  file: string;
}

/** Product types the agent can make now; without a catalog (not looked up yet) only the white mug. */
function availableTypes(): CatalogEntry[] {
  const enabled = enabledTypes();
  if (enabled.length) return enabled;
  const size = getPrintSize();
  return [
    {
      typeId: "mug",
      label: "Witte mok",
      enabled: true,
      productId: printful.pf.productId,
      layout: "mug-wrap",
      taxonomyId: etsy.es.taxonomyId,
      shippingProfileId: etsy.es.shippingProfileId,
      shippingProfileTitle: null,
      variants: printful.pf.variantId
        ? [{ variantId: printful.pf.variantId, size: "11 oz", color: null, ink: "dark", priceCents: etsy.es.priceCents, costUsd: 0, placement: printful.pf.placement, width: size.width, height: size.height }]
        : [],
    },
  ];
}

/** Renders the print files a listing needs (one per placement, print size and ink) and returns its variants. */
async function renderVariants(svg: string, entry: CatalogEntry, listingId: string): Promise<ListingVariant[]> {
  const files = new Map<string, string>();
  const out: ListingVariant[] = [];
  for (const v of entry.variants) {
    const key = `${v.placement}-${v.width}x${v.height}-${v.ink}`;
    let file = files.get(key);
    if (!file) {
      file = await saveDesign(await renderPrintFile(svg, entry.layout, v.width, v.height, v.ink), `${listingId}-${key}`);
      files.set(key, file);
    }
    out.push({ ...v, sku: skuFor(v.variantId), file });
  }
  return out;
}

/** The niches buyers already favour (Etsy favorites), best first: new designs go there before new niches. */
export function nicheFocus(rows: { niche: string; favorites: number }[], max = 8): string[] {
  const sum = new Map<string, number>();
  for (const r of rows) sum.set(r.niche, (sum.get(r.niche) ?? 0) + r.favorites);
  return [...sum.entries()].filter(([, f]) => f > 0).sort((a, b) => b[1] - a[1]).slice(0, max).map(([n, f]) => `${n} (${f} favorites)`);
}

const MUGS = new Set(["mug", "mug-black", "mug-color"]);
const APPAREL = ["hoodie", "sweatshirt", "tshirt"];
const ORNAMENTS = ["ornament", "ornament-wood", "ornament-acrylic"];

/**
 * Which proposed products of one design are made: apparel first, then the rest, at most one mug, and no mug
 * at all while the shop already has far more mugs than apparel (the mix buyers browse should not be all mugs).
 */
export function chooseProducts<T extends { product: string }>(listings: T[], perDesign: number, mix?: { mugs: number; apparel: number }, now = new Date()): T[] {
  const tooManyMugs = mix ? mix.mugs > 2 * Math.max(1, mix.apparel) : false;
  // November and December: a Christmas ornament sells before anything else, a different kind each day.
  const ornamentSeason = now.getUTCMonth() >= 10;
  const day = Math.floor(now.getTime() / 86_400_000);
  const offered = ORNAMENTS.filter((o) => listings.some((l) => l.product === o));
  const lead = offered.length ? offered[day % offered.length] : null;
  const rank = (p: string) =>
    p === lead && ornamentSeason ? -1 : APPAREL.includes(p) ? APPAREL.indexOf(p) : MUGS.has(p) ? 100 : 50;
  let ornament = false;
  const out: T[] = [];
  let mug = false;
  for (const x of [...listings].sort((a, b) => rank(a.product) - rank(b.product))) {
    if (out.length >= perDesign) break;
    if (MUGS.has(x.product)) {
      if (mug || tooManyMugs) continue;
      mug = true;
    }
    // One ornament per design: the kinds take turns over the days.
    if (ORNAMENTS.includes(x.product)) {
      if (ornament) continue;
      ornament = true;
    }
    if (out.some((o) => o.product === x.product)) continue;
    out.push(x);
  }
  return out;
}

async function knowledgeDigest(): Promise<string> {
  const rows = await db.knowledge.findMany({
    where: { kind: { in: ["niche", "product", "lesson"] } },
    orderBy: [{ score: "desc" }, { updatedAt: "desc" }],
    take: 30,
  });
  const recent = await db.listing.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { niche: true, title: true },
  });
  return [
    "Shared knowledge (best first):",
    ...rows.map((k) => `- [${k.kind}, score ${k.score}] ${k.title}: ${k.body}`),
    "",
    "Recently created listings (avoid duplicates):",
    ...recent.map((l) => `- ${l.niche}: ${l.title}`),
  ].join("\n");
}

/** Jarne, 27 Nov: everything new goes through Printify; Printful only keeps what is already live. */
export const NEW_ON_PRINTIFY_ONLY = true;

async function createListings(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const count = Number(payload.count ?? config.pod.listingsPerRun);
  const instructions = typeof payload.instructions === "string" ? payload.instructions.slice(0, 500) : "";
  // Personalized: the buyer's name is printed in the design (no printables: a download can't wait for a name).
  // Personalized designs need Printful (Printify has no name field here): off while new products go to Printify only.
  const personalized = payload.personalized === true && !NEW_ON_PRINTIFY_ONLY;
  // A mix every day: job gifts, broad quotes, cartoons, art prints and seasonal designs (personalized stays job/hobby gifts).
  const styles: DesignStyle[] = personalized ? Array(count).fill("niche") : batchStyles(count, Math.floor(Date.now() / 86_400_000));
  const digest = await knowledgeDigest();
  // Jarne, 27 Nov: new products only on Printify (no new Printful items, no printables: they looked unprofessional).
  // Existing Printful listings stay live; personalized designs need Printful, so they wait.
  if (!printifyEntries().length) await loadPrintifyCatalog();
  // New Printify products (mugs, posters, totes since 27 Nov) are looked up the first time they are missing.
  const have = new Set(printifyEntries().map((e) => e.typeId));
  if (PRINTIFY_TYPES.some((t) => !have.has(t.typeId)) && !(await getSetting<string>("printify.setupTried"))?.startsWith(todayIso())) {
    await setSetting("printify.setupTried", todayIso());
    await printifySetup({}, { log, taskId } as TaskContext).catch((err) => log.warn(`Printify-aanbod bijwerken mislukt: ${(err as Error).message.slice(0, 200)}`, undefined, taskId));
  }
  const types = NEW_ON_PRINTIFY_ONLY ? printifyEntries() : [...availableTypes().filter((t) => t.variants.length || t.digital), ...printifyEntries()];
  if (!types.length) throw new Error("Printify is not ready: run printify_setup first.");
  const physical = types.filter((t) => !t.digital);
  const printable = personalized ? undefined : types.find((t) => t.digital);
  const perDesign = Math.max(1, Math.min(config.pod.productsPerDesign, physical.length));
  const live = await db.listing.groupBy({ by: ["productType"], where: { status: { in: ["active", "uploaded"] } }, _count: { _all: true } });
  const countOf = (ids: Iterable<string>) => live.filter((r) => [...ids].includes(r.productType)).reduce((n, r) => n + r._count._all, 0);
  const mix = { mugs: countOf(MUGS), apparel: countOf(APPAREL) };
  const favoured = nicheFocus(
    await db.listing.findMany({ where: { status: "active" }, select: { niche: true, favorites: true } }).then((rows) => rows.map((r) => ({ niche: r.niche ?? "", favorites: r.favorites }))),
  );
  const productList = physical
    .map((t) => {
      const def = productType(t.typeId);
      const prices = t.variants.map((v) => v.priceCents + (personalized ? PERSONALIZATION_EXTRA_CENTS : 0));
      const facts = "printify" in t ? PRINTIFY_TYPES.find((x) => x.typeId === t.typeId)?.facts : def?.facts;
      return `- ${t.typeId}: ${def?.noun ?? t.label}. ${facts ?? ""} Price ${Math.min(...prices) / 100}–${Math.max(...prices) / 100} ${etsy.es.currency}.`;
    })
    .join("\n");
  const printableLine = printable
    ? `\n- ${PRINTABLE.id}: ${PRINTABLE.noun}. ${PRINTABLE.facts} Price ${PRINTABLE.priceCents / 100} ${etsy.es.currency}.`
    : "";

  const { ideas } = await askJson({
    agentId: ID,
    purpose: "pod_ideas",
    schema: IdeasSchema,
    effort: "medium",
    system:
      "You run a print-on-demand Etsy shop, 'All you can wish': typography, cartoon and graphic-print designs on mugs, apparel, totes and posters, " +
      "so that every visitor finds something they like: gifts for specific jobs and hobbies, but also quotes, cute cartoons and good-looking prints for anyone. " +
      "Never use trademarks, brand names, celebrities, song lyrics, film quotes or copyrighted characters. " +
      "Write titles and descriptions for real buyers, not keyword lists. Each description must state the product facts given, " +
      "that the item is printed on demand by a production partner, and that sizes/colours are chosen from the menu.",
    prompt:
      `Today: ${todayIso()}.\n${await campaignBrief(ID)}\n\n${digest}\n\n${instructions ? `Jarne's direction for this batch (follow it): ${instructions}\n\n` : ""}` +
      `Products you can put a design on:\n${productList}${printableLine}\n\n` +
      (personalized ? PERSONALIZED_BRIEF : "") +
      (favoured.length
        ? `Niches buyers already favour in this shop (more designs here sell better than a new niche): ${favoured.join("; ")}. ` +
          "Use these for the 'niche' ideas, with new slogans and other products than they already have.\n"
        : "") +
      "For 'niche' ideas choose mid-sized gift groups with many buyers (nurses, teachers, dental hygienists, vets, mechanics, firefighters, " +
      "dog and cat owners, gardeners, gamers, new parents, grandparents) over tiny professions only a handful of people search for.\n" +
      `Propose ${count} ideas, in this order and style:\n${styles.map((st, i) => `${i + 1}. ${STYLE_BRIEFS[st]}`).join("\n")}\n` +
      `For each give: style (exactly the style word above), niche (the audience or theme, e.g. 'coffee lovers', 'cat lovers', 'mountain lovers'), and listings for ${perDesign} products from the list that suit its buyer ` +
      `(the shop already has ${mix.mugs} mugs and only ${mix.apparel} apparel items: lead with apparel people want to wear, ` +
      "hoodies, sweatshirts and T-shirts, for men and women, young and older, and add a tote or poster when it fits; a mug only if " +
      "the idea is clearly a desk or coffee gift). " +
      "Every product gets its OWN text, written for how that product is used: a mug for coffee, mornings and the desk; a T-shirt or hoodie " +
      "as something the buyer proudly wears and says about themselves; a tote for carrying, shopping and the commute; a poster or print " +
      "as a wall piece worth looking at every day. Use the same text on two products only when it genuinely works on both. " +
      "Each listing: product (its id), slogan (the exact printed text for that product: 3 to 6 words, one punchline people get in a second; for a cartoon or print the short caption, 1 to 4 words), designBrief (layout and style; for a cartoon or print describe the drawing), " +
      `title (${TITLE_RULE}), description (3 short paragraphs with the product facts) ` +
      "and 13 Etsy tags (each ≤20 chars)." +
      (printable
        ? ` Also add one '${PRINTABLE.id}' listing per niche, on top of those products: a printable wall-art download with a wall-worthy text ` +
          "(it may share the poster's text); title starts with the search phrase and says 'Printable Wall Art' or 'Digital Download'."
        : ""),
  });

  const created: string[] = [];
  const viaPrintify: string[] = [];
  for (const idea of ideas.slice(0, count)) {
    // A text used on two products is drawn once.
    const drawn = new Map<string, string>();
    const chosen = [
      ...chooseProducts(idea.listings.filter((l) => l.product !== PRINTABLE.id), perDesign, mix),
      ...idea.listings.filter((l) => l.product === PRINTABLE.id).slice(0, 1),
    ];
    for (const raw of chosen) {
      try {
        const entry = types.find((t) => t.typeId === raw.product);
        if (!entry) continue; // a product that isn't available
        const text: ListingText = normaliseListing(raw);
        const key = sloganKey(raw.slogan);
        let svg = drawn.get(key);
        if (!svg) {
          svg = (await designWithRetry({ slogan: raw.slogan, niche: idea.niche, designBrief: raw.designBrief, personalized, style: styleOf(idea.style) }, log, taskId)).svg;
          drawn.set(key, svg);
        }
        if ("printify" in entry) {
          const id = await createPrintifyListing({ typeId: entry.typeId, niche: idea.niche, title: text.title, description: withAiDisclosure(text.description), tags: text.tags, svg });
          viaPrintify.push(id);
          await log.info(`Printify-product gemaakt: ${text.title}`, { listingId: id, niche: idea.niche, product: entry.typeId }, taskId);
          continue;
        }
        if (entry.digital) {
          const listing = await db.listing.create({
            data: {
              niche: idea.niche,
              title: text.title,
              description: withAiDisclosure(text.description, true),
              tags: text.tags,
              productType: PRINTABLE.id,
              priceCents: PRINTABLE.priceCents,
              currency: etsy.es.currency,
              designSvg: svg,
              designFile: "",
            },
          });
          const files: DigitalFile[] = [];
          for (const f of PRINTABLE.formats) {
            const file = await saveDesign(await renderPrintable(svg, f.width, f.height), `${listing.id}-${f.name}`, "jpg");
            files.push({ name: f.name, width: f.width, height: f.height, file });
          }
          await db.listing.update({ where: { id: listing.id }, data: { variants: files as unknown as object, designFile: files[0].file } });
          created.push(listing.id);
          await log.info(`Draft design created: ${text.title}`, { listingId: listing.id, niche: idea.niche, product: PRINTABLE.id }, taskId);
          continue;
        }
        const extra = personalized ? PERSONALIZATION_EXTRA_CENTS : 0;
        const listing = await db.listing.create({
          data: {
            niche: idea.niche,
            title: text.title,
            description: withAiDisclosure(text.description),
            tags: text.tags,
            productType: entry.typeId,
            priceCents: Math.min(...entry.variants.map((v) => v.priceCents)) + extra,
            currency: etsy.es.currency,
            designSvg: svg,
            designFile: "",
            printfulVariant: entry.variants[0].variantId,
            personalized,
          },
        });
        const variants = (await renderVariants(svg, entry, listing.id)).map((v) => ({ ...v, priceCents: v.priceCents + extra }));
        await db.listing.update({ where: { id: listing.id }, data: { variants: variants as unknown as object, designFile: variants[0].file } });
        created.push(listing.id);
        await log.info(`Draft design created: ${text.title}`, { listingId: listing.id, niche: idea.niche, product: entry.typeId }, taskId);
      } catch (err) {
        await log.warn(`Skipped ${raw.product} "${raw.slogan}": ${(err as Error).message}`, undefined, taskId);
      }
    }
  }

  if (created.length > 0) await enqueue(ID, "upload_listings", { listingIds: created });
  if (viaPrintify.length > 0) await requestPrintifyPublish(viaPrintify);
  // The daily batch is followed by a small personalized one.
  if (payload.personalized === undefined && config.pod.personalizedPerRun > 0 && personalizedDay(new Date())) {
    await enqueue(ID, "create_listings", { personalized: true, count: config.pod.personalizedPerRun });
  }
  return { created: created.length + viaPrintify.length, printify: viaPrintify.length, personalized };
}

/** The idea writer's style word, or "niche" when it wrote something else. */
const styleOf = (s: string): DesignStyle => ((STYLES as readonly string[]).includes(s) ? (s as DesignStyle) : "niche");

/** What the idea writer is told when the batch is personalized. */
const PERSONALIZED_BRIEF =
  "THIS BATCH IS PERSONALIZED: the buyer types a name at checkout and it is printed in the design. Pick niches where a name makes " +
  "the gift (grandparents, parents, aunts and uncles, a child, a teacher or nurse by name, a pet, a couple, a team role). " +
  "Every slogan contains the word NAME exactly once, where the buyer's name goes, and NAME stands on its own line, e.g. " +
  "\"This mug belongs to / NAME / hands off\" or \"Best Grandpa Ever / NAME\". Never put NAME in the middle of a sentence. " +
  "Titles start with 'Personalized' and say 'with Name' (e.g. 'Personalized Grandpa Mug with Name – Best Grandpa Ever'). Each description starts with how it works: " +
  `type the name in the personalization box, up to ${MAX_NAME_CHARS} characters, and it is printed exactly as typed. ` +
  "Use tags such as 'personalized gift', 'custom name mug', 'gift with name'. NAME is only for the slogan: in titles and descriptions " +
  "never write NAME or 'by Name' as a placeholder; say 'with custom name' or 'personalized with any name' instead.\n\n";

const DESIGN_ATTEMPTS = 3;

const DesignReviewSchema = z.object({
  textAsRendered: z.string(),
  ok: z.boolean(),
  problems: z.array(z.string()),
});

/** Rules every design must follow; the reviewer checks the rendered result against the same list. */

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

/**
 * Asks Claude for one side of the mug, renders it, checks nothing is cut off and has it reviewed.
 * Claude can't see its own rendering, so a layout miss or a failed review is sent back as feedback.
 */
async function designWithRetry(idea: DesignInput, log?: TaskContext["log"], taskId?: string): Promise<{ svg: string; png: Buffer }> {
  const side = sideSize();
  const mx = Math.round(side.width * 0.08);
  const my = Math.round(side.height * 0.08);
  let feedback = "";
  for (let attempt = 1; ; attempt++) {
    let svg = sanitizeSvg(
      await askText({
        agentId: ID,
        purpose: "pod_design_svg",
        effort: "medium",
        system:
          (idea.style === "cartoon" || idea.style === "print" ? "You are an illustrator for gift products. " : "You are a typography designer for gift products. ") +
          "Output one standalone SVG document and nothing else. " +
          `It is one side of a mug: use viewBox="0 0 ${side.width} ${side.height}" and a transparent background; ` +
          "the same design is printed on the other side automatically, so draw it once. " +
          "Use only <text>, <tspan>, <path>, <rect>, <circle>, <line>, <polygon>, <g>, <defs>, <use href=\"#id\"> and gradients. " +
          `${FONT_GUIDE} ${SHOP_LOOK} ` +
          "No images, links, scripts or external references. " +
          "Colours that print well on a white mug (dark ink for text, no very pale colours). " +
          `Keep every element inside x ${mx}–${side.width - mx} and y ${my}–${side.height - my}. ` +
          "You cannot measure text, so size it conservatively: a line of N characters needs a font-size of at most " +
          `${Math.round(((side.width - 2 * mx) / 0.62) / 10)}0/N for sans-serif capitals; split long slogans over more lines. ` +
          designRulesFor(idea.style) +
          (idea.personalized
            ? ` PERSONALIZED: the word NAME in the slogan is the buyer's name. Draw it as exactly one <text id="personal-name"> element on its own line, ` +
              `with x at the horizontal centre, text-anchor="middle", a numeric font-size attribute and no <tspan> inside. Put a fitting sample ` +
              `first name in it (e.g. Emma, or Grandpa Joe for a grandfather). The name is the hero: the largest or second-largest text. ` +
              `Buyers type up to ${MAX_NAME_CHARS} characters, so give its line room: font-size at most ` +
              `${Math.round((side.width - 2 * mx) / 0.62 / 10)} for 10 capitals (smaller names are fine, long ones are shrunk automatically). ` +
              `Add data-case="upper" to print the name in capitals when that suits the style. Nothing else may depend on the name's length.`
            : ""),
        prompt: `Slogan (print exactly this text${idea.personalized ? ", with NAME replaced by your sample name" : ""}): "${idea.slogan}"\nNiche: ${idea.niche}\nStyle: ${idea.style ?? "niche"}\nBrief: ${idea.designBrief}${feedback}`,
      }),
    );
    if (idea.personalized) svg = normalizeTemplate(svg);
    if (idea.personalized) {
      const problems = templateProblems(svg);
      if (!problems.length) {
        // A long name must still fit without becoming tiny.
        try {
          const long = await fitName(svg, "Maximiliaan Jr");
          const size = (s: string) => Number(s.match(/id\s*=\s*["']personal-name["'][^>]*font-size\s*=\s*["']?([\d.]+)/i)?.[1] ?? 0);
          if (size(long) && size(long) < size(svg) * 0.45) problems.push("the name's line is too narrow: a long name becomes tiny. Give the name more width");
        } catch (err) {
          problems.push((err as Error).message);
        }
      }
      if (problems.length) {
        if (attempt >= DESIGN_ATTEMPTS) throw new Error(`Personalized design unusable: ${problems.join("; ")}`);
        feedback = `\n\nYour previous version can't be personalized: ${problems.join("; ")}. Fix exactly these points.`;
        continue;
      }
    }
    let png: Buffer;
    try {
      png = await prepareDesign(svg);
    } catch (err) {
      if (!(err instanceof DesignLayoutError) || attempt >= DESIGN_ATTEMPTS) throw err;
      feedback =
        `\n\nYour previous version was cut off at the ${err.edges.join(" and ")} edge. ` +
        "Make the text smaller or split it over more lines, and keep clear of the margins.";
      continue;
    }
    const intended = idea.personalized ? intendedText(idea.slogan, svg) : idea.slogan;
    const verdict = await reviewDesign(await sharp(Buffer.from(svg), { density: 150 }).png().toBuffer(), intended, idea.style);
    if (verdict.ok) return { svg, png };
    await log?.info(`Ontwerp afgekeurd (${idea.slogan}): ${verdict.problems.join("; ")}`, { attempt }, taskId);
    if (attempt >= DESIGN_ATTEMPTS) throw new Error(`Design failed the quality check: ${verdict.problems.join("; ")}`);
    feedback =
      `\n\nThe quality check rejected your previous version (it read: "${verdict.textAsRendered}"). Problems: ${verdict.problems.join("; ")}. ` +
      "Draw it again, simpler, and avoid every one of these problems.";
  }
}

const MIN_MUG_PHOTOS = 2;

const MAX_MOCKUPS = 8;

/** Which mockups to make: one variant per colour (up to the type's limit), grouped by print file. */
export function mockupGroups(variants: ListingVariant[], colors: number, seed = 0): { file: string; placement: string; width: number; height: number; variantIds: number[] }[] {
  const unique: ListingVariant[] = [];
  for (const v of variants) if (!unique.some((x) => x.color === v.color)) unique.push(v);
  // Rotate by the listing's seed so the main photo is not the same colour (black) on every listing.
  const shift = unique.length ? seed % unique.length : 0;
  const perColor = [...unique.slice(shift), ...unique.slice(0, shift)];
  const groups = new Map<string, { file: string; placement: string; width: number; height: number; variantIds: number[] }>();
  for (const v of perColor.slice(0, Math.max(1, colors))) {
    const g = groups.get(v.file) ?? { file: v.file, placement: v.placement, width: v.width, height: v.height, variantIds: [] };
    g.variantIds.push(v.variantId);
    groups.set(v.file, g);
  }
  return [...groups.values()];
}

/** Uploads Printful product photos to an Etsy listing from `startRank` on. Returns how many were added. */
async function addMockups(
  listing: { title: string; designFile: string; productType: string; variants: unknown },
  etsyId: string,
  startRank: number,
  log: TaskContext["log"],
  taskId?: string,
): Promise<number> {
  if (!printful.isPrintfulConfigured() || config.publicUrl.includes("localhost")) return 0; // Printful needs a public URL
  try {
    const variants = (listing.variants as ListingVariant[] | null) ?? [];
    const entry = catalogEntry(listing.productType);
    let photos: string[];
    if (listing.productType === PRINTABLE.id) {
      photos = (await printableMockups(listing as unknown as { id: string; designSvg: string })).slice(0, 6);
    } else if (variants.length && entry) {
      const seed = [...listing.title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
      const groups = mockupGroups(variants, productType(listing.productType)?.mockupColors ?? 1, seed);
      const each = Math.max(2, Math.ceil(MAX_MOCKUPS / groups.length));
      photos = [];
      for (const g of groups) {
        const urls = await printful.generateMockup(designUrl(g.file), { width: g.width, height: g.height }, {
          productId: entry.productId,
          variantIds: g.variantIds,
          placement: g.placement,
        });
        photos.push(...urls.slice(0, each));
      }
      photos = photos.slice(0, MAX_MOCKUPS);
    } else {
      photos = (await printful.generateMockup(designUrl(listing.designFile), getPrintSize())).slice(0, MAX_MOCKUPS);
    }
    let rank = startRank;
    for (const url of photos) {
      const img = Buffer.from(await (await fetch(url)).arrayBuffer());
      await etsy.uploadListingImage(etsyId, img, rank++);
    }
    if (photos.length < MIN_MUG_PHOTOS) {
      await log.warn(`Slechts ${photos.length} productfoto van Printful voor ${listing.title}`, { etsyId }, taskId);
    } else {
      await log.info(`${photos.length} productfoto's geüpload voor ${listing.title}`, { etsyId }, taskId);
    }
    return photos.length;
  } catch (err) {
    await log.warn(`Mockup failed for ${listing.title}: ${(err as Error).message}`, { etsyId }, taskId);
    return 0;
  }
}

/**
 * Listings on Etsy with too few photos (e.g. Printful refused the mockup) get their mug photos
 * added in front of the flat design. Safe to re-run: listings that have enough are skipped.
 */
async function addPhotos(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured()) return { skipped: "dry run or Etsy not connected" };
  const listings = await db.listing.findMany({
    // Downloads bring their own photos; Printful mockups are for physical products.
    where: {
      source: "agent",
      etsyListingId: { not: null },
      status: { in: ["uploaded", "active"] },
      designFile: { not: "" },
      NOT: { productType: { startsWith: "digital-" } },
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });
  let fixed = 0;
  for (const listing of listings) {
    const etsyId = listing.etsyListingId!;
    const count = await etsy.getListingImageCount(etsyId).catch(() => null);
    if (count === null || count > MIN_MUG_PHOTOS) continue; // gone from Etsy, or already has the design plus 2 photos
    if ((await addMockups(listing, etsyId, 1, log, taskId)) >= MIN_MUG_PHOTOS) fixed++;
    if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
  }
  await log.info(`Foto's aangevuld bij ${fixed} listing(s)`, undefined, taskId);
  // Videos are made from the photos, so they come after them.
  await enqueueOnce(ID, "add_videos");
  return { checked: listings.length, fixed };
}

/**
 * Photos for printable wall art: the design as a framed-style poster, from Printful's poster
 * mockups (when posters are set up), then a preview of the file on white.
 */
async function printableMockups(listing: { id: string; designSvg: string }): Promise<string[]> {
  const poster = catalogEntry("poster");
  const v = poster?.enabled ? poster.variants.find((x) => /18 x 24/.test(x.size)) ?? poster.variants[0] : undefined;
  if (!poster || !v || !printful.isPrintfulConfigured() || config.publicUrl.includes("localhost")) return [];
  const file = await saveDesign(await renderPrintFile(listing.designSvg, "center", v.width, v.height, "dark"), `${listing.id}-poster-mockup`);
  return printful.generateMockup(designUrl(file), { width: v.width, height: v.height }, { productId: poster.productId, variantIds: [v.variantId], placement: v.placement });
}

/** Uploads a printable wall-art listing: a digital draft, its photos and the 5 download files. */
async function uploadPrintable(
  listing: { id: string; title: string; description: string; tags: string[]; designSvg: string; etsyListingId: string | null; variants: unknown },
  log: TaskContext["log"],
  taskId?: string,
): Promise<boolean> {
  const entry = catalogEntry(PRINTABLE.id);
  if (!entry?.enabled || !entry.taxonomyId) {
    await log.warn(`Niet geüpload: ${listing.title} (${entry?.reason ?? "printbare posters staan uit; start catalog_setup"})`, undefined, taskId);
    return false;
  }
  let etsyId = listing.etsyListingId;
  if (!etsyId) {
    const draft = await etsy.createDraftListing({
      title: listing.title,
      description: withAiDisclosure(listing.description, true),
      priceCents: PRINTABLE.priceCents,
      tags: listing.tags,
      taxonomyId: entry.taxonomyId,
      digital: true,
    });
    etsyId = String(draft.listing_id);
    await db.listing.update({ where: { id: listing.id }, data: { etsyListingId: etsyId } });
  }
  let rank = 1;
  try {
    for (const url of (await printableMockups(listing)).slice(0, 6)) {
      await etsy.uploadListingImage(etsyId, Buffer.from(await (await fetch(url)).arrayBuffer()), rank++);
    }
  } catch (err) {
    await log.warn(`Poster mockup failed for ${listing.title}: ${(err as Error).message}`, { etsyId }, taskId);
  }
  const files = (listing.variants as DigitalFile[] | null) ?? [];
  if (!files.length) throw new Error(`No download files for ${listing.title}`);
  const preview = await sharp(await readFile(path.join(designsDir(), files[0].file))).resize(2000).png().toBuffer();
  await etsy.uploadListingImage(etsyId, preview, rank);
  const slug = listing.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40).replace(/-+$/, "");
  for (const [i, f] of files.entries()) {
    await etsy.uploadListingFile(etsyId, await readFile(path.join(designsDir(), f.file)), `${slug}-${f.name}.jpg`, i + 1);
  }
  await db.listing.update({ where: { id: listing.id }, data: { status: "uploaded", priceCents: PRINTABLE.priceCents, currency: etsy.es.currency } });
  await log.info(`Printbare poster geüpload: ${listing.title} (${rank - 1} foto's, ${files.length} bestanden)`, { etsyId }, taskId);
  return true;
}

async function uploadListings(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  // Without ids (e.g. started from chat): every local draft that never reached Etsy, such as
  // the ones made while DRY_RUN was on.
  const ids =
    (payload.listingIds as string[] | undefined) ??
    (
      await db.listing.findMany({
        where: { source: "agent", status: "draft", etsyListingId: null, designFile: { not: "" } },
        orderBy: { createdAt: "asc" },
        take: 10,
        select: { id: true },
      })
    ).map((l) => l.id);
  if (config.dryRun || !etsy.isEtsyConfigured()) {
    await log.info(`Dry run: ${ids.length} listing(s) kept as local drafts`, { ids }, taskId);
    return { uploaded: 0, dryRun: true };
  }

  if (!etsy.isEtsyListingReady()) {
    throw new Error("Etsy shop settings are not known yet (shipping profile, processing profile, category). Run etsy_setup first.");
  }
  const uploaded: string[] = [];
  for (const id of ids) {
    const listing = await db.listing.findUniqueOrThrow({ where: { id } });
    if (listing.status !== "draft") continue; // already on Etsy
    if (listing.productType === PRINTABLE.id) {
      if (await uploadPrintable(listing, log, taskId)) uploaded.push(id);
      continue;
    }
    const variants = (listing.variants as ListingVariant[] | null) ?? [];
    const entry = catalogEntry(listing.productType);
    if (variants.length && (!entry || !entry.enabled)) {
      await log.warn(`Niet geüpload: ${listing.title} (${entry?.reason ?? `producttype ${listing.productType} staat uit`})`, undefined, taskId);
      continue;
    }
    // A retry resumes a listing that reached Etsy but didn't get its sizes or photos yet.
    let etsyId = listing.etsyListingId;
    if (!etsyId) {
      const draft = await etsy.createDraftListing({
        title: listing.title,
        description: withAiDisclosure(listing.description),
        // The current price, also for drafts made before it changed.
        priceCents: variants.length ? Math.min(...variants.map((v) => v.priceCents)) : etsy.es.priceCents,
        tags: listing.tags,
        taxonomyId: entry?.taxonomyId ?? undefined,
        shippingProfileId: entry?.shippingProfileId ?? undefined,
      });
      etsyId = String(draft.listing_id);
      await db.listing.update({ where: { id }, data: { etsyListingId: etsyId } });
    }
    if (variants.length) await etsy.updateListingInventory(etsyId, buildInventory(variants, etsy.es.readinessStateId));
    if (listing.personalized) await etsy.setListingPersonalization(etsyId, [PERSONALIZATION_QUESTION]);

    // A mug opens with a close-up where the joke fills the frame (readable on a phone), then Printful's
    // product photos, then (personalized) the "add any name" photo; the flat design always goes last.
    let start = 1;
    if (MUGS.has(listing.productType) && listing.designSvg) {
      try {
        await etsy.uploadListingImage(etsyId, await mugCloseUp(listing.designSvg, mugColour(listing.productType)), 1);
        start = 2;
      } catch (err) {
        await log.warn(`Close-up mislukt voor ${listing.title}: ${(err as Error).message}`, { etsyId }, taskId);
      }
    }
    let rank = start + (await addMockups(listing, etsyId, start, log, taskId));
    if (listing.personalized) {
      try {
        await etsy.uploadListingImage(etsyId, await personalizationCard(listing.designSvg), rank);
        rank++;
      } catch (err) {
        await log.warn(`Naamfoto mislukt voor ${listing.title}: ${(err as Error).message}`, { etsyId }, taskId);
      }
    }
    const design = await readFile(path.join(designsDir(), listing.designFile));
    await etsy.uploadListingImage(etsyId, design, rank);
    await db.listing.update({
      where: { id },
      data: {
        status: "uploaded",
        priceCents: variants.length ? Math.min(...variants.map((v) => v.priceCents)) : etsy.es.priceCents,
        currency: etsy.es.currency,
      },
    });
    uploaded.push(id);
    // Heartbeat: waiting on Printful's rate limit must not make the task look stuck.
    if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
  }

  if (uploaded.length === 0) return { uploaded: 0 };
  await enqueueOnce(ID, "add_videos");
  const { now, ask } = await splitForAutoPublish(uploaded);
  if (now.length) await enqueue(ID, "publish_listings", { listingIds: now });
  if (ask.length) {
    await requestApproval({
      agentId: ID,
      kind: "etsy_publish",
      title: `${ask.length} Etsy-listing(s) publiceren`,
      details:
        `De concepten staan op Etsy. Bekijk elk ontwerp eerst (Etsy eist menselijke controle per listing) op ` +
        `${config.publicUrl}/dashboard/ → Bedrijven → Etsy-winkel, en keur ze daar per stuk goed of af. Publiceren kost $0,20 per stuk. Na publiceren: zet ze aan in Etsy Ads (Shop Manager → Marketing → Etsy Ads → Listings → filter Uit → alles selecteren → Aan), tenzij Etsy dat al automatisch deed.`,
      amountCents: ask.length * ETSY_LISTING_FEE_USD_CENTS,
      currency: "USD",
      payload: { listingIds: ask },
    });
  }
  return { uploaded: uploaded.length, publishedNow: now.length, waitingForApproval: ask.length };
}

/** Listings published today (each one is a recorded Etsy listing fee). */
async function publishedToday(): Promise<number> {
  return db.cost.count({ where: { agentId: ID, category: "etsy_fee", occurredAt: { gte: startOfDay(new Date(), config.timezone) } } });
}

/** Which new listings go live right away (within the daily allowance) and which wait for Jarne. */
export async function splitForAutoPublish(ids: string[]): Promise<{ now: string[]; ask: string[] }> {
  if (config.etsy.autoPublish) return { now: ids, ask: [] };
  const room = Math.max(0, config.etsy.autoPublishPerDay - (await publishedToday()));
  return { now: ids.slice(0, room), ask: ids.slice(room) };
}

async function publishListings(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const ids = (payload.listingIds as string[]) ?? [];
  let published = 0;
  for (const id of ids) {
    const listing = await db.listing.findUniqueOrThrow({ where: { id } });
    if (!listing.etsyListingId || listing.status === "active") continue;
    await etsy.activateListing(listing.etsyListingId);
    await db.listing.update({ where: { id }, data: { status: "active" } });
    await recordCost({
      agentId: ID,
      category: "etsy_fee",
      amountCents: ETSY_LISTING_FEE_USD_CENTS,
      currency: "USD",
      note: `Listing fee: ${listing.title}`,
    });
    published++;
  }
  await log.info(`Published ${published} listing(s) on Etsy`, { ids }, taskId);
  return { published };
}

/**
 * Brings the shop's real listings into the system: anything active on Etsy that we don't know yet
 * (for example mugs Jarne placed by hand through Printful) is added, known ones are updated, and
 * listings that are no longer active are marked ended. Orders for listings the agent didn't create
 * are left to Printful's own Etsy integration (fulfilReceipt skips them).
 */
export async function upsertEtsyListings(
  listings: etsy.EtsyListing[],
  imageFor: (listingId: number) => Promise<string | null>,
): Promise<{ added: number; updated: number; ended: number }> {
  let added = 0;
  let updated = 0;
  const activeIds = new Set(listings.map((l) => String(l.listing_id)));
  for (const l of listings) {
    const etsyListingId = String(l.listing_id);
    const fields = {
      title: decodeEntities(l.title).slice(0, 140),
      description: decodeEntities(l.description),
      tags: l.tags.map(decodeEntities),
      priceCents: etsy.moneyToCents(l.price),
      currency: l.price.currency_code,
      status: "active",
      favorites: l.num_favorers ?? 0,
    };
    const known = await db.listing.findUnique({ where: { etsyListingId } });
    if (known) {
      await db.listing.update({ where: { id: known.id }, data: fields });
      updated++;
    } else {
      await db.listing.create({
        data: {
          ...fields,
          etsyListingId,
          niche: "Etsy-winkel",
          source: "etsy",
          designSvg: "",
          designFile: "",
          imageUrl: await imageFor(l.listing_id).catch(() => null),
        },
      });
      added++;
    }
  }
  const gone = await db.listing.updateMany({
    where: { status: "active", etsyListingId: { not: null, notIn: [...activeIds] } },
    data: { status: "ended" },
  });
  return { added, updated, ended: gone.count };
}

async function syncListings(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "etsy not connected" };
  const result = await upsertEtsyListings(await etsy.getActiveListings(), etsy.getMainImageUrl);
  // Products Printify published: link them to their Etsy listing.
  if (printify.isPrintifyConfigured()) await printifyLink().catch((err: Error) => log.warn(`Printify koppelen mislukt: ${err.message}`, undefined, taskId));
  const drafts = await etsy.getListingsByState("draft");
  const reviewed = await settleReviewedDrafts(new Set(drafts.map((l) => String(l.listing_id))));
  if (result.added || result.ended || reviewed.removed || reviewed.closedApprovals) {
    await log.info(
      `Etsy-winkel bijgewerkt: ${result.added} nieuw, ${result.updated} bijgewerkt, ${result.ended} beëindigd, ` +
        `${reviewed.removed} concept(en) verwijderd op Etsy, ${reviewed.closedApprovals} publicatieverzoek(en) afgesloten`,
      { ...result, ...reviewed },
      taskId,
    );
  }
  return { ...result, ...reviewed };
}

/**
 * Drafts Jarne published or deleted by hand on Etsy: a draft that is neither live (the active sync
 * already marked those) nor still a draft was deleted, so it is marked removed. Publish requests
 * whose listings are all no longer waiting are closed, so Telegram stops asking about them.
 */
export async function settleReviewedDrafts(draftIds: Set<string>): Promise<{ removed: number; closedApprovals: number }> {
  const waiting = await db.listing.findMany({ where: { status: "uploaded", etsyListingId: { not: null } } });
  const gone = waiting.filter((l) => !draftIds.has(l.etsyListingId!)).map((l) => l.id);
  if (gone.length) await db.listing.updateMany({ where: { id: { in: gone } }, data: { status: "removed" } });

  let closedApprovals = 0;
  const pending = await db.approval.findMany({ where: { kind: "etsy_publish", status: "pending" } });
  for (const a of pending) {
    const ids = ((a.payload as { listingIds?: string[] }).listingIds ?? []).map(String);
    const stillWaiting = await db.listing.count({ where: { id: { in: ids }, status: "uploaded" } });
    if (stillWaiting > 0) continue;
    await db.approval.update({ where: { id: a.id }, data: { status: "executed", decidedAt: new Date() } });
    closedApprovals++;
  }
  return { removed: gone.length, closedApprovals };
}

/**
 * Puts the shop's return policy on every listing that has none (Etsy requires one on live listings).
 * The policy is the shop's own, or else the one Jarne set on any listing by hand. Safe to re-run.
 */
async function fixReturnPolicy(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "etsy not connected" };
  const listings = [...(await etsy.getListingsByState("active")), ...(await etsy.getListingsByState("draft"))];
  const policyId = (await etsy.getReturnPolicies())[0]?.return_policy_id ?? mostUsedId(listings, "return_policy_id");
  if (!policyId) {
    throw new Error(
      "Geen retourbeleid gevonden in de winkel of op een listing. Zet het retourbeleid één keer met de hand op één listing " +
        "(of maak er één in Shop Manager → Instellingen → Beleid); daarna zet deze taak het op alle andere.",
    );
  }
  await saveReturnPolicy(policyId);
  if (config.dryRun) return { dryRun: true, policyId };
  let fixed = 0;
  for (const l of listings) {
    if (l.return_policy_id) continue;
    await etsy.setListingReturnPolicy(String(l.listing_id), policyId);
    fixed++;
    if (taskId && fixed % 10 === 0) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
  }
  await log.info(`Retourbeleid #${policyId} gezet op ${fixed} listing(s); nieuwe listings krijgen het voortaan ook`, undefined, taskId);
  return { policyId, fixed };
}

/**
 * Daily upkeep after the morning's listings are up: fills in missing product photos, puts the
 * return policy on listings without one, and uploads drafts that never reached Etsy. Each step is
 * its own task, so a failure shows up in Problems with its own reason.
 */
const VIDEOS_PER_RUN = 25;
const VIDEO_FAILS_KEY = "etsy.video.failures";

/**
 * Gives every live and draft listing without a video a short one made from its own photos (Etsy
 * shows it in search). Covers listings placed by hand too. Works in batches: when more are left it
 * queues itself again. A listing that failed twice is skipped. Free on Etsy, safe to re-run.
 */
async function addVideos(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run or Etsy not connected" };
  if (!(await ffmpegAvailable())) throw new Error("ffmpeg ontbreekt op de server; het staat in de Dockerfile, dus deploy opnieuw");
  const failures = (await getSetting<Record<string, number>>(VIDEO_FAILS_KEY)) ?? {};
  const listings = [...(await etsy.getListingsByState("active")), ...(await etsy.getListingsByState("draft"))];
  const titles: string[] = [];
  let checked = 0;
  let left = 0;
  for (const l of listings) {
    const id = String(l.listing_id);
    if ((failures[id] ?? 0) >= 2) continue;
    if (titles.length >= VIDEOS_PER_RUN) {
      left++;
      continue;
    }
    checked++;
    try {
      if ((await etsy.getListingVideoCount(id)) > 0) continue;
      const urls = (await etsy.getListingImageUrls(id)).slice(0, MAX_PHOTOS);
      if (!urls.length) continue;
      const photos = await Promise.all(
        urls.map(async (u) => {
          const res = await fetch(u);
          if (!res.ok) throw new Error(`photo download failed: ${res.status}`);
          return Buffer.from(await res.arrayBuffer());
        }),
      );
      const video = await makeListingVideo(photos);
      await etsy.uploadListingVideo(id, video, `listing-${id}.mp4`);
      titles.push(decodeEntities(l.title));
    } catch (err) {
      failures[id] = (failures[id] ?? 0) + 1;
      await log.warn(`Video mislukt voor ${decodeEntities(l.title)}: ${(err as Error).message}`, { listingId: id }, taskId);
    }
  }
  await setSetting(VIDEO_FAILS_KEY, failures);
  if (titles.length) {
    await log.info(`Video toegevoegd aan ${titles.length} listing(s)${left ? `, nog ${left} te gaan` : ""}:\n${titles.join("\n")}`, undefined, taskId);
  }
  if (left) await enqueue(ID, "add_videos", {});
  return { added: titles.length, checked, left };
}

/** Test addresses: what an order to each market costs (Printful's tax and shipping depend on the address). */
const PRICING_MARKETS = [
  { country: "US", eu: false, label: "VS", recipient: { name: "Test", address1: "100 Main St", city: "Los Angeles", state_code: "CA", country_code: "US", zip: "90012" } },
  { country: "GB", eu: false, label: "VK", recipient: { name: "Test", address1: "10 High Street", city: "London", country_code: "GB", zip: "SW1A 1AA" } },
  { country: "DE", eu: true, label: "Duitsland", recipient: { name: "Test", address1: "Unter den Linden 1", city: "Berlin", country_code: "DE", zip: "10117" } },
  { country: "BE", eu: true, label: "België", recipient: { name: "Test", address1: "Wetstraat 1", city: "Brussel", country_code: "BE", zip: "1000" } },
];
export const PRICING_KEY = "pricing.report";
const SALE_LEVELS = [0, 0.2, 0.3];
/** The shop's rule: every item leaves at least this much, also during a sale of RULE_SALE off. */
export const MIN_SALE_PROFIT_CENTS = 500;
export const RULE_SALE = 0.2;

export interface PricingRow {
  type: string;
  label: string;
  size: string;
  market: string;
  priceCents: number;
  shippingChargedCents: number;
  printfulCents: number;
  printfulShippingCents: number;
  printfulVatCents: number;
  profit: Record<string, number>;
  profitOffsiteCents: number;
  maxDiscountPct: number;
}

/**
 * The real profit of every product in every main market: asks Printful what an order would cost
 * (product, shipping, VAT) and reads what the Etsy shipping profile charges the buyer, then works
 * out Etsy's fees, the profit at 0/20/30% off, and the deepest sale that still leaves €3.
 */
async function pricingReport(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!printful.hasPrintfulToken() || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "Printful or Etsy not connected" };
  const rows: PricingRow[] = [];
  const problems: string[] = [];
  for (const entry of enabledTypes().filter((e) => !e.digital)) {
    // Printful's price doesn't depend on the design: a simple test print file of the right size will do.
    const files = new Map<string, string>();
    const fileFor = async (v: CatalogVariant) => {
      const key = `${v.placement}-${v.width}x${v.height}`;
      if (!files.has(key)) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 400"><text x="500" y="250" font-size="160" text-anchor="middle" font-family="sans-serif">SAMPLE</text></svg>`;
        files.set(key, await saveDesign(await renderPrintFile(svg, entry.layout, v.width, v.height, "dark"), `pricing-sample-${entry.typeId}-${key}`));
      }
      return files.get(key)!;
    };
    // Every size (one colour each: Printful prices a size the same in every colour).
    const picks = [...new Map(entry.variants.map((v) => [v.size, v] as const)).values()];
    const destinations = entry.shippingProfileId ? (await etsy.getShippingProfile(entry.shippingProfileId)).shipping_profile_destinations : [];
    for (const v of picks) {
      const file = await fileFor(v);
      for (const m of PRICING_MARKETS) {
        try {
          const c = await printful.estimateCosts({ recipient: m.recipient, items: [{ variantId: v.variantId, quantity: 1, fileUrl: designUrl(file), placement: v.placement }] });
          const toCents = (x: string) => toEurCents(Math.round(Number(x) * 100), c.currency);
          const charged = etsy.shippingCostFor(destinations, m.country, m.eu);
          if (charged === null) {
            problems.push(`${entry.label}: je verzendprofiel "${entry.shippingProfileTitle}" verzendt niet naar ${m.label}`);
            continue;
          }
          const base = { priceCents: v.priceCents, shippingChargedCents: charged, printfulTotalCents: toCents(c.total) };
          rows.push({
            type: entry.typeId,
            label: entry.label,
            size: v.size,
            market: m.label,
            priceCents: v.priceCents,
            shippingChargedCents: charged,
            printfulCents: toCents(c.total),
            printfulShippingCents: toCents(c.shipping),
            printfulVatCents: toCents(c.vat) + toCents(c.tax),
            profit: Object.fromEntries(SALE_LEVELS.map((d) => [`${d * 100}`, saleProfit({ ...base, discountPct: d }).profitCents])),
            profitOffsiteCents: saleProfit({ ...base, offsiteAds: true }).profitCents,
            maxDiscountPct: maxDiscountPct(base, MIN_SALE_PROFIT_CENTS),
          });
        } catch (err) {
          problems.push(`${entry.label} ${v.size} → ${m.label}: ${(err as Error).message}`);
        }
        if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
      }
    }
  }
  const printable = saleProfit({ priceCents: PRINTABLE.priceCents, shippingChargedCents: 0, printfulTotalCents: 0 });
  // Sizes that break the rule, with the lowest price that would meet it in every market.
  const breaking = new Map<string, { label: string; size: string; priceCents: number; neededCents: number }>();
  for (const r of rows) {
    if (r.profit[String(RULE_SALE * 100)] >= MIN_SALE_PROFIT_CENTS) continue;
    const needed = priceFor(MIN_SALE_PROFIT_CENTS, { shippingChargedCents: r.shippingChargedCents, printfulTotalCents: r.printfulCents }, RULE_SALE);
    const key = `${r.label}|${r.size}`;
    const prev = breaking.get(key);
    if (!prev || needed > prev.neededCents) breaking.set(key, { label: r.label, size: r.size, priceCents: r.priceCents, neededCents: needed });
  }
  // Listings placed by hand (through Printful) aren't priced by the catalogue: they are white mugs,
  // so anything below what the white 11 oz mug needs loses money or breaks the rule.
  const mugRows = rows.filter((r) => r.type === "mug" && r.size === "11 oz");
  const mugFloor = mugRows.length
    ? Math.max(...mugRows.map((r) => priceFor(MIN_SALE_PROFIT_CENTS, { shippingChargedCents: r.shippingChargedCents, printfulTotalCents: r.printfulCents }, RULE_SALE)))
    : 0;
  const handPriced = mugFloor
    ? await db.listing.findMany({ where: { source: "etsy", status: "active", priceCents: { lt: mugFloor } }, select: { title: true, priceCents: true } })
    : [];
  for (const l of handPriced) {
    breaking.set(`hand|${l.title}`, { label: `Met de hand geplaatst: "${l.title.slice(0, 60)}"`, size: "", priceCents: l.priceCents, neededCents: mugFloor });
  }
  await setSetting(PRICING_KEY, {
    at: new Date().toISOString(),
    rule: { minProfitCents: MIN_SALE_PROFIT_CENTS, salePct: RULE_SALE * 100 },
    rows,
    problems,
    breaking: [...breaking.values()],
    printableProfitCents: printable.profitCents,
  });

  const eur = (c: number) => `€${(c / 100).toFixed(2)}`;
  const lines = [...new Set(rows.map((r) => r.label))].map((label) => {
    const rs = rows.filter((r) => r.label === label);
    const worst = rs.reduce((a, b) => (a.profit["0"] < b.profit["0"] ? a : b));
    const deepest = Math.min(...rs.map((r) => r.maxDiscountPct));
    return `${label}: winst ${eur(Math.min(...rs.map((r) => r.profit["0"])))}–${eur(Math.max(...rs.map((r) => r.profit["0"])))} (laagst: ${worst.size} naar ${worst.market}), bij 20% korting ${eur(Math.min(...rs.map((r) => r.profit["20"])))}, max. korting voor ${eur(MIN_SALE_PROFIT_CENTS)} winst: ${deepest}%`;
  });
  await log.info(
    `Prijscheck: ${rows.length} combinaties doorgerekend met echte Printful-kosten en je Etsy-verzendprijzen\n${lines.join("\n")}` +
      `\nPrintbare poster: ${eur(printable.profitCents)} per verkoop` +
      (breaking.size
        ? `\n⚠️ Onder de regel (min. ${eur(MIN_SALE_PROFIT_CENTS)} winst bij ${RULE_SALE * 100}% korting):\n` +
          [...breaking.values()].map((b) => `${b.label} ${b.size}: nu ${eur(b.priceCents)}, nodig ${eur(b.neededCents)}`).join("\n")
        : `\n✓ Elke maat haalt de regel: min. ${eur(MIN_SALE_PROFIT_CENTS)} winst, ook bij ${RULE_SALE * 100}% korting`) +
      (problems.length ? `\nLet op:\n${problems.join("\n")}` : ""),
    undefined,
    taskId,
  );
  return { rows: rows.length, problems: problems.length, breaking: breaking.size };
}

/**
 * Puts the current prices from lib/catalog.ts on every listing the agent made (live and draft):
 * looks the catalogue up again, then rewrites each listing's sizes and prices on Etsy. Personalized
 * listings keep their extra. Listings already at the right price are skipped; safe to re-run.
 */
async function repriceListings(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run or Etsy not connected" };
  await findCatalog();
  const listings = await db.listing.findMany({
    where: { source: "agent", status: { in: ["uploaded", "active"] }, etsyListingId: { not: null }, productType: { not: PRINTABLE.id } },
  });
  let changed = 0;
  const failed: string[] = [];
  for (const listing of listings) {
    const variants = (listing.variants as ListingVariant[] | null) ?? [];
    const entry = catalogEntry(listing.productType);
    if (!variants.length || !entry) continue;
    const extra = listing.personalized ? PERSONALIZATION_EXTRA_CENTS : 0;
    const price = new Map(entry.variants.map((v) => [v.variantId, v.priceCents + extra]));
    const updated = variants.map((v) => ({ ...v, priceCents: price.get(v.variantId) ?? v.priceCents }));
    if (updated.every((v, i) => v.priceCents === variants[i].priceCents)) continue;
    try {
      await etsy.updateListingInventory(listing.etsyListingId!, buildInventory(updated, etsy.es.readinessStateId));
      await db.listing.update({
        where: { id: listing.id },
        data: { variants: updated as unknown as object, priceCents: Math.min(...updated.map((v) => v.priceCents)) },
      });
      changed++;
    } catch (err) {
      failed.push(`${listing.title}: ${(err as Error).message}`);
    }
    if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
  }
  await log.info(
    `Prijzen bijgewerkt op ${changed} listing(s)` + (failed.length ? `; ${failed.length} mislukt:\n${failed.join("\n")}` : ""),
    undefined,
    taskId,
  );
  if (failed.length && !changed) throw new Error(`Prijzen bijwerken mislukte: ${failed[0]}`);
  return { changed, failed: failed.length };
}

/**
 * Redraws the print files of existing listings with the current layout (e.g. after a print got
 * bigger) and replaces their Etsy photos and video, so the photos always match what Printful prints.
 * Prices stay as they are. Payload: listingIds, or productTypes (all live and draft listings of
 * those types). Etsy allows 10 photos, so the old ones go first, keeping one until the new ones are up.
 */
async function refreshListings(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run or Etsy not connected" };
  const ids = Array.isArray(payload.listingIds) ? (payload.listingIds as string[]) : undefined;
  const types = Array.isArray(payload.productTypes) ? (payload.productTypes as string[]) : undefined;
  if (!ids && !types) throw new Error("Geef listingIds of productTypes mee");
  const listings = await db.listing.findMany({
    where: {
      source: "agent",
      status: { in: ["uploaded", "active"] },
      etsyListingId: { not: null },
      ...(ids ? { id: { in: ids } } : { productType: { in: types } }),
    },
  });
  if (await needsFreezeApproval("refresh_listings", payload, listings.filter((l) => l.status === "active").length, "Printbestanden en foto's vervangen")) {
    return { waiting: "Jarnes akkoord (tot 15 december)" };
  }
  const done: string[] = [];
  for (const listing of listings) {
    const entry = catalogEntry(listing.productType);
    const old = (listing.variants as ListingVariant[] | null) ?? [];
    if (!entry || !old.length || !listing.designSvg || PRINTFUL_RETIRED.has(listing.productType)) continue;
    const etsyId = listing.etsyListingId!;
    try {
      const price = new Map(old.map((v) => [v.variantId, v.priceCents]));
      const variants = (await renderVariants(listing.designSvg, entry, listing.id))
        .filter((v) => price.has(v.variantId))
        .map((v) => ({ ...v, priceCents: price.get(v.variantId)! }));
      const updated = await db.listing.update({ where: { id: listing.id }, data: { variants: variants as unknown as object, designFile: variants[0].file } });

      const oldImages = await etsy.getListingImageIds(etsyId);
      for (const id of oldImages.slice(1)) await etsy.deleteListingImage(etsyId, id);
      let rank = 1 + (await addMockups(updated, etsyId, 1, log, taskId));
      if (rank === 1) throw new Error("Printful gaf geen nieuwe productfoto's; de oude hoofdfoto blijft staan");
      if (listing.personalized) await etsy.uploadListingImage(etsyId, await personalizationCard(listing.designSvg), rank++);
      await etsy.uploadListingImage(etsyId, await readFile(path.join(designsDir(), variants[0].file)), rank);
      if (oldImages[0]) await etsy.deleteListingImage(etsyId, oldImages[0]);
      for (const v of await etsy.getListingVideoIds(etsyId)) await etsy.deleteListingVideo(etsyId, v);
      done.push(listing.title);
    } catch (err) {
      await log.warn(`Vernieuwen mislukt voor ${listing.title}: ${(err as Error).message}`, undefined, taskId);
    }
    if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
  }
  if (done.length) await enqueueOnce(ID, "add_videos");
  await log.info(`Printbestanden en foto's vernieuwd voor ${done.length} listing(s)${done.length ? `:\n${done.join("\n")}` : ""}`, undefined, taskId);
  return { refreshed: done.length };
}

const RetitleSchema = z.object({ titles: z.array(z.object({ id: z.string(), title: z.string() })) });
const OLD_TITLES_KEY = "etsy.titles.before";

/** A new title is used only when it is short, real and keeps "Personalized" / "Printable" where the old one had it. */
export function acceptableTitle(oldTitle: string, title: string): boolean {
  const t = title.trim();
  if (t.length < 15 || t.length > 80 || t === oldTitle.trim()) return false;
  // A hook cut off mid-phrase ("… Turned By") reads as a mistake.
  if (/\b(by|for|and|of|to|with|the|a|an|from|in|on|&)$/i.test(t)) return false;
  // "Name" is only allowed once, as in "Personalized … with Name"; "Turned by Name" is a leftover placeholder.
  if ((t.match(/\bName\b/g) ?? []).length > 1 || /\bby Name\b/i.test(t)) return false;
  for (const word of ["Personalized", "Printable", "Digital Download"]) {
    if (new RegExp(word, "i").test(oldTitle) && !new RegExp(word === "Digital Download" ? "Printable|Digital|Download" : word, "i").test(t)) return false;
  }
  return true;
}

/**
 * Rewrites the titles of all live listings (the bot's and those placed by hand) into short, direct
 * ones (TITLE_RULE). Tags stay as they are and keep carrying the extra search words. The old titles
 * are kept in the database so this can be undone. Payload: apply=false only proposes.
 */
const TITLE_TEST_KEY = "etsy.titleTest.before";

/**
 * The test ran on every long title once (26 Nov, 114 listings) before it was limited to 8: put the old title
 * back on all but the 8 oldest, and keep those 8 as the test (with their old title and tags saved for undo).
 */
async function narrowTitleTest(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const old = (await getSetting<Record<string, string>>(OLD_TITLES_KEY)) ?? {};
  const rows = await db.listing.findMany({ where: { etsyListingId: { in: Object.keys(old) } }, select: { etsyListingId: true, createdAt: true, tags: true } });
  const keep = new Set(
    pickTitleTest(rows.map((r) => ({ id: r.etsyListingId!, title: old[r.etsyListingId!], createdAt: r.createdAt })), undefined).map((r) => r.id),
  );
  const test = (await getSetting<Record<string, { title: string; tags: string[] }>>(TITLE_TEST_KEY)) ?? {};
  let restored = 0;
  for (const r of rows) {
    const id = r.etsyListingId!;
    if (keep.has(id)) {
      test[id] ??= { title: old[id], tags: r.tags };
      continue;
    }
    try {
      await etsy.updateListingSeo(id, old[id], r.tags);
      await db.listing.updateMany({ where: { etsyListingId: id }, data: { title: old[id] } });
      delete old[id];
      restored++;
    } catch (err) {
      await log.warn(`Oude titel terugzetten mislukt (${old[id]}): ${(err as Error).message}`, undefined, taskId);
    }
    if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
  }
  for (const id of keep) delete old[id];
  await setSetting(OLD_TITLES_KEY, old);
  await setSetting(TITLE_TEST_KEY, test);
  await log.info(`Korte-titeltest teruggebracht tot ${keep.size} listings; ${restored} listing(s) hebben hun oude titel terug`, undefined, taskId);
  return { restored, test: keep.size };
}

/** Puts the old titles and tags back on the short-title test listings. */
async function undoTitleTest(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const before = (await getSetting<Record<string, { title: string; tags: string[] }>>(TITLE_TEST_KEY)) ?? {};
  let restored = 0;
  for (const [id, old] of Object.entries(before)) {
    try {
      await etsy.updateListingSeo(id, old.title, old.tags);
      await db.listing.updateMany({ where: { etsyListingId: id }, data: { title: old.title, tags: old.tags } });
      delete before[id];
      restored++;
    } catch (err) {
      await log.warn(`Terugzetten mislukt voor ${old.title}: ${(err as Error).message}`, undefined, taskId);
    }
  }
  await setSetting(TITLE_TEST_KEY, before);
  await log.info(`Korte-titeltest teruggedraaid: ${restored} listing(s) hebben hun oude titel en tags terug`, undefined, taskId);
  return { restored };
}

async function retitleListings(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run or Etsy not connected" };
  const apply = payload.apply !== false;
  // A test on 8 listings only (Jarne): the given ids, else the 8 oldest live listings with a long title.
  const all = await etsy.getListingsByState("active");
  const known = new Map((await db.listing.findMany({ where: { etsyListingId: { not: null } }, select: { etsyListingId: true, createdAt: true } })).map((r) => [r.etsyListingId!, r.createdAt]));
  const ids = Array.isArray(payload.listingIds) ? (payload.listingIds as unknown[]).map(String) : undefined;
  const picked = new Set(
    pickTitleTest(
      all.map((l) => ({ id: String(l.listing_id), title: decodeEntities(l.title), createdAt: known.get(String(l.listing_id)) ?? new Date() })),
      ids,
    ).map((r) => r.id),
  );
  const live = all.filter((l) => picked.has(String(l.listing_id)));
  const before = (await getSetting<Record<string, { title: string; tags: string[] }>>(TITLE_TEST_KEY)) ?? {};
  const changes: { id: string; from: string; to: string; tags: string[] }[] = [];
  for (let i = 0; i < live.length; i += 20) {
    const batch = live.slice(i, i + 20);
    const { titles } = await askJson({
      agentId: ID,
      purpose: "pod_retitle",
      effort: "low",
      schema: RetitleSchema,
      system: "You write Etsy listing titles that a buyer understands in one glance and that match what they search for.",
      prompt:
        `Rewrite each title: ${TITLE_RULE}. Keep the exact product word (Mug, Hoodie, T-Shirt, Tote Bag, Poster, Printable…), ` +
        "keep 'Personalized … with Name' for personalized items and 'Printable' for downloads, and keep the design's own text as the hook " +
        "(shorten it if needed). Return every id with its new title.\n\n" +
        batch.map((l) => `id ${l.listing_id}: ${decodeEntities(l.title)}`).join("\n"),
    });
    for (const l of batch) {
      const to = titles.find((t) => t.id === String(l.listing_id))?.title?.trim() ?? "";
      const from = decodeEntities(l.title);
      if (acceptableTitle(from, to)) changes.push({ id: String(l.listing_id), from, to, tags: l.tags.map(decodeEntities) });
    }
  }
  let changed = 0;
  if (apply) {
    for (const c of changes) {
      try {
        before[c.id] ??= { title: c.from, tags: c.tags };
        await setSetting(TITLE_TEST_KEY, before);
        await etsy.updateListingSeo(c.id, c.to, c.tags);
        await db.listing.updateMany({ where: { etsyListingId: c.id }, data: { title: c.to } });
        changed++;
      } catch (err) {
        await log.warn(`Titel niet gewijzigd (${c.from}): ${(err as Error).message}`, undefined, taskId);
      }
      if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
    }
  }
  const examples = changes.slice(0, 8).map((c) => `• ${c.from}\n  → ${c.to}`).join("\n");
  await log.info(`${apply ? `Titels ingekort op ${changed}` : `Voorstel voor ${changes.length}`} van ${live.length} lange listings:\n${examples}`, { changes }, taskId);
  return { long: live.length, proposed: changes.length, changed };
}

async function maintenance(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run or Etsy not connected" };
  const stuck = await db.listing.count({
    where: { source: "agent", status: "draft", designFile: { not: "" }, createdAt: { lt: new Date(Date.now() - 2 * 60 * 60 * 1000) } },
  });
  await enqueueOnce(ID, "add_photos");
  await enqueueOnce(ID, "fix_return_policy");
  await enqueueOnce(ID, "add_ai_disclosure");
  if (stuck) await enqueueOnce(ID, "upload_listings");
  await log.info(`Dagelijks onderhoud gestart: foto's en video's aanvullen, retourbeleid${stuck ? `, ${stuck} vastgelopen concept(en) uploaden` : ""}`, undefined, taskId);
  return { stuckDrafts: stuck };
}

/** Looks up the product range (Printful variants, Etsy categories and shipping profiles) and reports it. */
async function catalogSetup(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!printful.hasPrintfulToken() || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) {
    return { skipped: "Printful or Etsy not connected" };
  }
  const entries = await findCatalog();
  const on = entries.filter((e) => e.enabled);
  const lines = entries.map((e) => {
    if (!e.enabled) return `✗ ${e.label}: ${e.reason}`;
    if (e.digital) return `✓ ${e.label}: digitaal, winst ca. €${(estimatedProfitCents(PRINTABLE.priceCents, 0) / 100).toFixed(2)} per verkoop, geen productie of verzending`;
    const margins = e.variants.map((v) => estimatedProfitCents(v.priceCents, v.costUsd));
    return `✓ ${e.label}: ${e.variants.length} varianten, winst ca. €${(Math.min(...margins) / 100).toFixed(2)}–${(Math.max(...margins) / 100).toFixed(2)} per stuk, verzendprofiel "${e.shippingProfileTitle}"`;
  });
  await log.info(`Productaanbod: ${on.length} van ${entries.length} soorten actief\n${lines.join("\n")}`, { entries: entries.map((e) => ({ type: e.typeId, enabled: e.enabled, reason: e.reason })) }, taskId);
  return { enabled: on.map((e) => e.typeId), off: entries.filter((e) => !e.enabled).map((e) => e.typeId) };
}

/** Rough profit per item in EUR cents: price minus Printful's cost and Etsy's fees (6.5% + ~4% payment + €0.30 + $0.20 listing). */
export function estimatedProfitCents(priceCents: number, costUsd: number): number {
  const cost = costUsd * 100 * config.budget.usdToEur;
  const fees = priceCents * 0.105 + 30 + 20 * config.budget.usdToEur;
  return Math.round(priceCents - cost - fees);
}

/**
 * Adds the AI disclosure Etsy requires to every live and draft listing that lacks it, including
 * the designs placed by hand. Free on Etsy, safe to re-run.
 */
async function addAiDisclosure(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run or Etsy not connected" };
  const listings = [...(await etsy.getListingsByState("active")), ...(await etsy.getListingsByState("draft"))];
  let added = 0;
  for (const l of listings) {
    const current = decodeEntities(l.description);
    if (current.includes(AI_DISCLOSURE_MARKER)) continue;
    const description = withAiDisclosure(current, l.listing_type === "download");
    await etsy.updateListingDescription(String(l.listing_id), description);
    await db.listing.updateMany({ where: { etsyListingId: String(l.listing_id) }, data: { description } });
    added++;
    if (taskId && added % 10 === 0) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
  }
  await log.info(`AI-vermelding toegevoegd aan ${added} listing(s) (Etsy-regel)`, undefined, taskId);
  return { added, checked: listings.length };
}

/** Takes the Printful garments and personalized posters offline (Jarne: they look unprofessional). */
async function retirePrintful(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run of Etsy niet gekoppeld" };
  const rows = await db.listing.findMany({ where: { etsyListingId: { not: null } }, select: { id: true, productType: true, personalized: true, source: true, status: true, supplier: true, etsyListingId: true, title: true } });
  const ids = new Set(retireSelection(rows));
  if (await needsFreezeApproval("retire_printful", _payload, rows.filter((r) => ids.has(r.id) && r.status === "active").length, "Listings offline halen")) {
    return { waiting: "Jarnes akkoord (tot 15 december)" };
  }
  let done = 0;
  const failed: string[] = [];
  for (const r of rows.filter((x) => ids.has(x.id))) {
    try {
      if (r.status === "uploaded") {
        // Still a draft waiting for Jarne's review: it never went live. Deleting needs Etsy's listings_d
        // permission; without it the draft just stays invisible and is never published.
        await etsy.deleteDraftListing(r.etsyListingId!).catch(() => undefined);
        await db.listing.update({ where: { id: r.id }, data: { status: "removed" } });
      } else {
        await etsy.deactivateListing(r.etsyListingId!);
        await db.listing.update({ where: { id: r.id }, data: { status: "ended" } });
      }
      done++;
    } catch (err) {
      failed.push(`${r.title}: ${(err as Error).message.slice(0, 120)}`);
    }
  }
  await log.info(`Offline gehaald: ${done} Printful-kledingstuk(ken) en gepersonaliseerde posters${failed.length ? `; mislukt: ${failed.length}` : ""}`, failed.length ? { failed } : undefined, taskId);
  return { done, failed: failed.length };
}

const mugColour = (productType: string): "white" | "black" => (productType === "mug-black" ? "black" : "white");
const closeUpHash = (png: Buffer) => createHash("sha256").update(png).digest("hex");
const AB_KEY = "abtest.firstPhoto";

/** Puts the close-up first on every live mug (Jarne: the joke must be readable on a phone). Adds, never removes. */
async function mugCloseups(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run of Etsy niet gekoppeld" };
  const tested = new Set(Object.keys((await getSetting<Record<string, unknown>>(AB_KEY)) ?? {}));
  const rows = await db.listing.findMany({ where: { status: "active", supplier: "printful", productType: { in: [...MUGS] }, etsyListingId: { not: null } } });
  let done = 0;
  for (const r of rows) {
    if (!r.designSvg || tested.has(r.etsyListingId!)) continue; // a listing in the A/B test keeps what the test set
    try {
      if (await etsy.uploadListingImage(r.etsyListingId!, await mugCloseUp(r.designSvg, mugColour(r.productType)), 1)) done++;
    } catch (err) {
      await log.warn(`Close-up mislukt voor ${r.title}: ${(err as Error).message}`, undefined, taskId);
    }
    if (taskId) await db.task.update({ where: { id: taskId }, data: { status: "running" } });
  }
  await log.info(`Close-up als eerste foto op ${done} mok(ken) gezet`, undefined, taskId);
  return { done };
}

/**
 * A/B test of the main photo on ONE listing: use "closeup" or "mockup" as its first photo. Only that photo
 * moves; the favourites at the start are kept so the test can be judged later.
 */
async function abFirstPhoto(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  // From chat the agent passes only free text ("4621610858 mockup"): read the id and the choice from it.
  const text = typeof payload.instructions === "string" ? payload.instructions : "";
  const listingId = String(payload.listingId ?? text.match(/\b(\d{8,12}|c[a-z0-9]{20,})\b/)?.[1] ?? "");
  const use = payload.use === "mockup" || (!payload.use && /mockup/i.test(text)) ? "mockup" : "closeup";
  const r = await db.listing.findFirst({ where: { OR: [{ id: listingId }, { etsyListingId: listingId }] } });
  if (!r?.etsyListingId || !MUGS.has(r.productType) || !r.designSvg) throw new Error("Geef een live mok-listing (listingId)");
  const etsyId = r.etsyListingId;
  const png = await mugCloseUp(r.designSvg, mugColour(r.productType));
  await etsy.uploadListingImage(etsyId, png, 1);
  const hashes = await etsy.uploadedImageHashes(etsyId);
  const closeUpId = Number(Object.entries(hashes).find(([, h]) => h === closeUpHash(png))?.[0]);
  const ids = await etsy.getListingImageIds(etsyId);
  const first = use === "closeup" ? closeUpId : ids.find((id) => id !== closeUpId);
  if (!first) throw new Error("Geen foto gevonden om vooraan te zetten");
  await etsy.setImageRank(etsyId, first, 1);
  const tests = (await getSetting<Record<string, unknown>>(AB_KEY)) ?? {};
  tests[etsyId] = { listing: r.title, use, since: new Date().toISOString(), favoritesAtStart: r.favorites };
  await setSetting(AB_KEY, tests);
  await log.info(`A/B-test eerste foto: ${r.title} toont nu de ${use === "closeup" ? "close-up" : "mockup"} vooraan (start: ${r.favorites} favorieten)`, undefined, taskId);
  return { listing: etsyId, use };
}

/**
 * Before 15 December a job that takes live listings down or replaces their photos waits for Jarne:
 * it becomes an approval, and his OK runs it again with approved: true.
 */
async function needsFreezeApproval(type: string, payload: Record<string, unknown>, liveCount: number, what: string): Promise<boolean> {
  if (!isFrozen() || payload.approved === true || liveCount === 0) return false;
  await requestApproval({
    agentId: ID,
    kind: "frozen_job",
    title: `${what} (${liveCount} live listing(s))`,
    details: `Tot ${frozenUntil} blijven live listings zoals ze zijn, behalve als jij dit goedkeurt.`,
    payload: { type, payload: { ...payload, approved: true } },
  });
  return true;
}

const PRINTIFY_PRODUCTS: [string, RegExp][] = [
  ["hoodie", /^(?!.*zip).*(gildan 18500|heavy blend.*hooded sweatshirt)/i],
  ["sweatshirt", /gildan 18000|heavy blend.*crewneck/i],
  ["tshirt", /bella.*3001|canvas 3001/i],
];

/** Checks the Printify key: which shop it sees (the Etsy one) and which European print providers make our garments. */
async function printifyCheck(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!printify.isPrintifyConfigured()) throw new Error("PRINTIFY_API_TOKEN ontbreekt in Railway");
  const shops = await printify.listShops();
  const etsyShop = shops.find((s) => /etsy/i.test(s.sales_channel));
  const blueprints = await printify.listBlueprints();
  const lines: string[] = [`Winkels: ${shops.map((s) => `${s.title} (${s.sales_channel})`).join(", ") || "geen"}`];
  const found: Record<string, unknown> = {};
  for (const [typeId, re] of PRINTIFY_PRODUCTS) {
    const bp = blueprints.find((b) => re.test(`${b.title} ${b.brand} ${b.model}`));
    if (!bp) {
      lines.push(`${typeId}: niet gevonden in de catalogus`);
      continue;
    }
    const providers = await Promise.all(
      (await printify.providersFor(bp.id)).map((p) => printify.providerDetail(p.id).catch(() => p)),
    );
    const eu = providers.filter((p) => euCountry(p.location?.country));
    found[typeId] = { blueprintId: bp.id, title: bp.title, providers: providers.map((p) => ({ id: p.id, title: p.title, country: p.location?.country })) };
    lines.push(`${typeId}: ${bp.title} (#${bp.id}), ${providers.length} drukkers, in Europa: ${eu.map((p) => `${p.title} (${p.location?.country})`).join(", ") || "geen"}`);
  }
  const products = etsyShop ? await printify.listProducts(etsyShop.id) : [];
  // Jarne's own Printify products are the style to follow: keep a copy of each main photo on our server.
  const refs = new Map<string, string>();
  for (const p of products) {
    const src = p.images.find((i) => i.is_default)?.src ?? p.images[0]?.src;
    if (!src) continue;
    const img = await fetch(src).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    if (img) refs.set(p.id, designUrl(await saveDesign(Buffer.from(img), `printify-ref-${p.id}`, "jpg")));
  }
  const own = products.map((p) => ({
    ref: refs.get(p.id) ?? null,
    id: p.id,
    title: p.title,
    blueprintId: p.blueprint_id,
    providerId: p.print_provider_id,
    onEtsy: Boolean(p.external?.id),
    image: p.images.find((i) => i.is_default)?.src ?? p.images[0]?.src ?? null,
    priceCents: Math.min(...p.variants.filter((v) => v.is_enabled).map((v) => v.price)),
  }));
  if (own.length) lines.push(`Jarnes producten in Printify (${own.length}): ${own.map((o) => `${o.title} [bp ${o.blueprintId}, drukker ${o.providerId}${o.onEtsy ? ", op Etsy" : ""}]`).join("; ")}`);
  await setSetting("printify.setup", { shopId: etsyShop?.id ?? null, shops, found, own, checkedAt: new Date().toISOString() });
  await log.info(`Printify gekoppeld${etsyShop ? `, Etsy-winkel #${etsyShop.id}` : " (nog geen Etsy-winkel gezien)"}:\n${lines.join("\n")}`, { own, found }, taskId);
  return { shop: etsyShop?.id ?? null };
}

const EU_COUNTRIES = new Set(["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB", "UK"]);
const euCountry = (c: string | undefined) => Boolean(c && EU_COUNTRIES.has(c.toUpperCase()));

const EU_SHIPPING_BEFORE = "etsy.shipping.before";

/**
 * Ships from Europe where Printful prints every product of a shipping profile in Europe (Latvia/Spain):
 * origin Latvia and honest delivery days per destination, so European buyers no longer see
 * "ships from United States, Dec 7-30". Prices stay the same. The old state is kept for undo.
 */
async function euShipping(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun) return { skipped: "dry run" };
  const byProfile = new Map<number, string[]>();
  for (const c of getCatalog()) {
    if (!c.shippingProfileId) continue;
    byProfile.set(c.shippingProfileId, [...(byProfile.get(c.shippingProfileId) ?? []), c.typeId]);
  }
  const before = (await getSetting<Record<string, unknown>>(EU_SHIPPING_BEFORE)) ?? {};
  const lines: string[] = [];
  for (const [profileId, types] of byProfile) {
    const origin = profileOrigin(types);
    if (!origin) continue;
    const p = await etsy.getShippingProfileFull(profileId);
    before[String(profileId)] ??= { origin: p.origin_country_iso, destinations: p.shipping_profile_destinations.map((d) => ({ id: d.shipping_profile_destination_id, min: d.min_delivery_days, max: d.max_delivery_days })) };
    await setSetting(EU_SHIPPING_BEFORE, before);
    if (p.origin_country_iso !== origin) await etsy.setShippingOrigin(profileId, origin);
    for (const d of p.shipping_profile_destinations) {
      const [min, max] = deliveryDays(d, origin);
      if (d.min_delivery_days !== min || d.max_delivery_days !== max) await etsy.setDestinationDays(profileId, d, min, max);
    }
    lines.push(`${p.title} (${types.join(", ")}): verzendt vanuit ${origin === "LV" ? "Europa (Letland)" : "de VS"}`);
  }
  await log.info(`Verzendprofielen bijgewerkt:\n${lines.join("\n")}`, undefined, taskId);
  return { profiles: lines.length };
}

async function etsySetup(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "etsy not connected" };
  const s = await findEtsySetup();
  await log.info(
    `Etsy ingesteld: winkel "${s.shopName}" (${s.currency}), prijs ${(s.priceCents / 100).toFixed(2)}, verzendprofiel "${s.shippingProfileTitle}", verwerking ${s.readinessLabel}` +
      (etsy.es.productionPartnerId
        ? `, productiepartner #${etsy.es.productionPartnerId}`
        : ` · let op: geen productiepartner gevonden (Etsy gaf: ${s.partnersSeen?.join(", ") || "geen enkele"})`) +
      (s.returnPolicyId ? "" : " · geen apart retourbeleid gevonden: listings gebruiken het beleid van je winkel"),
    s,
    taskId,
  );
  await enqueueOnce(ID, "catalog_setup");
  return s;
}

async function printfulSetup(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!printful.hasPrintfulToken()) return { skipped: "no Printful token" };
  const s = await findPrintfulSetup();
  await log.info(
    `Printful ingesteld: winkel "${s.storeName}", mok product ${s.productId} variant ${s.variantId}, printmaat ${s.printWidth}×${s.printHeight}`,
    s,
    taskId,
  );
  await enqueueOnce(ID, "catalog_setup");
  return s;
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

registerApprovalExecutor("etsy_publish", async (p) => {
  await enqueue(ID, "publish_listings", p);
  return "Publishing queued";
});
registerApprovalExecutor("printful_order_confirm", confirmPrintfulOrder);
registerApprovalExecutor("printify_publish", publishPrintify);
registerApprovalExecutor("frozen_job", async (p) => {
  await enqueue(ID, String(p.type), (p.payload as Record<string, unknown>) ?? { approved: true });
  return "In de wachtrij gezet.";
});
registerApprovalExecutor("personal_text", async (p) => {
  await enqueue(ID, "fulfil_receipt", { receiptId: p.receiptId, approvedTexts: p.approvedTexts });
  return "Bestelling wordt nu bij Printful geplaatst";
});

export const etsyPodAgent: AgentDefinition = {
  id: ID,
  name: "Etsy-agent",
  phase: 1,
  businessId: "etsy-pod",
  chatTasks: ["create_listings", "upload_listings", "sync_sales", "sync_listings", "printful_setup", "etsy_setup", "add_photos", "fix_return_policy", "catalog_setup", "maintenance", "add_ai_disclosure", "add_videos", "pricing_report", "reprice_listings", "sync_shipments", "refresh_listings", "retitle_listings", "mug_closeups", "ab_first_photo", "undo_title_test"],
  description: "Zoekt cadeau-niches, ontwerpt mokken, zet ze op Etsy en maakt van Etsy-verkopen Printful-bestellingen.",
  dependsOn: ["database", "claude", "etsy", "printful"],
  taskInfo: {
    create_listings: "Niches kiezen en per ontwerp listings maken voor meerdere producten (mok, T-shirt, hoodie, totebag, poster), met printbestanden per maat en kleur. Met personalized: true krijgt het ontwerp een naam die de koper zelf kiest",
    upload_listings: "Concepten en mockups naar Etsy uploaden, daarna akkoord vragen om te publiceren",
    publish_listings: "Goedgekeurde concepten live zetten op Etsy (kost $0,20 listingkosten per stuk)",
    sync_sales: "Nieuwe betaalde Etsy-bestellingen ophalen als verkopen",
    sync_listings: "Alle actieve listings van je Etsy-winkel ophalen, ook die je met de hand plaatste",
    printful_setup: "Bij Printful de API-winkel, de 11 oz mok en de exacte printmaat opzoeken en opslaan",
    retire_printful: "Alle Printful-kleding (hoodies, sweaters, T-shirts) en gepersonaliseerde posters offline halen (inactive op Etsy, niets gewist)",
    printify_setup: "Printify-aanbod klaarzetten: kleuren, maten, printzone en verzending per kledingstuk bij de Europese drukker",
    narrow_title_test: "De korte-titeltest die op alle lange titels liep terugbrengen tot 8 listings (de rest krijgt zijn oude titel terug)",
    undo_title_test: "De korte-titeltest terugdraaien: oude titels en tags terug op de 8 testlistings",
    mug_closeups: "Op alle live mokken een close-up als eerste foto zetten (de grap leesbaar op een telefoon); voegt alleen toe",
    ab_first_photo: "A/B-test op één mok: close-up of mockup als eerste foto (payload: listingId, use: closeup|mockup)",
    printify_photos: "Printify-listings op Etsy aanvullen tot 10 foto's (andere mockups van Printify en het ontwerp zelf)",
    printify_own: "Jarnes eigen Printify-producten prijzen (minstens €5 winst met 20% korting) en ter goedkeuring voorleggen",
    printify_check: "Printify-sleutel controleren: welke winkel, en welke Europese drukkers onze hoodies, sweaters en T-shirts maken",
    eu_shipping: "Verzendprofielen naar Europa (Letland) zetten waar Printful alles in Europa drukt, met eerlijke levertijden per land (prijzen blijven gelijk)",
    etsy_setup: "Bij Etsy de munt, het verzendprofiel, het retourbeleid, de categorie Mokken en de productiepartner opzoeken",
    add_photos: "Listings op Etsy met te weinig mokfoto's aanvullen met Printful-foto's",
    retitle_listings: "Korte-titeltest: titels van 8 listings inkorten (of de opgegeven listingIds); oude titel en tags worden bewaard, terugdraaien met undo_title_test",
    refresh_listings: "Printbestanden opnieuw tekenen met de huidige opmaak en de foto's en video op Etsy vervangen (listingIds of productTypes)",
    sync_shipments: "Verzonden Printful-bestellingen met hun track & trace op Etsy als verzonden markeren",
    reprice_listings: "De prijzen uit de catalogus op alle listings van de bot zetten (live en concept); gepersonaliseerde houden hun meerprijs",
    pricing_report: "Echte winst per product en markt doorrekenen (Printful-kosten met verzending en btw, Etsy-verzendprijzen en -kosten), ook bij 20% en 30% korting",
    add_videos: "Elke listing zonder video een korte video geven, gemaakt van de eigen productfoto's (Etsy toont die in de zoekresultaten)",
    add_ai_disclosure: "De AI-vermelding die Etsy verplicht toevoegen aan elke listing die ze nog mist",
    maintenance: "Dagelijks onderhoud: ontbrekende productfoto's en video's aanvullen, retourbeleid op elke listing, vastgelopen concepten alsnog uploaden",
    catalog_setup: "Het productaanbod opzoeken: per product (mokken, T-shirts, hoodies, totebags, posters) de Printful-varianten en de Etsy-categorie en het verzendprofiel",
    fix_return_policy: "Het retourbeleid van de winkel op alle listings zetten die er nog geen hebben (live en concept)",
    fulfil_receipt: "De Printful-bestelling maken voor een Etsy-verkoop (automatisch bevestigd onder de uitgavelimiet)",
    ...strategyTaskInfo,
  },
  handlers: {
    create_listings: createListings,
    upload_listings: uploadListings,
    publish_listings: publishListings,
    sync_sales: syncSales,
    sync_listings: syncListings,
    printful_setup: printfulSetup,
    etsy_setup: etsySetup,
    eu_shipping: euShipping,
    printify_check: printifyCheck,
    printify_setup: printifySetup,
    printify_own: printifyOwn,
    printify_photos: printifyPhotos,
    mug_closeups: mugCloseups,
    undo_title_test: undoTitleTest,
    narrow_title_test: narrowTitleTest,
    ab_first_photo: abFirstPhoto,
    retire_printful: retirePrintful,
    fulfil_receipt: fulfilReceipt,
    add_photos: addPhotos,
    fix_return_policy: fixReturnPolicy,
    catalog_setup: catalogSetup,
    maintenance,
    add_ai_disclosure: addAiDisclosure,
    add_videos: addVideos,
    pricing_report: pricingReport,
    reprice_listings: repriceListings,
    sync_shipments: syncShipments,
    refresh_listings: refreshListings,
    retitle_listings: retitleListings,
    // Jarne's strategy of 29 Nov (agents/etsyStrategy.ts): every live change waits for his Approve.
    ...strategyHandlers,
  },
};
