// The "Vandaag" start page and the shorter menu (Jarne, 16 Dec: a cockpit, not an archive). Pure parts: which business a
// lesson or decision belongs to, the three blocks of Vandaag (money signals, what waits on Jarne, what went wrong), the
// menu grouping (every section stays reachable, a new one lands in Meer on its own) and hiding stopped/parked items.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BUSINESSES } from "../src/businesses.js";
import { approvalBusiness, knowledgeBusiness } from "../src/lib/today.js";
import { launchView } from "../src/routifyLaunch.js";
// @ts-expect-error plain JS module without types
import { moneySignals, waitingFor, wentWrong, splitKnowledge, stoppedIds } from "../src/dashboard/js/todayModel.js";
// @ts-expect-error plain JS module without types
import { menuModel, groupOf, TOP } from "../src/dashboard/js/menu.js";

const agentBiz = new Map<string, string | null>([["etsy-pod", "etsy-pod"], ["marketing", null], ["crash-explainer", "crash-explainer"]]);

describe("which business a lesson or decision belongs to", () => {
  it("uses the agent's business, else a tag that names a business", () => {
    expect(knowledgeBusiness({ agentId: "etsy-pod", tags: [] }, agentBiz)).toBe("etsy-pod");
    expect(knowledgeBusiness({ agentId: "marketing", tags: ["marketing", "etsy-pod", "seo"] }, agentBiz)).toBe("etsy-pod");
    expect(knowledgeBusiness({ agentId: "marketing", tags: ["etsy", "stats"] }, agentBiz)).toBe("etsy-pod");
    expect(knowledgeBusiness({ agentId: "marketing", tags: ["marketing"] }, agentBiz)).toBeNull();
    expect(knowledgeBusiness({ agentId: "ceo", tags: [] }, agentBiz)).toBeNull();
  });
  it("reads a decision's business from its payload first, then from its agent", () => {
    expect(approvalBusiness({ agentId: "marketing", payload: { business: "etsy-pod" } }, agentBiz)).toBe("etsy-pod");
    expect(approvalBusiness({ agentId: "marketing", payload: { business: "nope" } }, agentBiz)).toBeNull();
    expect(approvalBusiness({ agentId: "crash-explainer", payload: {} }, agentBiz)).toBe("crash-explainer");
  });
});

describe("Mijn to-do: RoamGem launch items of a stopped business fold away", () => {
  it("maps every to-do group that is a business, not only Etsy and eBay", () => {
    const sticks = BUSINESSES.find((b) => b.id === "cartoon-content")!;
    const before = sticks.status;
    sticks.status = "parked";
    try {
      const v = launchView(null, {});
      const yt = v.items.filter((i) => i.business === "sticks");
      expect(yt.length).toBeGreaterThan(0);
      expect(yt.every((i) => i.stopped)).toBe(true);
      expect(v.items.filter((i) => i.business === "roamgem").every((i) => !i.stopped)).toBe(true);
    } finally {
      sticks.status = before;
    }
  });
});

