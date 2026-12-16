// Jarne's Etsy strategy of 29 Nov: collections, lifestyle photo first, launch prices with a real sale, the weekly
// social plan and the best illustrated designs.
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  LAUNCH_MIN_PROFIT_CENTS,
  bestIllustrated,
  collectionOf,
  findSamePhoto,
  illustrationScore,
  isLifestyle,
  launchPrice,
  launchVariantPrices,
  leadPhotos,
  nearest99,
  weeklyPostKind,
} from "../src/lib/etsyStrategy.js";
import { saleProfit } from "../src/lib/pricing.js";

describe("collectionOf: the three collections", () => {
  it("puts mountains, ocean and dogs/cats in their collection and leaves job gifts out", () => {
    expect(collectionOf({ niche: "mountain lovers", title: "Retro Mountain Sunset T-Shirt" })).toBe("bergen");
    expect(collectionOf({ niche: "", title: "Vintage Wave Hoodie, Chase the Tide Lighthouse Badge" })).toBe("oceaan");
    expect(collectionOf({ niche: "dog lovers", title: "Merry Woofmas Sweatshirt" })).toBe("honden-katten");
    expect(collectionOf({ niche: "", title: "Cat Lover Christmas Gift Tote Bag" })).toBe("honden-katten");
    expect(collectionOf({ niche: "electricians", title: "Electrician Gift T-Shirt for Men, Amped Up Always" })).toBeNull();
    expect(collectionOf({ niche: "translators", title: "Translator Christmas Gift, Interpreter Sweatshirt" })).toBeNull();
    // A job gift with a collection word in its tags or in passing is not part of a collection.
    expect(collectionOf({ niche: "mail carriers", title: "Mail Carrier Christmas Gift, Funny Coffee Mug", tags: ["dog proof mailman"] })).toBeNull();
    expect(collectionOf({ niche: "cyclists", title: "Cycling Mug, Gift for Road Biker or Mountain Biker" })).toBeNull();
    expect(collectionOf({ niche: "hikers", title: "Hiking Mug, Will Hike for Coffee" })).toBe("bergen");
  });
});

describe("lifestyle photo first", () => {
  const img = (label: string, variants: number[], def = false) => ({ src: `https://images-api.printify.com/mockup/p/1/2/x.jpg?camera_label=${label}`, variant_ids: variants, position: "front", is_default: def });
  it("recognises Printify's person and context cameras, not the back, folded or flat views", () => {
    expect(isLifestyle(img("person-1", []).src)).toBe(true);
    expect(isLifestyle(img("context-2", []).src)).toBe(true);
    expect(isLifestyle(img("person-1-back", []).src)).toBe(false);
    expect(isLifestyle(img("folded", []).src)).toBe(false);
    expect(isLifestyle(img("front", []).src)).toBe(false);
  });
  it("picks the lifestyle mockup in the default colour first and the flat front second", () => {
    const images = [img("front", [1, 2], true), img("back", [1, 2]), img("person-1", [9]), img("person-1", [1, 2]), img("folded", [1])];
    const lead = leadPhotos(images);
    expect(lead.flat).toBe(images[0].src);
    expect(lead.lifestyle).toBe(images[3].src);
  });
  it("has no lifestyle photo when Printify made none", () => {
    expect(leadPhotos([img("front", [1], true), img("back", [1])]).lifestyle).toBeNull();
  });
  it("recognises the same photo after re-encoding and tells different photos apart", async () => {
    const a = await sharp({ create: { width: 200, height: 200, channels: 3, background: "#203040" } }).composite([{ input: Buffer.from('<svg width="200" height="200"><circle cx="100" cy="90" r="60" fill="#e0a83e"/></svg>') }]).jpeg({ quality: 95 }).toBuffer();
    const again = await sharp(a).jpeg({ quality: 40 }).toBuffer();
    const other = await sharp({ create: { width: 200, height: 200, channels: 3, background: "#f6f3ea" } }).jpeg().toBuffer();
    const thumb = async (b: Buffer) => new Uint8Array(await sharp(b).resize(24, 24, { fit: "fill" }).greyscale().raw().toBuffer());
    expect(findSamePhoto(await thumb(a), [await thumb(other), await thumb(again)])).toBe(1);
    expect(findSamePhoto(await thumb(a), [await thumb(other)])).toBe(-1);
  });
});

