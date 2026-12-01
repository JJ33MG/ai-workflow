// Jarne, 30 Nov: "Everything I must approve must be visible on Telegram." An approval without a photo or video of its
// own gets a picture card with everything on it, before the buttons.
import { describe, expect, it, vi } from "vitest";

const sent: string[] = [];
vi.mock("../src/lib/telegram.js", () => ({
  notify: async (text: string) => { sent.push(`text:${text.split("\n")[0]}`); },
  notifyPhotos: async (p: { url: string }[]) => { sent.push(`photo:${p[0].url}`); },
  notifyVideo: async (url: string) => { sent.push(`video:${url}`); },
  approvalButtons: () => [],
}));
vi.mock("../src/db.js", () => ({ db: { approval: { create: async () => ({ id: "a1" }) }, listing: { findMany: async () => [] } } }));
vi.mock("../src/lib/approvalCard.js", async (orig) => ({
  ...(await orig<typeof import("../src/lib/approvalCard.js")>()),
  saveCard: async () => "https://brain.example/files/cards/c1.png",
}));

describe("every approval is visible on Telegram", () => {
  it("a text-only approval gets a picture card first, then the question", async () => {
    sent.length = 0;
    const { requestApproval } = await import("../src/lib/approvals.js");
    await requestApproval({ agentId: "copytrade", kind: "copytrade_live", title: "Copy-trade live zetten", details: "Wallet: X\\nLimieten: €2" });
    expect(sent).toEqual(["photo:https://brain.example/files/cards/c1.png", "text:🟡 Jouw akkoord nodig: Copy-trade live zetten"]);
  });

  it("an approval with its own photo or video does not get a card on top", async () => {
    sent.length = 0;
    const { requestApproval } = await import("../src/lib/approvals.js");
    await requestApproval({ agentId: "m", kind: "social_post", title: "Post", details: "x", payload: { photoUrl: "https://img/p.jpg" } });
    expect(sent).toEqual(["photo:https://img/p.jpg", "text:🟡 Jouw akkoord nodig: Post"]);
  });

  it("draws the card as a real PNG with the title and every line of the details", async () => {
    const { cardSvg, renderCard } = await import("../src/lib/approvalCard.js");
    const svg = cardSvg({ title: "Copy-trade live zetten met echt geld", details: "Wallet: BSYp…\nStopt onder €5 & bij 35% verlies <dag>", amount: "€12,00" });
    expect(svg).toContain("Copy-trade live zetten met"); // a long title wraps over lines
    expect(svg).toContain("echt geld");
    expect(svg).toContain("Stopt onder €5 &amp; bij 35% verlies &lt;dag&gt;");
    expect(svg).toContain("€12,00");
    const png = await renderCard({ title: "T", details: "a\nb" });
    expect(png.subarray(1, 4).toString()).toBe("PNG");
  });
});

describe("an approval with its own photos (strategy of 29 Nov)", () => {
  it("shows the given photos instead of one per listing, and a before/after card when asked", async () => {
    sent.length = 0;
    const { requestApproval } = await import("../src/lib/approvals.js");
    await requestApproval({ agentId: "etsy-pod", kind: "printify_photo_order", title: "Fotos", details: "x", payload: { photos: [{ url: "https://img/life.jpg", caption: "1" }] } });
    expect(sent).toEqual(["photo:https://img/life.jpg", "text:🟡 Jouw akkoord nodig: Fotos"]);
    sent.length = 0;
    await requestApproval({ agentId: "etsy-pod", kind: "collection_seo", title: "SEO", details: "Voor: a\nNa: b", payload: { photos: [{ url: "https://img/p.jpg" }], card: true } });
    expect(sent).toEqual(["photo:https://img/p.jpg", "photo:https://brain.example/files/cards/c1.png", "text:🟡 Jouw akkoord nodig: SEO"]);
  });
});
