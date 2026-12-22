// Trend scouting and "stuur het naar het lab" (Jarne, 22 Dec) against a real PostgreSQL (skipped without
// TEST_DATABASE_URL), with the model, the network, ffmpeg and Telegram faked: trends go into the bank as kind "trend"
// once a day and reach the generator; a video or link becomes an inbox item, is analysed (frames + transcript, or the
// link read politely), gets a verdict and a 3-line Telegram reply; the dashboard blocks render.
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { trendFetch } from "./trendFixtures.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const STORAGE = mkdtempSync(path.join(os.tmpdir(), "brain-inbox-"));
process.env.STORAGE_DIR = STORAGE;

const NOW = new Date("2026-12-22T12:00:00Z");

class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  replaceChildren(...xs: FakeNode[]) { this.children = xs; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener() {}
  set textContent(t: string) { this.text = t; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}

const ANALYSIS = {
  title: "AI-avatar UGC-advertenties", shows: "Een man toont hoe hij met AI-avatars reclamevideo's maakt voor merken.",
  businessModel: "Merken betalen $50-200 per UGC-video", claims: [{ claim: "$30k per maand", verifiable: false, why: "alleen een screenshot" }],
  verdict: "adapt" as const, why: "Consumentenmerken zijn geen vaste kopers; de productie past wel bij letselkantoren.", adaptation: "Avatar-uitlegvideo's voor letselkantoren, $400 per stuk",
  learn: { format: "scherm-opname met voice-over", hook: "Ik verdiende $30k zonder mijn gezicht" },
};

describe.skipIf(!url)("idea lab trends and inbox (DB)", async () => {
  const { db, getSetting } = await import("../src/db.js");
  const lab = await import("../src/agents/ideaLab.js");
  const inbox = await import("../src/agents/ideaInbox.js");
  type Ai = import("../src/agents/ideaLab.js").Ai;
  type Deps = import("../src/agents/ideaInbox.js").InboxDeps;

  const prompts: { purpose: string; prompt: string; images: number }[] = [];
  const replies: string[] = [];
  const fakeJson = (async (o: { purpose: string; prompt: string; images?: Buffer[] }) => {
    prompts.push({ purpose: o.purpose, prompt: o.prompt, images: o.images?.length ?? 0 });
    if (o.purpose === "idea_inbox") return ANALYSIS;
    if (o.purpose.startsWith("idea_lab_generate")) return { candidates: [] };
    throw new Error(`unexpected purpose ${o.purpose}`);
  }) as unknown as Deps["json"];
  const png = Buffer.from("\x89PNG fake");
  const resp = (status: number, body: string, type = "text/html") => ({ ok: status < 400, status, url: "", headers: new Headers({ "content-type": type }), body: Buffer.from(body), truncated: false });
  const deps = (over: Partial<Deps> = {}): Deps => ({
    json: fakeJson,
    get: async () => resp(404, ""),
    frames: async () => ({ frames: [png, png, png], duration: 31, audio: true }),
    transcribe: async () => ({ text: "I made thirty thousand dollars with AI avatars", note: null }),
    reply: async (t) => { replies.push(t); },
    toPng: async (b) => b,
    ...over,
  });
  const fakeAi = (over: Partial<Ai> = {}): Ai => ({
    json: fakeJson as unknown as Ai["json"], research: (async () => ({ text: "", sources: [] })) as unknown as Ai["research"], grok: (async () => ({ text: "", sources: [] })) as unknown as Ai["grok"], grokOn: () => false, ...over,
  });

  const reset = async () => {
    prompts.length = 0;
    replies.length = 0;
    await db.ideaCandidate.deleteMany();
    await db.ideaEvidence.deleteMany();
    await db.idea.deleteMany();
    await db.cost.deleteMany({ where: { agentId: "scout" } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "ideas." } }, { key: { startsWith: "tg." } }] } });
    await db.agent.upsert({ where: { id: "scout" }, create: { id: "scout", name: "Scout", phase: 1 }, update: {} });
    await db.task.deleteMany({ where: { agentId: "scout" } });
  };
  beforeEach(reset);
  afterAll(async () => {
    await reset();
    rmSync(STORAGE, { recursive: true, force: true });
    const g = globalThis as Record<string, unknown>; delete g.document; delete g.Node;
  });

  it("trend scout: no network in tests without trendFetch; trends go into the bank once a day, YouTube through read access", async () => {
    expect(await lab.runTrendScout({ now: NOW, ai: fakeAi() })).toEqual({ skipped: "geen netwerk (test)" });
    const seen: string[] = [];
    const r = await lab.runTrendScout({ now: NOW, ai: fakeAi({ trendFetch: trendFetch({ seen }), ytAuth: async () => ({ key: "K" }), sleep: async () => {} }) }) as import("../src/agents/ideaLab.js").TrendRun;
    expect(r.added).toBeGreaterThan(3);
    const rows = await db.ideaEvidence.findMany({ where: { kind: "trend" } });
    expect(rows.length).toBe(r.added);
    expect(new Set(rows.map((x) => x.source))).toEqual(new Set(["trend:producthunt", "trend:hn-front", "trend:show-hn", "trend:reddit-top", "trend:youtube-trending"]));
    expect(rows.every((x) => /\d/.test(x.demand ?? "") && (x.demandScore ?? 0) > 0)).toBe(true);
    // Once per 20 hours; the setting can switch a source off.
    expect(await lab.runTrendScout({ now: new Date(NOW.getTime() + 3600_000), ai: fakeAi({ trendFetch: trendFetch() }) })).toMatchObject({ skipped: "vandaag al gekeken" });
    await db.setting.upsert({ where: { key: lab.TREND_SOURCES_KEY }, create: { key: lab.TREND_SOURCES_KEY, value: { off: ["youtube-trending"] } }, update: { value: { off: ["youtube-trending"] } } });
    const seen2: string[] = [];
    const r2 = await lab.runTrendScout({ now: NOW, force: true, ai: fakeAi({ trendFetch: trendFetch({ seen: seen2 }), ytAuth: async () => ({ key: "K" }), sleep: async () => {} }) }) as import("../src/agents/ideaLab.js").TrendRun;
    expect(seen2.some((u) => u.includes("googleapis"))).toBe(false);
    expect(r2.added).toBe(0); // all known already
    expect((await getSetting<{ found: number }>(lab.TREND_RUN_KEY))?.found).toBeGreaterThan(0);
  });

  it("the generator sees trends next to demand gaps, never as proof of payment", async () => {
    await lab.runTrendScout({ now: NOW, ai: fakeAi({ trendFetch: trendFetch(), sleep: async () => {} }) });
    await db.ideaEvidence.create({ data: { url: "https://acquire.com/deal/x", what: "Exhibit studio", payer: "law firms", amount: "$20k MRR", source: "claude-web" } });
    await lab.runLab({ now: NOW, ai: fakeAi() }).catch(() => null);
    const gen = prompts.find((p) => p.purpose.startsWith("idea_lab_generate"));
    expect(gen?.prompt).toContain("TRENDS (what is taking off right now");
    expect(gen?.prompt).toContain("TRENDING: \"Clipwise & Co");
    const bankPart = gen!.prompt.split("Evidence bank (things that really made money):")[1].split("TRENDS")[0];
    expect(bankPart).toContain("Exhibit studio");
    expect(bankPart).not.toContain("Clipwise");
  });

  it("a video: stored once, queued, analysed from frames + transcript, verdict stored and answered in Telegram", async () => {
    const buf = Buffer.from("fake mp4 bytes");
    const a = await inbox.addInboxVideo(buf, { name: "tiktok.mp4", origin: "telegram", note: "is dit iets?", reply: true, now: NOW });
    expect(a.existing).toBe(false);
    expect(await db.task.count({ where: { agentId: "scout", type: "idea_inbox" } })).toBe(1);
    expect((await inbox.addInboxVideo(buf, { name: "again.mp4", origin: "dashboard", now: NOW })).existing).toBe(true);
    const r = await inbox.analyseInbox(a.id, { deps: deps(), now: NOW });
    expect(r).toEqual({ verdict: "adapt", title: ANALYSIS.title });
    const p = prompts.find((x) => x.purpose === "idea_inbox")!;
    expect(p.images).toBe(3);
    expect(p.prompt).toContain("I made thirty thousand dollars");
    expect(p.prompt).toContain('His note: "is dit iets?"');
    const row = await db.ideaEvidence.findUniqueOrThrow({ where: { id: a.id } });
    expect(row).toMatchObject({ kind: "inbox", amount: "oordeel: adapt", payer: ANALYSIS.businessModel });
    expect((row.analysis as { status: string }).status).toBe("done");
    expect(replies).toHaveLength(1);
    expect(replies[0].split("\n")[0]).toBe("🧪 🔁 Aanpassen: AI-avatar UGC-advertenties");
    expect(replies[0]).toContain(`#ideas?inbox=${a.id}`);
    // Safe to re-run: nothing new.
    expect(await inbox.analyseInbox(a.id, { deps: deps(), now: NOW })).toEqual({ skipped: "al geanalyseerd" });
    expect(replies).toHaveLength(1);
  });

  it("a video without sound or speech model is judged from frames only and says so; an unreadable file fails with a reply", async () => {
    const a = await inbox.addInboxVideo(Buffer.from("silent"), { name: "s.mp4", origin: "dashboard", now: NOW });
    await inbox.analyseInbox(a.id, { deps: deps({ frames: async () => ({ frames: [png], duration: 8, audio: false }) }), now: NOW });
    expect(prompts.at(-1)!.prompt).toContain("No transcript: de video heeft geen geluid");
    const v = (await inbox.inboxView()).find((x) => x.id === a.id)!;
    expect(v.limits.join(" ")).toContain("geen gesproken tekst");
    expect(replies).toHaveLength(0); // came from the dashboard: no Telegram message
    const b = await inbox.addInboxVideo(Buffer.from("broken"), { name: "b.mp4", origin: "telegram", reply: true, now: NOW });
    const r = await inbox.analyseInbox(b.id, { deps: deps({ frames: async () => { throw new Error("geen beeld in dit bestand"); } }), now: NOW });
    expect(r).toEqual({ failed: "geen beeld in dit bestand" });
    expect(replies[0]).toContain("Kon het niet bekijken");
  });

  it("a link: oEmbed for TikTok, robots.txt respected for other sites, Instagram never fetched", async () => {
    const asked: string[] = [];
    const get: Deps["get"] = async (u) => {
      asked.push(u);
      if (u.startsWith("https://www.tiktok.com/oembed")) return resp(200, JSON.stringify({ title: "How I make $900 per crash video", author_name: "@hustle", thumbnail_url: "https://p16.tiktokcdn.com/t.jpg" }), "application/json");
      if (u === "https://p16.tiktokcdn.com/t.jpg") return resp(200, "img", "image/jpeg");
      if (u === "https://blocked.example/robots.txt") return resp(200, "User-agent: *\nDisallow: /");
      if (u === "https://open.example/robots.txt") return resp(404, "");
      if (u === "https://open.example/post") return resp(200, "<title>Exhibits for lawyers</title><p>We charge $700 per board.</p>");
      return resp(404, "");
    };
    const t = await inbox.addInboxLink("https://www.tiktok.com/@hustle/video/1?is_from_webapp=1", { origin: "dashboard", now: NOW });
    await inbox.analyseInbox(t.id, { deps: deps({ get }), now: NOW });
    expect(prompts.at(-1)!.prompt).toContain("Title: How I make $900 per crash video");
    expect(prompts.at(-1)!.images).toBe(1);
    expect(asked.some((u) => u.includes("tiktok.com/@hustle"))).toBe(false); // the page itself is never fetched

    const blocked = await inbox.addInboxLink("https://blocked.example/post", { origin: "dashboard", now: NOW });
    await inbox.analyseInbox(blocked.id, { deps: deps({ get }), now: NOW });
    expect(asked).not.toContain("https://blocked.example/post");
    expect(prompts.at(-1)!.prompt).toContain("robots.txt van de site verbiedt");

    const open = await inbox.addInboxLink("https://open.example/post", { origin: "dashboard", now: NOW });
    await inbox.analyseInbox(open.id, { deps: deps({ get }), now: NOW });
    expect(prompts.at(-1)!.prompt).toContain("We charge $700 per board.");

    const n = asked.length;
    const ig = await inbox.addInboxLink("https://www.instagram.com/reel/abc/", { origin: "dashboard", now: NOW });
    await inbox.analyseInbox(ig.id, { deps: deps({ get }), now: NOW });
    expect(asked.length).toBe(n);
    expect(prompts.at(-1)!.prompt).toContain("Instagram/Facebook");
  });

  it("Telegram: too big is refused with the way round, a link is queued, the same thing again gets the earlier verdict", async () => {
    const big = await inbox.labFromTelegram({ kind: "video", fileId: "f", name: "v.mp4", mime: "video/mp4", size: 30e6, note: "", tooBig: true }, async () => { throw new Error("must not download"); }, NOW);
    expect(big).toContain("te groot");
    expect(await db.ideaEvidence.count({ where: { kind: "inbox" } })).toBe(0);
    const vid = await inbox.labFromTelegram({ kind: "video", fileId: "f", name: "v.mp4", mime: "video/mp4", size: 1000, note: "kijk", tooBig: false }, async () => Buffer.from("vid"), NOW);
    expect(vid).toMatch(/^📥 Naar het lab/);
    const ack = await inbox.labFromTelegram({ kind: "link", url: "https://example.com/x", note: "" }, async () => Buffer.from(""), NOW);
    expect(ack).toMatch(/^📥 Naar het lab/);
    const row = await db.ideaEvidence.findFirstOrThrow({ where: { kind: "inbox", url: "https://example.com/x" } });
    expect((row.analysis as { reply: boolean }).reply).toBe(true);
    await inbox.analyseInbox(row.id, { deps: deps(), now: NOW });
    const again = await inbox.labFromTelegram({ kind: "link", url: "https://www.example.com/x?utm_source=tt", note: "" }, async () => Buffer.from(""), NOW);
    expect(again).toContain("Dit had het lab al bekeken");
    expect(again).toContain("🔁 Aanpassen");
  });

  it("the dashboard: lab view carries trends and the inbox; the blocks render the verdict and the skipped sources", async () => {
    await lab.runTrendScout({ now: NOW, ai: fakeAi({ trendFetch: trendFetch(), sleep: async () => {} }) });
    const a = await inbox.addInboxLink("https://open.example/a", { origin: "telegram", now: NOW });
    await inbox.analyseInbox(a.id, { deps: deps(), now: NOW });
    await inbox.addInboxLink("https://open.example/b", { origin: "dashboard", note: "later bekijken", now: new Date(NOW.getTime() + 1000) });
    const v = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    expect(v.trends.count).toBeGreaterThan(0);
    expect(v.trends.skipped.map((s: { name: string }) => s.name)).toContain("TikTok Creative Center");
    expect(v.inbox).toHaveLength(2);
    expect(v.inbox[0].status).toBe("pending"); // newest first
    expect(v.evidence.latest.some((e: { kind: string }) => e.kind === "trend" || e.kind === "inbox")).toBe(false);

    const g = globalThis as Record<string, unknown>;
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    // @ts-expect-error plain JS module without types
    const { inboxPanel, trendsPanel } = await import("../src/dashboard/js/ideas.js");
    const text = inboxPanel(v.inbox).textContent as string;
    expect(text).toContain("Stuur het naar het lab");
    expect(text).toContain("🔁 Aanpassen: AI-avatar UGC-advertenties");
    expect(text).toContain("✗ niet te checken: $30k per maand");
    expect(text).toContain("hook: Ik verdiende $30k zonder mijn gezicht");
    expect(text).toContain("⏳ wordt bekeken");
    expect(text).toContain("Jouw notitie: later bekijken");
    const tt = trendsPanel(v.trends).textContent as string;
    expect(tt).toContain(`Trends: ${v.trends.count} in de bank`);
    expect(tt).toContain("Clipwise & Co");
    expect(tt).toContain("TikTok Creative Center: ");
    expect(inboxPanel([]).textContent).toContain("Nog niets gestuurd.");
  });
});
