// The Etsy strategy Jarne agreed on 29 Nov: three illustrated collections (mountains, ocean, dogs and cats),
// a lifestyle photo first, honest launch prices with a real two-week sale, one long search phrase per listing,
// and a weekly social plan. Pure helpers here; the tasks that use them are in agents/etsyStrategy.ts.
import { priceFor, saleProfit } from "./pricing.js";

// ---------- collections ----------

export interface Collection {
  id: "bergen" | "oceaan" | "honden-katten";
  label: string;
  re: RegExp;
}

export const COLLECTIONS: Collection[] = [
  { id: "bergen", label: "Bergen", re: /\b(mountains?|hik(e|er|ers|ing)|pines?|peaks?|camp(er|ing)?|outdoors?y?|forest|wander|trail|alpine|summit|adventure)\b/i },
  { id: "oceaan", label: "Oceaan", re: /\b(ocean|beach|surf(er|ing)?|waves?|sea|coastal|tide|lighthouse|salt air|sail(or|ing)?|island|shore|mermaid)\b/i },
  { id: "honden-katten", label: "Honden en katten", re: /\b(dogs?|puppy|puppies|pup|woof\w*|cats?|kitten|kitty|meow\w*|purr\w*|paws?|pet|corgi|dachshund|golden retriever)\b/i },
];

/** Job gifts that only mention a collection word in passing ("mountain biker", "mail carrier vs. the dog"). */
const NOT_A_COLLECTION = /\b(mountain bik\w*|cycl\w*|mail ?(carrier|man)|postal|nurse|teacher|translator|interpreter|electrician|dispatcher|coworker gift)\b/i;

/**
 * Which of the three collections a listing belongs to, from its niche and title only (tags are too broad: a
 * mail-carrier mug can carry a dog tag), or null.
 */
export function collectionOf(l: { niche?: string | null; title: string; tags?: string[] }): Collection["id"] | null {
  if (NOT_A_COLLECTION.test(`${l.niche ?? ""} ${l.title}`)) return null;
  for (const text of [l.niche ?? "", l.title]) {
    const hit = COLLECTIONS.find((c) => c.re.test(text));
    if (hit) return hit.id;
  }
  return null;
}

export const collectionLabel = (id: string) => COLLECTIONS.find((c) => c.id === id)?.label ?? id;

// ---------- Printify mockups: lifestyle first ----------

export interface MockupImage {
  src: string;
  variant_ids?: number[];
  position?: string;
  is_default?: boolean;
}

/** Printify names each mockup camera in its URL (?camera_label=person-1, context-2, front, folded…). */
export function cameraLabel(src: string): string {
  try {
    return new URL(src).searchParams.get("camera_label")?.toLowerCase() ?? "";
  } catch {
    return "";
  }
}

/** A photo of the product worn or in a scene: a person, a model, a room or a lifestyle shot, not a back view. */
export function isLifestyle(src: string): boolean {
  const label = cameraLabel(src) || src.toLowerCase();
  if (/back|folded|flat|close-?up|detail|size|collar|sleeve/.test(label)) return false;
  return /person|lifestyle|context|model|duo|couple|hanging|worn|scene|man|woman|female|male/.test(label);
}

/**
 * The two photos that should lead an Etsy listing: Printify's lifestyle mockup first (when it has one) and the
 * flat front mockup second. Both in the colour of the default mockup, so photo 1 and 2 show the same product.
 */
export function leadPhotos(images: MockupImage[]): { lifestyle: string | null; flat: string | null } {
  if (!images.length) return { lifestyle: null, flat: null };
  const def = images.find((i) => i.is_default) ?? images[0];
  const sameColour = (i: MockupImage) => !def.variant_ids?.length || (i.variant_ids ?? []).some((id) => def.variant_ids!.includes(id));
  const flat = isLifestyle(def.src) ? images.find((i) => !isLifestyle(i.src) && /front|^$/.test(cameraLabel(i.src)) && sameColour(i))?.src ?? null : def.src;
  // A person wearing it beats a room or scene, which beats a shirt on a hanger; the default colour first.
  const rank = (i: MockupImage) => (/person|model|duo|couple|worn|man|woman|male|female/.test(cameraLabel(i.src) || i.src) ? 0 : /hanging/.test(cameraLabel(i.src)) ? 2 : 1) * 2 + (sameColour(i) ? 0 : 1);
  const lifestyle = images.filter((i) => isLifestyle(i.src)).sort((a, b) => rank(a) - rank(b))[0]?.src ?? null;
  return { lifestyle, flat };
}

