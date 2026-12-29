// Jarne's Telegram, calm and clear (12 Dec): routing per category, quiet hours, the daily cap folding into the digest,
// the digest's length, the idea format, and approvals that still carry their media and buttons. Needs the test
// database (TEST_DATABASE_URL).
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

type Btn = { text: string; callback_data?: string; url?: string };
const out: { kind: "text" | "media" | "album"; text: string; buttons?: Btn[][]; media?: string }[] = [];
const t = {
  text: async (text: string, buttons?: Btn[][]) => { out.push({ kind: "text", text, buttons }); },
  media: async (m: { type: string; url: string }, caption: string, buttons?: Btn[][]) => { out.push({ kind: "media", text: caption, buttons, media: `${m.type}:${m.url}` }); },
  album: async (items: { url: string }[]) => { out.push({ kind: "album", text: "", media: items.map((i) => i.url).join(",") }); },
};

// Saturday 12 Dec 2026 (Prague = UTC+1).
const prague = (hhmm: string, day = 12) => new Date(`2026-12-${String(day).padStart(2, "0")}T${String(Number(hhmm.slice(0, 2)) - 1).padStart(2, "0")}:${hhmm.slice(3)}:00Z`);

describe.skipIf(!url)("Telegram policy (lib/notify.ts)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const n = await import("../src/lib/notify.js");

  const video = (i: number) => db.approval.create({ data: { agentId: "marketing", kind: "youtube_upload", title: `YouTube · whatif: What if ${i}`, details: "lange beschrijving ".repeat(40), payload: { videoUrl: `https://brain.example/v${i}.mp4` } } });
  const idea = (i: number) => db.idea.create({ data: { kind: "new_business", title: `Idee ${i}`, summary: "Een site die iets doet. En nog veel meer uitleg.", whyNow: "w", money: "€300-800/maand na 3 maanden, zoals concurrent X", cost: "€0, 4 uur van jou", effort: "laag", firstStep: "f", risks: "Weinig vraag in de winter.", sources: [{ url: "https://www.example.com/a" }] } });

  beforeEach(async () => {
    out.length = 0;
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "tg." } }, { key: "telegram.policy" }] } });
    await db.approval.deleteMany();
    await db.idea.deleteMany();
  });

  it("routes per category: urgent at once (also at night), a digest line waits, an approval is queued", async () => {
    await n.urgent("💸 Echt geld: €5 SOL gekocht.", { kind: "live_trade", transport: t });
    expect(out.map((o) => o.text)).toEqual(["💸 Echt geld: €5 SOL gekocht."]);
    await n.toDigest("beleggen", "Crypto: BTC €43.550", { now: prague("08:13") });
    const a = await video(1);
    await n.queueApproval(a.id);
    expect(out).toHaveLength(1); // nothing else went out yet
    const ov = await n.telegramOverview(prague("08:20"));
    expect(ov.nextDigest.map((i) => i.line)).toEqual(["Crypto: BTC €43.550"]);
    expect(ov.waiting).toHaveLength(1);
  });

  it("urgent alerts of one kind within a minute become one message (sixteen reels going live together)", async () => {
    const summary = (texts: string[]) => `📸 ${texts.length} reels online`;
    for (let i = 0; i < 16; i++) await n.urgent(`📸 Reel online: ${i}`, { transport: t, batch: { key: "reel-live-test", summary, waitMs: 60_000 } });
    expect(out).toEqual([]);
    await n.flushUrgent("reel-live-test", t);
    expect(out.map((o) => o.text)).toEqual(["📸 16 reels online"]);
  });

  it("quiet hours: approvals and ideas wait until 08:00; only urgent goes", async () => {
    const a = await video(1);
    await n.queueApproval(a.id);
    const i = await idea(1);
    await n.queueIdea(i.id);
    expect(await n.telegramTick(prague("03:00"), t)).toMatchObject({ quiet: true, approvals: 0, ideas: 0 });
    expect(await n.telegramTick(prague("07:55"), t)).toMatchObject({ quiet: true });
    expect(out).toEqual([]);
    expect(await n.telegramTick(prague("08:00"), t)).toMatchObject({ quiet: false, approvals: 1, ideas: 0 });
    expect(out.map((o) => o.kind)).toEqual(["media"]);
  });

  it("an approval still carries its media and buttons; several together are one album with buttons per item", async () => {
    const one = await video(1);
    await n.queueApproval(one.id);
    await n.telegramTick(prague("13:00"), t);  // outside the digest windows
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ kind: "media", media: "video:https://brain.example/v1.mp4" });
    expect(out[0].text.split("\n").length).toBeLessThanOrEqual(3);
    expect(out[0].text).not.toMatch(/lange beschrijving/); // the details stay on the dashboard
    expect(out[0].buttons!.flat().map((b) => b.callback_data)).toEqual([`approve:${one.id}`, `reject:${one.id}`]);

    out.length = 0;
    const list = [await video(2), await video(3), await video(4)];
    for (const a of list) await n.queueApproval(a.id);
    expect(await n.telegramTick(prague("14:00"), t)).toMatchObject({ approvals: 3 });
    expect(out.map((o) => o.kind)).toEqual(["album", "text"]);
    expect(out[0].media).toBe("https://brain.example/v2.mp4,https://brain.example/v3.mp4,https://brain.example/v4.mp4");
    expect(out[1].text.split("\n")[0]).toBe("🟡 3 om te keuren · YouTube · whatif");
    expect(out[1].buttons!.flat().filter((b) => b.callback_data).map((b) => b.callback_data)).toEqual(list.flatMap((a) => [`approve:${a.id}`, `reject:${a.id}`]));
    // an approval decided in the meantime (e.g. by the autopost check) is not shown
    out.length = 0;
    const gone = await video(5);
    await n.queueApproval(gone.id);
    await db.approval.update({ where: { id: gone.id }, data: { status: "executed" } });
    await n.telegramTick(prague("15:00"), t);
    expect(out).toEqual([]);
  });

  // 22 Dec (audit): "6 om te keuren" (crash_email_review) went out twice at 07:00:13: two ticks at once, and two requests
  // for the same drafts. Each queued approval is sent by one tick only, and the same kind + ids only once.
  it("the same approval batch never goes out twice: two ticks at once, or two requests for the same drafts", async () => {
    const review = (ids: string[]) => db.approval.create({ data: { agentId: "crash-explainer", kind: "crash_email_review", title: "Crash Explainer: 2 e-mails nakijken", details: "d", payload: { emailIds: ids } } });
    const a = await review(["e1", "e2"]);
    const b = await review(["e2", "e1"]);  // same drafts, second request
    await n.queueApproval(a.id); await n.queueApproval(b.id);
    const [r1, r2] = await Promise.all([n.telegramTick(prague("13:00"), t), n.telegramTick(prague("13:00"), t)]);
    expect(r1.approvals + r2.approvals).toBe(1);
    expect(out.filter((o) => o.kind !== "album")).toHaveLength(1);
    // queued again later (a resend by a job): not repeated within the day
    out.length = 0;
    await n.queueApproval(a.id);
    await n.telegramTick(prague("15:00"), t);
    expect(out).toEqual([]);
  });

  it("stays one message however the two ticks interleave (29 Dec: a rare double)", async () => {
    for (let i = 0; i < 12; i++) {
      out.length = 0;
      for (const ids of [[`r${i}`, "x"], ["x", `r${i}`]]) await n.queueApproval((await db.approval.create({ data: { agentId: "crash-explainer", kind: "crash_email_review", title: "t", details: "d", payload: { emailIds: ids } } })).id);
      const when = new Date(prague("13:00").getTime() + i * 86_400_000);
      const r = await Promise.all([n.telegramTick(when, t), n.telegramTick(when, t)]);
      expect(r[0].approvals + r[1].approvals).toBe(1);
    }
  });

  // 22 Dec (Jarne: "er is geen logica dat je het mij op Telegram stuurt als ik op het agency brain moet reageren"):
  // a pitch is never a Telegram message; it waits on the dashboard's Ideeën page, with one digest line and the link.
  it("ideas never go out as a Telegram message: one digest line each, pointing to the dashboard", async () => {
    const i = await idea(1);
    await n.queueIdea(i.id);
    expect(await n.telegramTick(prague("13:00"), t)).toMatchObject({ ideas: 0, folded: 1 });
    expect(out).toEqual([]);
    expect((await n.telegramTick(prague("21:05"), t)).digest).toBe("evening");
    expect(out.at(-1)!.text).toMatch(/💡 Ideeën: 1 pitch op het dashboard: \S*\/dashboard\/#ideas/);
  });

  it("the daily cap folds the rest into the next digest, noted as (+N in het overzicht)", async () => {
    await setSetting("telegram.policy", { dailyCap: 2 });
    // Two approvals today already fill the cap of 2 (ideas no longer count: they are never sent).
    await n.queueIdea((await idea(3)).id);
    for (let k = 1; k <= 2; k++) {
      await n.queueApproval((await video(10 + k)).id);
      await n.telegramTick(prague(`12:0${k}`), t);
    }
    expect(out).toHaveLength(2);
    const a = await video(1);
    await n.queueApproval(a.id);
    expect(await n.telegramTick(prague("13:05"), t)).toMatchObject({ approvals: 0, folded: 1 });
    expect(out).toHaveLength(2);
    // urgent still goes above the cap
    await n.urgent("📸 Reel online", { transport: t });
    expect(out).toHaveLength(3);
    out.length = 0;
    expect((await n.telegramTick(prague("21:05"), t)).digest).toBe("evening");
    const digest = out.at(-1)!;
    expect(digest.text.split("\n")[0]).toMatch(/^🌙 Avond · .* \(\+2 in het overzicht\)$/);
    expect(digest.text).toMatch(/💡 Ideeën: \d+ pitch(es)? op het dashboard: /);
    expect(digest.text).toMatch(/🟡 3 wachten? op jouw akkoord/);
    expect(digest.buttons!.flat().map((b) => b.callback_data)).toContain("pending:all");
  });

  it("sends each digest once, in its window only, and empties the queue", async () => {
    await n.toDigest("beleggen", "Crypto: BTC €43.550", { key: "crypto-daily", now: prague("08:13") });
    await n.toDigest("beleggen", "Crypto: BTC €43.600", { key: "crypto-daily", now: prague("08:14") }); // replaces
    expect((await n.telegramTick(prague("08:40"), t)).digest).toBeNull();
    expect((await n.telegramTick(prague("08:45"), t)).digest).toBe("morning");
    expect(out.at(-1)!.text).toMatch(/^☀️ Ochtend/);
    expect(out.at(-1)!.text).toMatch(/📈 Beleggen: Crypto: BTC €43\.600$/m);
    expect(out.at(-1)!.text).not.toMatch(/43\.550/);
    expect((await n.telegramTick(prague("08:50"), t)).digest).toBeNull();
    expect((await n.telegramOverview(prague("08:50"))).nextDigest).toEqual([]);
    expect((await n.telegramTick(prague("13:00"), t)).digest).toBeNull();
    // a restart late in the day never sends a stale morning digest
    expect(n.dueSlot(prague("18:00"), n.DEFAULT_POLICY, {})).toBeNull();
  });
});