const now = new Date("2026-12-16T12:00:00Z").getTime();
const hoursAgo = (n: number) => new Date(now - n * 3600_000).toISOString();
const biz = (id: string, name: string, status = "active", extra = {}) => ({ id, name, status, stage: status === "active" ? "live" : status, revenueMonth: 0, salesMonth: 0, ...extra });
const D = () => ({
  money: { revenueToday: 1200, revenueMonth: 5600, costsToday: 80, costsMonth: 2100, netMonth: 3500 },
  businesses: [
    biz("etsy-pod", "Etsy-winkel", "stopped"),
    biz("crash-explainer", "Crash Explainer"),
    biz("roadgem", "RoamGem", "active", { revenueMonth: 1797 }),
    biz("apify-store", "Datawinkel (Apify Store)"),
    biz("cartoon-content", "The Sticks (YouTube)"),
    biz("black-box-files", "The Black Box Files (YouTube)", "active", { stage: "paused" }),
    biz("kdp-coloring", "Kleurboeken", "parked"),
    biz("brand-new", "Brand New", "active", { revenueMonth: 4500, salesMonth: 3 }),
  ],
  agents: [
    { id: "etsy-pod", businessId: "etsy-pod" },
    { id: "crash-explainer", businessId: "crash-explainer" },
    { id: "routify", businessId: "roadgem" },
    { id: "ceo", businessId: null },
  ],
  routify: { stats: { users: { total: 40, last7d: 6 }, trips: { total: 90, last7d: 14 }, plus: 2, affiliateClicks: { last7d: 3, byPartner: {} }, community: { pending: 0, approved: 0 } }, items: [
    { id: "j-a", owner: "jarne", status: "todo", title: "RoamGem stap", stopped: null },
    { id: "j-b", owner: "jarne", status: "todo", title: "Etsy stap", stopped: "Gestopt" },
    { id: "j-c", owner: "jarne", status: "done", title: "Klaar", stopped: null },
    { id: "j-d", owner: "claude", status: "todo", title: "Claude bouwt", stopped: null },
  ] },
  jarneTodo: [
    { business: "crash-explainer", name: "Crash Explainer", stopped: null, items: [{ title: "Mailbox koppelen", section: "crash" }] },
    { business: "etsy-pod", name: "Etsy-winkel", stopped: "Etsy-winkel: stopped", items: [{ title: "Etsy iets" }] },
  ],
  approvals: [
    { id: "a1", agentId: "marketing", businessId: "etsy-pod", title: "Etsy-post", createdAt: hoursAgo(30), amountCents: null },
    { id: "a2", agentId: "crash-explainer", businessId: "crash-explainer", title: "Mail goedkeuren", createdAt: hoursAgo(20), amountCents: null },
    { id: "a3", agentId: "ceo", businessId: null, title: "Uitgave €40", createdAt: hoursAgo(2), amountCents: 4000, currency: "EUR" },
  ],
  problems: [
    { taskId: "t1", agentId: "crash-explainer", agentName: "Crash Explainer", type: "send", state: "retrying", error: "SMTP 421", updatedAt: hoursAgo(1) },
    { taskId: "t2", agentId: "ceo", agentName: "CEO", type: "briefing", state: "needs-you", error: "boom", updatedAt: hoursAgo(5) },
    { taskId: "t3", agentId: "ceo", agentName: "CEO", type: "old", state: "needs-you", error: "old", updatedAt: hoursAgo(50) },
    { taskId: "t4", agentId: "etsy-pod", agentName: "Etsy", type: "sync", state: "needs-you", error: "401", updatedAt: hoursAgo(2) },
  ],
  knowledge: [
    { id: "k1", businessId: "etsy-pod", title: "Mokken verkopen" },
    { id: "k2", businessId: null, title: "Algemeen" },
    { id: "k3", businessId: "roadgem", title: "RoamGem les" },
  ],
});
const FIG = {
  crash: { sent7d: 42, sentTotal: 310, replies: 3, orders: 1, paidOrders: 1 },
  datawinkel: { live: 2, actors: 3, users30d: 14, runs: 1234 },
  youtube: { at: hoursAgo(3), channels: [
    { business: "the-sticks", title: "The Sticks", week: 1520 },
    { business: "black-box-files", title: "tbbf", week: 80 },
    { business: null, title: "Iets anders", week: 5 },
  ] },
};

describe("Vandaag: money signals", () => {
  it("gives one line per active business with its leading numbers and its page", () => {
    const s = moneySignals(D(), FIG);
    const by = Object.fromEntries(s.map((x: { key: string }) => [x.key, x]));
    expect(by["crash-explainer"]).toMatchObject({ section: "crash" });
    expect(by["crash-explainer"].line).toMatch(/42 mails/);
    expect(by["crash-explainer"].line).toMatch(/3 antwoorden/);
    expect(by["crash-explainer"].line).toMatch(/1 bestelling/);
    expect(by.roadgem).toMatchObject({ section: "routify" });
    expect(by.roadgem.line).toMatch(/6 nieuwe (echte )?gebruikers/);
    expect(by.roadgem.line).toMatch(/14 trips/);
    expect(by.roadgem.line).toMatch(/2 Plus/);
    expect(by["apify-store"]).toMatchObject({ section: "apify" });
    expect(by["apify-store"].line).toMatch(/14 gebruikers/);
    expect(by["apify-store"].line).toMatch(/1\.234 runs/);
    // YouTube: one line per channel (a paused channel still has views); a channel of no business is left out
    expect(by["yt:the-sticks"]).toMatchObject({ section: "youtube", label: "The Sticks" });
    expect(by["yt:the-sticks"].line).toMatch(/1\.520 weergaven/);
    expect(by["yt:black-box-files"].line).toMatch(/80 weergaven/);
    expect(Object.keys(by).filter((k) => k.startsWith("yt:"))).toHaveLength(2);
    // 21 Dec: the business's name, not the channel's raw title ("whatif", "roamgem")
    expect(by["yt:black-box-files"].label).toBe("The Black Box Files");
    // a business added later that earns shows with its revenue, without hand edits
    expect(by["brand-new"]).toMatchObject({ section: "businesses" });
    expect(by["brand-new"].line).toMatch(/€45,00/);
    // nothing of a stopped business, never undefined or NaN
    expect(by["etsy-pod"]).toBeUndefined();
    for (const x of s) expect(`${x.label} ${x.line}`).not.toMatch(/undefined|NaN|null/);
  });
  it("says so plainly when the numbers are missing", () => {
    const d = D();
    d.routify.stats = null as never;
    const s = moneySignals(d, null);
    const by = Object.fromEntries(s.map((x: { key: string }) => [x.key, x]));
    expect(by["crash-explainer"].line).toMatch(/laden/i);
    expect(by.roadgem.line).toMatch(/nog geen cijfers/i);
    for (const x of s) expect(`${x.label} ${x.line}`).not.toMatch(/undefined|NaN/);
  });
});