/**
 * How far apart two small grey thumbnails are (0 = the same picture, 255 = opposite). Etsy re-encodes the photos
 * it receives, so the same mockup on Etsy is a few points away; two different mockups are far apart.
 */
export function thumbDistance(a: Uint8Array, b: Uint8Array): number {
  if (a.length !== b.length || !a.length) return 255;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

/** Below this the two thumbnails are the same photo. */
export const SAME_PHOTO = 14;

/** Index of the photo in `candidates` that is the same as `target`, or -1. */
export function findSamePhoto(target: Uint8Array, candidates: Uint8Array[]): number {
  let best = -1;
  let bestD = SAME_PHOTO;
  candidates.forEach((c, i) => {
    const d = thumbDistance(target, c);
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

// ---------- launch prices ----------

/** What a buyer pays (Jarne, 29 Nov): a shop without reviews starts low. In US dollars, the shop sells in euros. */
export const LAUNCH_TARGET_USD: Record<string, number> = { tshirt: 22, sweatshirt: 32, hoodie: 36 };
/** Every item keeps at least this much profit, also on the last day of the sale. */
export const LAUNCH_MIN_PROFIT_CENTS = 300;
/** The real sale: two weeks, the deepest of these that still leaves the minimum profit at the launch price. */
export const SALE_STEPS = [0.15, 0.1];
export const SALE_DAYS = 14;

/** The nearest price ending in ,99 to a euro amount. */
export const nearest99 = (cents: number) => Math.max(99, Math.round(cents / 100) * 100 - 1);

export interface LaunchPrice {
  typeId: string;
  targetCents: number;
  /** The normal price, without a discount. */
  priceCents: number;
  profitCents: number;
  salePct: number;
  salePriceCents: number;
  saleProfitCents: number;
}

/**
 * The launch price of one product: the target (in euros, ending in ,99), raised only when the two-week sale would
 * otherwise leave less than the minimum profit. Costs include Printify's shipping, which the buyer pays.
 */
export function launchPrice(i: { typeId: string; costCents: number; shippingCents: number; usdToEur: number; targetUsd?: number; salePct?: number }): LaunchPrice {
  const targetCents = nearest99((i.targetUsd ?? LAUNCH_TARGET_USD[i.typeId] ?? 30) * 100 * i.usdToEur);
  const base = { shippingChargedCents: i.shippingCents, printfulTotalCents: i.costCents + i.shippingCents };
  const fits = (pct: number) => saleProfit({ ...base, priceCents: targetCents, discountPct: pct }).profitCents >= LAUNCH_MIN_PROFIT_CENTS;
  const salePct = i.salePct ?? SALE_STEPS.find(fits) ?? SALE_STEPS[SALE_STEPS.length - 1];
  const priceCents = Math.max(targetCents, priceFor(LAUNCH_MIN_PROFIT_CENTS, base, salePct));
  return {
    typeId: i.typeId,
    targetCents,
    priceCents,
    profitCents: saleProfit({ ...base, priceCents }).profitCents,
    salePct,
    salePriceCents: Math.round(priceCents * (1 - salePct)),
    saleProfitCents: saleProfit({ ...base, priceCents, discountPct: salePct }).profitCents,
  };
}

/**
 * Per size: the launch price, but a bigger size that costs more gets what it needs to keep the minimum profit
 * in the sale. Shape Printify takes in a product update.
 */
export function launchVariantPrices(variants: { id: number; cost?: number }[], plan: { priceCents: number; salePct: number }, shippingCents: number) {
  return variants.map((v) => ({
    id: v.id,
    price: Math.max(plan.priceCents, priceFor(LAUNCH_MIN_PROFIT_CENTS, { shippingChargedCents: shippingCents, printfulTotalCents: (v.cost ?? 0) + shippingCents }, plan.salePct)),
    is_enabled: true,
  }));
}

// ---------- social plan ----------

export type PostKind = "product" | "detail" | "choice";
const POST_KINDS: PostKind[] = ["product", "detail", "choice"];
/** Five posts a week: Monday, Tuesday, Thursday, Friday and Saturday (getUTCDay numbers). */
const POST_DAYS = [1, 2, 4, 5, 6];

/** Today's post in the weekly plan, or null on a rest day. The three kinds take turns, also across weeks. */
export function weeklyPostKind(now = new Date()): PostKind | null {
  const slot = POST_DAYS.indexOf(now.getUTCDay());
  if (slot < 0) return null;
  // Weeks since a fixed Monday (5 Jan 1970 was a Monday).
  const week = Math.floor((now.getTime() / 86_400_000 - 4) / 7);
  return POST_KINDS[(week * POST_DAYS.length + slot) % POST_KINDS.length];
}

// ---------- the best illustrated designs ----------

/** How much drawing a design has (shapes, not letters): typography-only designs score 0. */
export function illustrationScore(svg: string): number {
  if (!svg) return 0;
  const noText = svg.replace(/<text[\s\S]*?<\/text>/gi, "");
  const shapes = noText.match(/<(path|circle|ellipse|polygon|polyline|line)\b/gi)?.length ?? 0;
  return shapes;
}

/** The `max` best illustrated designs: drawn ones only, one per design, collections and favourites first. */
export function bestIllustrated<T extends { id: string; designSvg: string; favorites: number; niche: string; title: string; tags: string[]; createdAt: Date }>(rows: T[], max = 12, minShapes = 4): T[] {
  const seen = new Set<string>();
  return rows
    .filter((r) => illustrationScore(r.designSvg) >= minShapes)
    .sort(
      (a, b) =>
        // The shop's direction since 29 Nov: the three collections first, then what buyers favoured.
        Number(collectionOf(b) !== null) - Number(collectionOf(a) !== null) ||
        b.favorites - a.favorites ||
        illustrationScore(b.designSvg) - illustrationScore(a.designSvg) ||
        b.createdAt.getTime() - a.createdAt.getTime(),
    )
    .filter((r) => {
      const key = r.designSvg.replace(/\s+/g, "");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, max);
}

// ---------- redoing a design that is already on Etsy (Jarne, 1 Dec) ----------

/** update: the live Printify listing gets the new print (same Etsy listing, keeps favourites and history);
 *  replace: the new one goes on and the old listing goes off; new: the old version is not on Etsy. Never both live. */
export type RedoMode = "update" | "replace" | "new";
export function redoMode(old: { live: boolean; printify: boolean }, sameProduct: boolean): RedoMode {
  if (!old.live) return "new";
  return old.printify && sameProduct ? "update" : "replace";
}

export interface PrintArea {
  variant_ids: number[];
  placeholders: { position: string; images: { id: string; x: number; y: number; scale: number; angle: number }[] }[];
}

/** The old product's print areas with the new product's print (matched by variant), or null if a variant has none. */
export function mergePrintAreas(old: PrintArea[], fresh: PrintArea[]): PrintArea[] | null {
  if (!old.length) return null;
  const out: PrintArea[] = [];
  for (const area of old) {
    const match = fresh.find((f) => area.variant_ids.some((v) => f.variant_ids.includes(v)));
    if (!match) return null;
    out.push({ variant_ids: area.variant_ids, placeholders: match.placeholders });
  }
  return out;
}

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The version of a design that is live on Etsy now: the row itself, else a live row with the same print or title (Printify first). */
export function liveTwin<T extends { id: string; title: string; designSvg: string; status: string; etsyListingId: string | null; supplier: string }>(row: T, rows: T[]): T | null {
  const live = (r: T) => r.status === "active" && Boolean(r.etsyListingId);
  if (live(row)) return row;
  const twins = rows.filter((r) => r.id !== row.id && live(r) && ((row.designSvg && r.designSvg === row.designSvg) || sameTitle(r.title, row.title)));
  return twins.find((r) => r.supplier === "printify") ?? twins[0] ?? null;
}

/** The redo map (design → its copy) with chains of copies of copies folded back: original design → latest copy. */
export function rootRedo(done: Record<string, string>): Record<string, string> {
  const copies = new Set(Object.values(done));
  const out: Record<string, string> = {};
  for (const root of Object.keys(done)) {
    if (copies.has(root)) continue;
    let last = done[root];
    const seen = new Set([root]);
    while (done[last] && !seen.has(last)) {
      seen.add(last);
      last = done[last];
    }
    out[root] = last;
  }
  return out;
}
