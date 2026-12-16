// Archived 16 Dec with the Etsy shop's listing code (archive/README.md): the tests of test/catalog.test.ts that cover
// archived functions of agents/etsyPod.ts. Paths are as they were in test/, so the file works once moved back.
import { describe, expect, it } from "vitest";
import { estimatedProfitCents, mockupGroups, type ListingVariant } from "../src/agents/etsyPod.js";
import { skuFor } from "../src/lib/catalog.js";

describe("Product catalog", () => {
  it("makes money on every product after Printful and Etsy fees", () => {
    // Printful's base costs in USD (catalogue, Nov 2026).
    expect(estimatedProfitCents(2199, 6.07)).toBeGreaterThan(1000);
    expect(estimatedProfitCents(2699, 11.92)).toBeGreaterThan(900);
    expect(estimatedProfitCents(4699, 22.63)).toBeGreaterThan(1500);
    expect(estimatedProfitCents(2499, 14.75)).toBeGreaterThan(600);
  });
});

describe("Orders and mockups", () => {
  const lv = (variantId: number, color: string | null, file: string): ListingVariant => ({
    variantId,
    sku: skuFor(variantId),
    size: "M",
    color,
    ink: "dark",
    priceCents: 2699,
    costUsd: 11.92,
    placement: "front",
    width: 1800,
    height: 2400,
    file,
  });

  it("makes one mockup per colour, grouped by print file", () => {
    const groups = mockupGroups([lv(1, "White", "dark.png"), lv(2, "Black", "light.png"), lv(3, "Navy", "light.png"), lv(4, "Grey", "dark.png")], 3);
    expect(groups).toEqual([
      expect.objectContaining({ file: "dark.png", variantIds: [1] }),
      expect.objectContaining({ file: "light.png", variantIds: [2, 3] }),
    ]);
  });

  it("starts the photos (and the main photo) on a different colour per listing, not always the first", () => {
    const vs = [lv(1, "Black", "light.png"), lv(2, "Sport Grey", "dark.png"), lv(3, "Navy", "light.png"), lv(4, "Sand", "dark.png")];
    const first = new Set([0, 1, 2, 3].map((seed) => mockupGroups(vs, 3, seed)[0].variantIds[0]));
    expect(first.size).toBeGreaterThan(1);
    expect(mockupGroups(vs, 3, 1)[0].variantIds[0]).toBe(2);
  });
});

describe("Etsy rules and clean text", () => {
  it("adds the AI disclosure Etsy requires once, with the right wording for downloads", async () => {
    const { withAiDisclosure, AI_DISCLOSURE_MARKER } = await import("../src/agents/etsyPod.js");
    const once = withAiDisclosure("A funny mug.");
    expect(once).toContain(AI_DISCLOSURE_MARKER);
    expect(once).toContain("production partner");
    expect(withAiDisclosure(once)).toBe(once);
    expect(withAiDisclosure("A print.", true)).toContain("digital download");
  });
});

describe("One text per product", () => {
  it("draws a text once even when two products share it, ignoring case and punctuation", async () => {
    const { sloganKey } = await import("../src/agents/etsyPod.js");
    expect(sloganKey("Fifty Thousand Coworkers!")).toBe(sloganKey("fifty thousand coworkers"));
    expect(sloganKey("Coffee first")).not.toBe(sloganKey("Hoodie season"));
  });
});

describe("short titles", () => {
  it("accepts a short title and refuses one that drops what the item is", async () => {
    const { acceptableTitle } = await import("../src/agents/etsyPod.js");
    const old = "Personalized Christmas Gift for Woodturner Hoodie, Handmade Gifts Turned by Name, Custom Woodturning Sweatshirt for Dad";
    expect(acceptableTitle(old, "Personalized Woodturner Hoodie with Name – Handmade Gifts")).toBe(true);
    expect(acceptableTitle(old, "Woodturner Hoodie – Handmade Gifts")).toBe(false);
    expect(acceptableTitle("Kids Christmas Activity Pack Printable, Scavenger Hunt, Bingo", "Christmas Activity Pack for Kids – 12 Games")).toBe(false);
    expect(acceptableTitle("x".repeat(100), "y".repeat(90))).toBe(false);
    expect(acceptableTitle(old, "Personalized Woodturner Hoodie with Name – Handmade Gifts Turned By")).toBe(false);
    expect(acceptableTitle(old, "Personalized Woodturner Hoodie with Name – Handmade Gifts Turned by Name")).toBe(false);
  });
});

import { chooseProducts } from "../src/agents/etsyPod.js";

describe("Christmas ornaments in season", () => {
  const offers = ["mug", "tshirt", "hoodie", "ornament", "poster"].map((product) => ({ product }));
  it("puts an ornament first in November and December", () => {
    expect(chooseProducts(offers, 3, undefined, new Date("2026-11-22")).map((x) => x.product)).toEqual(["ornament", "hoodie", "tshirt"]);
  });
  it("keeps ornaments behind clothing the rest of the year", () => {
    expect(chooseProducts(offers, 3, undefined, new Date("2027-03-01")).map((x) => x.product)).toEqual(["hoodie", "tshirt", "ornament"]);
  });
});

describe("ornaments take turns", () => {
  const all = ["ornament", "ornament-wood", "ornament-acrylic", "hoodie", "tshirt"].map((product) => ({ product }));
  const firstOn = (iso: string) => chooseProducts(all, 3, undefined, new Date(iso)).map((x) => x.product);
  it("leads with a different kind of ornament from day to day, one ornament per design", () => {
    const days = ["2026-11-22", "2026-11-23", "2026-11-24"].map(firstOn);
    expect(new Set(days.map((d) => d[0])).size).toBe(3);
    for (const d of days) expect(d.filter((p) => p.startsWith("ornament"))).toHaveLength(1);
  });
});
