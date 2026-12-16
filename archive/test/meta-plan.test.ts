// Instagram/Facebook plan (Jarne, 29 Nov): only the three collections, the lifestyle photo, and in turn a product,
// a detail and a "which one would you pick?" post. Each one still goes to Jarne first.
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

const asked: { kind: string; payload: Record<string, unknown> }[] = [];
const prompts: string[] = [];
vi.mock("../src/config.js", async (orig) => {
  const real = (await orig()) as { config: Record<string, unknown> };
  return { config: { ...real.config, dryRun: false } };
});
vi.mock("../src/integrations/meta.js", () => ({
  metaConnection: async () => ({ pageId: "p", pageName: "Shop", pageToken: "t", instagramId: "ig", instagramUsername: "shop" }),
  isMetaConfigured: () => true,
}));
vi.mock("../src/lib/claude.js", () => ({
  askJson: async (o: { system: string; prompt: string }) => {
    prompts.push(o.system);
    const first = (JSON.parse(o.prompt) as { listingId: string }[][])[0][0].listingId;
    return { posts: [{ listingId: first, facebook: "FB", instagram: "IG" }] };
  },
  isClaudeConfigured: () => true,
}));
vi.mock("../src/integrations/etsy.js", () => ({ getLargeImageUrl: async (id: string) => `https://i.etsystatic.com/${id}.jpg` }));
vi.mock("../src/lib/design.js", () => ({ saveDesign: async (_b: Buffer, id: string) => `${id}.jpg`, designUrl: (f: string) => `https://brain/files/designs/${f}` }));
vi.mock("../src/lib/approvals.js", () => ({
  requestApproval: async (a: (typeof asked)[number]) => { asked.push(a); return { id: "a1" }; },
  registerApprovalExecutor: () => {},
}));
const listings = [
  { id: "J1", title: "Electrician Gift T-Shirt", niche: "electricians", tags: [], etsyListingId: "90" },
  { id: "M1", title: "Retro Mountain Sunset Hoodie", niche: "mountain lovers", tags: [], etsyListingId: "91" },
  { id: "M2", title: "Into the Pines Tote Bag", niche: "mountain lovers", tags: [], etsyListingId: "92" },
  { id: "O1", title: "Vintage Wave Hoodie", niche: "ocean lovers", tags: [], etsyListingId: "93" },
];
vi.mock("../src/db.js", () => ({
  db: {
    socialPost: { findMany: async () => [] },
    listing: { findMany: async () => listings },
    approval: { findMany: async () => [] },
  },
  getSetting: async () => true,
  setSetting: async () => {},
}));

const png = await sharp({ create: { width: 800, height: 1000, channels: 3, background: "#334455" } }).png().toBuffer();
vi.stubGlobal("fetch", async () => new Response(new Uint8Array(png)));
const log = { info: vi.fn(async () => {}), warn: async () => {}, error: async () => {} };

describe("meta_posts weekly plan", () => {
  it("a product post is about a collection listing, never a job gift, with its photo", async () => {
    const { marketingAgent } = await import("../src/agents/marketing.js");
    asked.length = 0;
    await marketingAgent.handlers.meta_posts({ kind: "product" }, { log });
    expect(asked).toHaveLength(1);
    expect(asked[0].payload.listingId).not.toBe("J1");
    expect(asked[0].payload).toMatchObject({ postKind: "product", platforms: ["facebook", "instagram"] });
    expect(String(asked[0].payload.photoUrl)).toMatch(/^https:\/\/i\.etsystatic\.com\/9[123]\.jpg$/);
  });

  it("a detail post shows a close-up made from the mockup, with its own reference", async () => {
    const { marketingAgent } = await import("../src/agents/marketing.js");
    asked.length = 0;
    await marketingAgent.handlers.meta_posts({ kind: "detail" }, { log });
    expect(String(asked[0].payload.refId)).toMatch(/^detail:(M1|M2|O1)$/);
    expect(asked[0].payload.photoUrl).toMatch(/^https:\/\/brain\/files\/designs\/social-detail-/);
    expect(prompts.at(-1)).toMatch(/close-up of the print/);
  });

  it("'which one would you pick?' puts two listings of one collection side by side", async () => {
    const { marketingAgent } = await import("../src/agents/marketing.js");
    asked.length = 0;
    await marketingAgent.handlers.meta_posts({ kind: "choice" }, { log });
    expect(asked[0].payload.refId).toBe("choice:M1+M2");
    expect(asked[0].payload.photoUrl).toBe("https://brain/files/designs/social-choice-M1-M2.jpg");
    expect(prompts.at(-1)).toMatch(/answer 1 or 2/);
  });

  it("draws the photos: a square close-up and a two-up with 1 and 2", async () => {
    const { detailPhoto, choicePhoto } = await import("../src/agents/marketing.js");
    const d = await sharp(await detailPhoto(png)).metadata();
    expect([d.width, d.height, d.format]).toEqual([1080, 1080, "jpeg"]);
    const c = await sharp(await choicePhoto(png, png)).metadata();
    expect([c.width, c.height]).toEqual([1080, 1080]);
  });
});
