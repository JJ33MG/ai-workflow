// Pitches (Jarne, 14 Dec): richer idea messages than the 5-line card. An admin posts a pitch (POST /api/ideas), it is
// stored as an idea with origin "pitch" and its long text, and the Telegram tick sends that text with Ja / Nee / Later,
// still inside the quiet hours and the daily cap. The DB part needs TEST_DATABASE_URL.
import { beforeEach, describe, expect, it } from "vitest";
import { formatPitch, ideaButtons, PITCH_MAX } from "../src/lib/ideas.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
// Imported after DATABASE_URL is set: lib/pitches.ts loads the database client.
const { parsePitch, createPitch } = await import("../src/lib/pitches.js");

const base = {
  title: "Kerstmarkt-radar",
  summary: "Een site met alle kerstmarkten van Europa.",
  whyNow: "Zoekvolume piekt in november.",
  money: "€50-300/maand via advertenties en affiliate.",
  cost: "€0, 4 uur bouwen",
  effort: "laag",
  firstStep: "100 markten scrapen.",
  risks: "Seizoensgebonden.",
  outsideBox: false,
  sources: [{ url: "https://www.example.com/a", title: "Voorbeeld" }],
};

describe("formatPitch: the long pitch text for Telegram", () => {
  it("sends the written body as is, with the source domain added when the body does not name it", () => {
    const text = formatPitch({ ...base, body: "🎄 Kerstmarkt-radar\nEen site.\n\nVerdienen: €50-300/maand" });
    expect(text.startsWith("🎄 Kerstmarkt-radar\nEen site.")).toBe(true);
    expect(text).toContain("Bron: example.com");
    expect(formatPitch({ ...base, body: "Zie example.com" })).toBe("Zie example.com");
  });

  it("without a body it builds every section from the fields", () => {
    const text = formatPitch({ ...base, body: null });
    for (const s of ["💡 Kerstmarkt-radar", "Het idee", "Waarom nu", "Verdienen", "Kost", "Risico", "Eerste stap", "€50-300/maand"]) expect(text).toContain(s);
  });

  it("never exceeds Telegram's limit", () => {
    const text = formatPitch({ ...base, body: "x".repeat(9000) });
    expect(text.length).toBeLessThanOrEqual(PITCH_MAX);
    expect(PITCH_MAX).toBeLessThanOrEqual(4096);
  });

  it("keeps the Ja / Nee / Later buttons", () => {
    expect(ideaButtons("p1")[0].map((b) => b.callback_data)).toEqual(["idea_build:p1", "idea_no:p1", "idea_later:p1"]);
  });
});

describe("parsePitch: the POST /api/ideas body", () => {
  it("needs a title and a summary or body, and fills sane defaults", () => {
    expect(() => parsePitch({})).toThrow(/titel/i);
    expect(() => parsePitch({ title: "X" })).toThrow(/summary|body/i);
    const p = parsePitch({ ...base, body: "lang verhaal", kind: "brain" });
    expect(p).toMatchObject({ title: "Kerstmarkt-radar", kind: "brain", origin: "pitch", body: "lang verhaal", outsideBox: false });
    expect(parsePitch({ title: "X", body: "b" })).toMatchObject({ kind: "new_business", summary: "b", whyNow: "", sources: [] });
  });

  it("rejects an unknown kind, bad sources and a body too long for Telegram", () => {
    expect(() => parsePitch({ title: "X", body: "b", kind: "spam" })).toThrow(/kind/);
    expect(parsePitch({ title: "X", body: "b", sources: [{ url: "javascript:alert(1)" }, { url: "https://a.com/x", title: "A" }, "nope"] }).sources).toEqual([{ url: "https://a.com/x", title: "A" }]);
    expect(() => parsePitch({ title: "X", body: "b".repeat(5000) })).toThrow(/4096|lang/);
  });
});

describe.skipIf(!url)("pitches through the Telegram policy", async () => {
  const { db } = await import("../src/db.js");
  const n = await import("../src/lib/notify.js");
  type Btn = { text: string; callback_data?: string; url?: string };
  const out: { text: string; buttons?: Btn[][] }[] = [];
  const t = {
    text: async (text: string, buttons?: Btn[][]) => { out.push({ text, buttons }); },
    media: async () => {},
    album: async () => {},
  };
  const prague = (hhmm: string) => new Date(`2026-12-14T${String(Number(hhmm.slice(0, 2)) - 1).padStart(2, "0")}:${hhmm.slice(3)}:00Z`);

  beforeEach(async () => {
    out.length = 0;
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "tg." } }, { key: "telegram.policy" }] } });
    await db.idea.deleteMany();
  });

  // 22 Dec (Jarne): a pitch is never a Telegram message; the full text waits on the dashboard, the digest gets one line.
  it("never sends the pitch on Telegram: the dashboard row has the full text, the digest one line with its link", async () => {
    const body = `🎄 Kerstmarkt-radar\n${"Uitleg. ".repeat(100)}\nBron: example.com`;
    const idea = await createPitch(parsePitch({ ...base, body }), prague("03:00"));
    expect(idea).toMatchObject({ origin: "pitch", status: "new", body });
    expect(await n.telegramTick(prague("03:05"), t)).toMatchObject({ quiet: true, ideas: 0 });
    expect(await n.telegramTick(prague("09:00"), t)).toMatchObject({ ideas: 0, folded: 1 });
    expect(out.some((o) => o.text.includes("Uitleg."))).toBe(false);
    // The line rides on the next digest (here the morning one, sent in the same 09:00 tick).
    expect(out.map((o) => o.text).join("\n")).toMatch(/pitch(es)? op het dashboard: \S*\/dashboard\/#ideas/);
  });
});