describe("launch prices: no permanent discount, a real two-week sale, at least €3 profit", () => {
  it("rounds to a price ending in ,99", () => {
    expect(nearest99(3312)).toBe(3299);
    expect(nearest99(2024)).toBe(1999);
  });
  it("sells a hoodie at about $36 when the cost allows, with at least €3 profit also in the sale", () => {
    const p = launchPrice({ typeId: "hoodie", costCents: 2050, shippingCents: 549, usdToEur: 0.92 });
    expect(p.priceCents).toBe(3299);
    expect(p.saleProfitCents).toBeGreaterThanOrEqual(LAUNCH_MIN_PROFIT_CENTS);
    expect(p.salePriceCents).toBe(Math.round(p.priceCents * (1 - p.salePct)));
  });
  it("raises the price only as far as the minimum profit in the sale needs", () => {
    const p = launchPrice({ typeId: "tshirt", costCents: 1500, shippingCents: 389, usdToEur: 0.92, salePct: 0.15 });
    expect(p.priceCents).toBeGreaterThan(p.targetCents);
    const base = { shippingChargedCents: 389, printfulTotalCents: 1889 };
    expect(saleProfit({ ...base, priceCents: p.priceCents, discountPct: 0.15 }).profitCents).toBeGreaterThanOrEqual(300);
    expect(saleProfit({ ...base, priceCents: p.priceCents - 100, discountPct: 0.15 }).profitCents).toBeLessThan(300);
  });
  it("gives a costlier size (3XL) a higher price so it keeps the profit", () => {
    const prices = launchVariantPrices([{ id: 1, cost: 2050 }, { id: 2, cost: 2850 }], { priceCents: 3299, salePct: 0.15 }, 549);
    expect(prices[0]).toEqual({ id: 1, price: 3299, is_enabled: true });
    expect(prices[1].price).toBeGreaterThan(3299);
  });
});

describe("weekly social plan: 5 posts, product, detail and 'which one' in turn", () => {
  it("posts Monday, Tuesday, Thursday, Friday and Saturday, and rests on Wednesday and Sunday", () => {
    const week = Array.from({ length: 7 }, (_, i) => weeklyPostKind(new Date(Date.UTC(2026, 10, 30 + i, 19))));
    expect(week.filter(Boolean)).toHaveLength(5);
    expect(week[2]).toBeNull(); // Wednesday 2 Dec
    expect(week[6]).toBeNull(); // Sunday 6 Dec
  });
  it("takes turns across weeks, so each kind comes back every third post", () => {
    const kinds = Array.from({ length: 21 }, (_, i) => weeklyPostKind(new Date(Date.UTC(2026, 10, 30 + i, 19)))).filter(Boolean);
    for (let i = 0; i + 3 < kinds.length; i++) expect(kinds[i + 3]).toBe(kinds[i]);
    expect(new Set(kinds.slice(0, 3))).toEqual(new Set(["product", "detail", "choice"]));
  });
});

describe("the best illustrated designs", () => {
  const drawn = `<svg viewBox="0 0 10 10"><path d="M0 0"/><path d="M1 1"/><circle r="1"/><ellipse/><polygon/><text>STAY WILD</text></svg>`;
  const typeOnly = `<svg viewBox="0 0 10 10"><text>Amped Up Always</text><text>Electrician</text></svg>`;
  const row = (id: string, svg: string, favorites: number, title: string) => ({ id, designSvg: svg, favorites, niche: "", title, tags: [], createdAt: new Date(2026, 10, 1) });
  it("counts drawing, not letters", () => {
    expect(illustrationScore(drawn)).toBe(5);
    expect(illustrationScore(typeOnly)).toBe(0);
  });
  it("keeps drawn designs only, one per design, collections first, then favourites", () => {
    const best = bestIllustrated([
      row("a", typeOnly, 9, "Electrician Shirt"),
      row("b", drawn, 0, "Translator Shirt"),
      row("c", drawn.replace("M1 1", "M2 2"), 0, "Retro Mountain Sunset Hoodie"),
      row("d", drawn.replace("M1 1", "M3 3"), 2, "Cute Cocoa Hoodie"),
      row("e", drawn.replace("M1 1", "M2 2"), 0, "Retro Mountain Sunset Tee"),
    ]);
    expect(best.map((r) => r.id)).toEqual(["c", "d", "b"]);
  });
});