describe("Vandaag: what waits on Jarne", () => {
  it("puts decisions first (money first), then to-dos, only of active businesses, at most 5", () => {
    const w = waitingFor(D());
    expect(w.map((x: { title: string }) => x.title)).toEqual(["Uitgave €40", "Mail goedkeuren", "Mailbox koppelen", "RoamGem stap"]);
    expect(w[0]).toMatchObject({ kind: "decision", section: "decisions", target: "dec-a3" });
    expect(w[2]).toMatchObject({ kind: "todo", section: "crash" });
    expect(w[3]).toMatchObject({ kind: "todo", section: "routify" });
    const many = D();
    many.jarneTodo[0].items = Array.from({ length: 9 }, (_, i) => ({ title: `stap ${i}`, section: "crash" }));
    expect(waitingFor(many)).toHaveLength(5);
  });
});

describe("Vandaag: what went wrong", () => {
  it("shows failed tasks of the last 24 hours, needs-you first, without stopped businesses", () => {
    const r = wentWrong(D(), now);
    expect(r.items.map((x: { key: string }) => x.key)).toEqual(["t2", "t1"]);
    expect(r.total).toBe(2);
    expect(r.items[0].section).toBe("problems");
  });
});

describe("hiding what belongs to stopped or parked businesses", () => {
  it("knows the stopped and parked businesses from the data", () => {
    expect([...stoppedIds(D())].sort()).toEqual(["etsy-pod", "kdp-coloring"]);
  });
  it("splits the shared brain's lessons", () => {
    const k = splitKnowledge(D());
    expect(k.active.map((x: { id: string }) => x.id)).toEqual(["k2", "k3"]);
    expect(k.inactive.map((x: { id: string }) => x.id)).toEqual(["k1"]);
  });
});

describe("menu: about 8 top items, every section reachable", () => {
  const html = readFileSync(path.resolve("src/dashboard/index.html"), "utf8");
  const ids = [...html.matchAll(/id="section-([a-z0-9-]+)"/g)].map((m) => m[1]);

  it("has the agreed top items", () => {
    const m = menuModel(ids);
    expect(m.map((g: { label: string }) => g.label)).toEqual(["Mijn dashboard", "Praat met de CEO", "Tweede brein", "Crash Explainer", "RoamGem", "Video's", "Proeven", "Meer"]);
    // Jarne, 22 Dec: the CEO conversation sits right after his dashboard
    expect(TOP).toBe(8);
    // Jarne, 16 Dec: the front page is "Mijn dashboard"; it stays #today, so every link keeps working
    expect(m[0]).toMatchObject({ id: "today", items: [{ section: "today", label: "Mijn dashboard" }] });
    expect(m[0].short.length).toBeLessThanOrEqual(9); // fits the phone's tab bar
  });
  it("reaches every section of index.html exactly once as a page", () => {
    const m = menuModel(ids);
    const pages = m.flatMap((g: { items: { section: string; target?: string }[] }) => g.items.filter((i) => i.section && !i.target).map((i) => i.section));
    expect([...pages].sort()).toEqual([...ids].sort());
    expect(ids).toContain("today");
  });
  it("groups the video pages and the experiments", () => {
    const m = menuModel(ids);
    expect(["videos", "youtube"].map((s) => groupOf(m, s))).toEqual(["video", "video"]);
    expect(["plotflight", "invest", "games", "apify", "ideas"].map((s) => groupOf(m, s))).toEqual(Array(5).fill("proeven"));
    // 31 Dec: pages of stopped businesses sit under Archief in Meer
    expect(["clips", "copytrade", "map", "overview", "businesses", "agents", "calendar", "telegram", "docs", "todo", "aivis", "handbook", "marketing", "decisions"].every((s) => groupOf(m, s) === "more")).toBe(true);
    expect(groupOf(m, "today")).toBe("today");
  });
  it("puts a section added later in Meer, with the label it is given", () => {
    const m = menuModel([...ids, "brand-new"], (id: string) => (id === "brand-new" ? "Brand New" : undefined));
    const more = m.find((g: { id: string }) => g.id === "more");
    expect(more.items).toContainEqual({ section: "brand-new", label: "Brand New" });
  });
  it("keeps the Telegram #hash links working", () => {
    for (const s of ["decisions", "todo", "problems", "videos", "clips", "crash", "routify", "copytrade"]) expect(ids, s).toContain(s);
  });
});
