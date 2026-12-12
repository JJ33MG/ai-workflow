// Jarne, 30 Nov: "Everything I must approve must be visible on Telegram." An approval without a photo or video of its
// own gets a picture card with everything on it, before the buttons.
import { describe, expect, it, vi } from "vitest";

// What Jarne sees (12 Dec): the media first with at most three short lines and the buttons under it.
const sent: string[] = [];
type Btn = { text: string; callback_data?: string; url?: string };
const data = (b?: Btn[][]) => (b ?? []).flat().map((x) => x.callback_data ?? `url:${x.url}`).join(",");
const t = {
  text: async (text: string, b?: Btn[][]) => { sent.push(`text:${text.split("\n")[0]}|${data(b)}`); },
  media: async (m: { type: string; url: string }, caption: string, b?: Btn[][]) => {
    expect(caption.split("\n").length).toBeLessThanOrEqual(3);
    sent.push(`${m.type}:${m.url}|${caption.split("\n")[0]}|${data(b)}`);
  },
  album: async (items: { url: string; caption?: string }[]) => { sent.push(`album:${items.map((i) => i.url).join(",")}`); },
};
vi.mock("../src/db.js", () => ({ db: { listing: { findMany: async () => [] } }, getSetting: async () => null, setSetting: async () => undefined }));
vi.mock("../src/lib/approvalCard.js", async (orig) => ({
  ...(await orig<typeof import("../src/lib/approvalCard.js")>()),
  saveCard: async () => "https://brain.example/files/cards/c1.png",
}));
const { sendApprovals } = await import("../src/lib/notify.js");
const A = (id: string, title: string, payload: Record<string, unknown> = {}, kind = "social_post") => ({ id, kind, title, details: "Facebook:\nA long caption…", payload });

describe("every approval is visible on Telegram", () => {
  it("a text-only approval is one message: its picture card, three short lines and the buttons", async () => {
    sent.length = 0;
    await sendApprovals([A("a1", "Copy-trade live zetten", {}, "copytrade_live")], t);
    expect(sent).toEqual(["photo:https://brain.example/files/cards/c1.png|🟡 Copy-trade live zetten|approve:a1,reject:a1"]);
  });

  it("an approval with its own photo or video does not get a card on top; the video goes with its buttons", async () => {
    sent.length = 0;
    await sendApprovals([A("a2", "Post op Facebook en Instagram: Cat hoodie", { photoUrl: "https://img/p.jpg", platforms: ["facebook", "instagram"] })], t);
    expect(sent).toEqual(["photo:https://img/p.jpg|🟡 Cat hoodie|approve:a2,reject:a2"]);
    sent.length = 0;
    await sendApprovals([A("a3", "YouTube · whatif: What if the Moon", { videoUrl: "https://v/1.mp4", checkReasons: ["te stil: -19.7 LUFS (moet tussen -18 en -11)"] }, "youtube_upload")], t);
    expect(sent).toEqual(["video:https://v/1.mp4|🟡 What if the Moon|approve:a3,reject:a3"]);
  });

  it("shows where it goes and when in the caption, with the check's reason in a few words", async () => {
    const { approvalCaption } = await import("../src/lib/approvalView.js");
    const c = approvalCaption(A("a3", "YouTube · whatif: What if the Moon", { videoUrl: "https://v/1.mp4", checkReasons: ["te stil: -19.7 LUFS (moet tussen -18 en -11)"] }, "youtube_upload"));
    expect(c).toBe("🟡 What if the Moon\n📍 YouTube · whatif\n🕒 na jouw akkoord · ⚠️ te stil: -19.7 LUFS");
  });

  it("several at once: one album with every video, then one short message with buttons per item", async () => {
    sent.length = 0;
    const vids = [1, 2, 3].map((n) => A(`v${n}`, `YouTube · The Black Box Files: Flight ${n}`, { videoUrl: `https://v/${n}.mp4` }, "youtube_upload"));
    await sendApprovals(vids, t);
    expect(sent).toEqual([
      "album:https://v/1.mp4,https://v/2.mp4,https://v/3.mp4",
      "text:🟡 3 om te keuren · YouTube · The Black Box Files|approve:v1,reject:v1,approve:v2,reject:v2,approve:v3,reject:v3",
    ]);
  });

  it("an approval with several pictures goes on its own, so everything to decide on is on Telegram", async () => {
    sent.length = 0;
    await sendApprovals([A("p1", "Fotos", { photos: [{ url: "https://img/1.jpg" }, { url: "https://img/2.jpg" }] }, "printify_photo_order"), A("v9", "Video", { videoUrl: "https://v/9.mp4" }, "video_post")], t);
    expect(sent).toEqual(["album:https://img/1.jpg,https://img/2.jpg", "text:🟡 Fotos|approve:p1,reject:p1", "video:https://v/9.mp4|🟡 Video|approve:v9,reject:v9"]);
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
    await sendApprovals([A("f1", "Fotos", { photos: [{ url: "https://img/life.jpg", caption: "1" }] }, "printify_photo_order")], t);
    expect(sent).toEqual(["photo:https://img/life.jpg|🟡 Fotos|approve:f1,reject:f1"]);
    sent.length = 0;
    await sendApprovals([A("s1", "SEO", { photos: [{ url: "https://img/p.jpg" }], card: true }, "collection_seo")], t);
    expect(sent).toEqual(["album:https://img/p.jpg,https://brain.example/files/cards/c1.png", "text:🟡 SEO|approve:s1,reject:s1"]);
  });
});