describe("lifestyle ranking", () => {
  const img = (label: string) => ({ src: `https://images-api.printify.com/mockup/p/1/2/x.jpg?camera_label=${label}`, variant_ids: [1], position: "front" });
  it("prefers a person over a scene over a shirt on a hanger", () => {
    expect(leadPhotos([{ ...img("front"), is_default: true }, img("hanging-2"), img("context-1"), img("person-3")]).lifestyle).toMatch(/person-3$/);
    expect(leadPhotos([{ ...img("front"), is_default: true }, img("hanging-2"), img("context-1")]).lifestyle).toMatch(/context-1$/);
    expect(leadPhotos([{ ...img("front"), is_default: true }, img("hanging-2")]).lifestyle).toMatch(/hanging-2$/);
  });
});

// Jarne, 1 Dec: the 12 redone designs were the same prints as listings already on Etsy. A redo replaces the live
// listing (same Etsy listing, new print) instead of standing next to it.
import { mergePrintAreas, redoMode } from "../src/lib/etsyStrategy.js";

describe("redoMode: a redo never stands next to the live listing", () => {
  it("updates the live Printify listing in place when the garment and printer are the same", () => {
    expect(redoMode({ live: true, printify: true }, true)).toBe("update");
  });
  it("replaces a live listing it cannot update (other printer or garment): new one on, old one off", () => {
    expect(redoMode({ live: true, printify: true }, false)).toBe("replace");
    expect(redoMode({ live: true, printify: false }, true)).toBe("replace");
  });
  it("publishes as new only when the old version is not on Etsy", () => {
    expect(redoMode({ live: false, printify: true }, true)).toBe("new");
  });
});

describe("mergePrintAreas: the new print on the old product's variants", () => {
  const img = (id: string) => ({ id, x: 0.5, y: 0.45, scale: 1.2, angle: 0 });
  const fresh = [
    { variant_ids: [1, 2, 3], placeholders: [{ position: "front", images: [img("dark-new")] }] },
    { variant_ids: [4, 5], placeholders: [{ position: "front", images: [img("light-new")] }] },
  ];
  it("gives each old print area the new images of the area its variants are in", () => {
    const old = [
      { variant_ids: [4], placeholders: [{ position: "front", images: [img("light-old")] }] },
      { variant_ids: [1, 2], placeholders: [{ position: "front", images: [img("dark-old")] }] },
    ];
    expect(mergePrintAreas(old, fresh)).toEqual([
      { variant_ids: [4], placeholders: [{ position: "front", images: [img("light-new")] }] },
      { variant_ids: [1, 2], placeholders: [{ position: "front", images: [img("dark-new")] }] },
    ]);
  });
  it("returns null when an old variant has no new print (then the listing is replaced instead)", () => {
    expect(mergePrintAreas([{ variant_ids: [9], placeholders: [] }], fresh)).toBeNull();
    expect(mergePrintAreas([], fresh)).toBeNull();
  });
});

import { liveTwin } from "../src/lib/etsyStrategy.js";

describe("liveTwin: the version of a design that is on Etsy now", () => {
  const row = (id: string, o: Partial<{ title: string; designSvg: string; status: string; etsyListingId: string | null; supplier: string }>) => ({
    id, title: "Merry Woofmas Christmas Sweatshirt, Cute Puppy", designSvg: "<svg>a</svg>", status: "active", etsyListingId: "1", supplier: "printify", ...o,
  });
  const pick = row("old", { status: "ended", etsyListingId: null, supplier: "printful" });
  it("is the design itself when that one is live", () => {
    const self = row("self", {});
    expect(liveTwin(self, [self])?.id).toBe("self");
  });
  it("finds the live listing with the same print or the same title", () => {
    expect(liveTwin(pick, [pick, row("svg", { title: "Other title" })])?.id).toBe("svg");
    expect(liveTwin(pick, [pick, row("title", { designSvg: "<svg>b</svg>" })])?.id).toBe("title");
  });
  it("prefers a Printify listing, and ignores listings that are not live", () => {
    expect(liveTwin(pick, [row("pf", { supplier: "printful", etsyListingId: "2" }), row("py", { etsyListingId: "3" })])?.id).toBe("py");
    expect(liveTwin(pick, [row("draft", { status: "uploaded", etsyListingId: null })])).toBeNull();
  });
});

import { rootRedo } from "../src/lib/etsyStrategy.js";

describe("rootRedo: a copy of a copy belongs to the original design", () => {
  it("maps each original to its latest copy", () => {
    expect(rootRedo({ a: "a1", a1: "a2", a2: "a3", b: "b1" })).toEqual({ a: "a3", b: "b1" });
  });
  it("keeps a clean map as it is and survives a loop", () => {
    expect(rootRedo({ a: "a1" })).toEqual({ a: "a1" });
    expect(rootRedo({ a: "b", b: "a", c: "c1" })).toEqual({ c: "c1" });
  });
});