describe("the digest's shape", async () => {
  const { buildDigest, groupLine, DIGEST_MAX_LINES } = await import("../src/lib/notify.js");
  const now = new Date("2026-12-12T20:05:00Z");
  const item = (group: string, line: string, i = 0) => ({ at: new Date(now.getTime() + i).toISOString(), group: group as never, line, kind: "x" });

  it("stays within 12 short lines however much happened, numbers first, one line per business", () => {
    const groups = ["focus", "etsy", "roamgem", "video", "clipzss", "beleggen", "trader", "ideeen", "systeem"];
    const items = groups.flatMap((g, gi) => Array.from({ length: 6 }, (_, i) => item(g, `${g} bericht ${i} met wat tekst erbij`, gi * 10 + i)));
    const { text } = buildDigest({ slot: "evening", now, money: "💰 vandaag: omzet €0,00, kosten €0,26 · maand netto -€7,23", items, pending: 3, folded: 4, dashboardUrl: "https://brain.example/dashboard/" });
    const lines = text.split("\n");
    expect(lines.length).toBeLessThanOrEqual(DIGEST_MAX_LINES);
    expect(lines[0]).toMatch(/^🌙 Avond · .*\(\+4 in het overzicht\)$/);
    expect(lines[1]).toMatch(/^💰/);
    expect(lines.every((l) => l.length <= 130)).toBe(true);
    expect(lines.at(-2)).toBe("🟡 3 wachten op jouw akkoord");
    expect(lines.at(-1)).toBe("Meer: https://brain.example/dashboard/");
    expect(text).toMatch(/meer op het dashboard/);
  });

  it("a group line joins its items and says how many did not fit", () => {
    const l = groupLine("video", Array.from({ length: 8 }, (_, i) => `The Black Box Files: Flight ${i} into the dark`));
    expect(l.startsWith("🎬 Video's: The Black Box Files: Flight 0")).toBe(true);
    expect(l).toMatch(/\(\+\d+\)$/);
    expect(l.length).toBeLessThanOrEqual(120);
  });

  it("a quiet day is still short and says so", () => {
    const { text } = buildDigest({ slot: "morning", now, money: null, items: [], pending: 0, folded: 0, dashboardUrl: "http://localhost:4000/dashboard/" });
    expect(text.split("\n")).toHaveLength(3);
    expect(text).toMatch(/Niets bijzonders/);
  });
});

describe("quiet hours", async () => {
  const { isQuiet, DEFAULT_POLICY } = await import("../src/lib/notify.js");
  it("runs from 23:00 to 08:00 Prague, across midnight", () => {
    expect(isQuiet(prague("22:59"), DEFAULT_POLICY)).toBe(false);
    expect(isQuiet(prague("23:00"), DEFAULT_POLICY)).toBe(true);
    expect(isQuiet(new Date("2026-12-12T23:30:00Z"), DEFAULT_POLICY)).toBe(true); // 00:30
    expect(isQuiet(prague("07:59"), DEFAULT_POLICY)).toBe(true);
    expect(isQuiet(prague("08:00"), DEFAULT_POLICY)).toBe(false);
  });
});
