// Mijn dashboard (Jarne, 16 Dec): the village on the front page. The pure part: dashboard data -> village state
// (what each building looks like, who works there and how, what flies a flag, where the carts ride, day or night).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { villageModel, talksOf, layoutVillage, roadOf, skyAt, moodOf, LOOK, pageOf, HQ_DOOR } from "../src/dashboard/js/villageModel.js";

const now = new Date("2026-12-16T11:00:00Z"); // 12:00 in Prague
const minAgo = (n: number) => new Date(now.getTime() - n * 60_000).toISOString();
const live = (state: string, tone: string, label: string, extra: Record<string, unknown> = {}) => ({ state, tone, label, detail: "", closed: null as string | null, facts: [] as string[], note: null, lastActivityAt: null as string | null, ...extra });
const biz = (id: string, l: ReturnType<typeof live> | null, more: Record<string, unknown> = {}) => ({ id, name: id, kind: "Bedrijf", live: l, revenueToday: 0, revenueMonth: 0, costsMonth: 0, salesMonth: 0, openProblems: 0, agents: [], ...more });

const base = () => ({
  brain: { nodes: [{ id: "brain", status: { state: "live", label: "Werkt", detail: "" } }] },
  overall: { status: "ok", headline: "Alles loopt" },
  businesses: [
    biz("etsy-pod", live("stopped", "off", "Gestopt", { closed: "Gesloten" })),
    biz("kdp-coloring", live("parked", "parked", "Geparkeerd", { closed: "Geparkeerd" })),
    biz("black-box-files", live("paused", "parked", "Gepauzeerd", { closed: "Gepauzeerd" }), { name: "The Black Box Files (YouTube)" }),
    biz("copy-trade", live("running", "live", "Draait")),
    biz("games", live("review", "warn", "In review")),
    biz("apify-store", live("building", "test", "In opbouw"), { name: "Datawinkel (Apify Store)" }),
    biz("crash-explainer", live("problem", "error", "Probleem"), { openProblems: 1 }),
    biz("roadgem", live("earning", "live", "Verdient", { lastActivityAt: minAgo(30) }), { name: "RoamGem", revenueToday: 900, revenueMonth: 12900, salesMonth: 4 }),
    biz("later", live("planned", "planned", "Gepland")),
  ],
  agents: [
    { id: "ceo", name: "CEO", businessId: null, health: "ok", lastRunAt: minAgo(5) },
    { id: "debug", name: "Debug", businessId: null, health: "ok", lastRunAt: minAgo(600) },
    { id: "etsy-pod", name: "Etsy", businessId: "etsy-pod", health: "paused", lastRunAt: minAgo(9000) },
    { id: "copytrade", name: "Copy-trade", businessId: "copy-trade", health: "running", lastRunAt: minAgo(200) },
    { id: "routify", name: "RoamGem", businessId: "roadgem", health: "ok", lastRunAt: minAgo(12) },
    { id: "roamgem-growth", name: "Groei", businessId: "roadgem", health: "paused", lastRunAt: null },
    { id: "crash-explainer", name: "Crash", businessId: "crash-explainer", health: "failing", lastRunAt: minAgo(50), reason: "outreach is 3x mislukt" },
    { id: "games", name: "Games", businessId: "games", health: "waiting", lastRunAt: null },
  ],
  approvals: [
    { id: "a1", title: "Video goedkeuren", businessId: "roadgem", createdAt: minAgo(60) },
    { id: "a2", title: "Budget", businessId: null, agentId: "ceo", createdAt: minAgo(90) },
  ],
  jarneTodo: [
    { business: "games", name: "Games", stopped: false, items: [{ title: "Dien het spel in" }, { title: "Vul de fiscale gegevens in" }] },
    { business: "etsy-pod", name: "Etsy", stopped: true, items: [{ title: "Oud" }] },
  ],
  routify: { items: [{ id: "r1", owner: "jarne", status: "todo", business: "roamgem", title: "Stripe" }, { id: "r2", owner: "jarne", status: "done", business: "roamgem", title: "Klaar" }] },
  problems: [{ taskId: "t1", agentId: "crash-explainer", agentName: "Crash", type: "outreach", state: "needs-you", error: "SMTP", updatedAt: minAgo(120) }],
  money: { revenueToday: 900, revenueMonth: 12900, costsMonth: 4100, netMonth: 8800, costsToday: 120 },
});

const byKey = (m: { buildings: { key: string }[] }, k: string) => m.buildings.find((b) => b.key === k) as Record<string, any>;

describe("village model: each business is a building whose look comes from its derived status", () => {
  it("maps every live state to a look, and an unknown status to an empty plot", () => {
    const d = base();
    d.businesses.push(biz("mystery", null));
    const m = villageModel(d, { now });
    expect(m.buildings.map((b: { key: string }) => b.key).sort()).toEqual(d.businesses.map((b) => b.id).sort());
    expect(byKey(m, "etsy-pod")).toMatchObject({ look: "ruin", district: "edge", closed: "Gesloten", label: "Gestopt" });
    expect(byKey(m, "kdp-coloring")).toMatchObject({ look: "closed", district: "edge", closed: "Geparkeerd" });
    expect(byKey(m, "black-box-files")).toMatchObject({ look: "closed", district: "edge", tag: "The Black Box Files" });
    expect(byKey(m, "copy-trade")).toMatchObject({ look: "open", district: "town", light: "warm" });
    expect(byKey(m, "games")).toMatchObject({ look: "quiet", light: "amber" });
    expect(byKey(m, "apify-store")).toMatchObject({ look: "scaffold", light: "blue", tag: "Datawinkel" });
    expect(byKey(m, "crash-explainer")).toMatchObject({ look: "problem", light: "red", alert: true });
    expect(byKey(m, "roadgem")).toMatchObject({ look: "earning", light: "warm" });
    expect(byKey(m, "later")).toMatchObject({ look: "plot", district: "town" });
    expect(byKey(m, "mystery")).toMatchObject({ look: "plot", label: "Onbekend" });
    for (const s of ["stopped", "parked", "paused", "problem", "earning", "live", "running", "review", "quiet", "building", "planned"]) expect(LOOK[s], s).toBeTruthy();
  });

  it("a business added later appears on its own, with a place in the village", () => {
    const d = base();
    d.businesses.push(biz("brand-new", live("live", "live", "Live"), { name: "Brand New (Shop)" }));
    const m = villageModel(d, { now });
    expect(byKey(m, "brand-new")).toMatchObject({ look: "open", tag: "Brand New", page: { business: "brand-new" } });
    expect(Number.isFinite(byKey(m, "brand-new").x) && Number.isFinite(byKey(m, "brand-new").z)).toBe(true);
  });

  it("sizes a building by what it earned, and sends carts to HQ only from a business that sold today", () => {
    const m = villageModel(base(), { now });
    expect(byKey(m, "roadgem")).toMatchObject({ tier: 3, carts: 1, revenueToday: 900, revenueMonth: 12900 });
    expect(byKey(m, "copy-trade")).toMatchObject({ tier: 1, carts: 0 });
    const d = base();
    d.businesses.find((b) => b.id === "copy-trade")!.revenueMonth = 300;
    d.businesses.find((b) => b.id === "copy-trade")!.revenueToday = 30000;
    const m2 = villageModel(d, { now });
    expect(byKey(m2, "copy-trade")).toMatchObject({ tier: 2, carts: 3 });
    // a stopped business never sends carts, whatever its old numbers say
    d.businesses.find((b) => b.id === "etsy-pod")!.revenueToday = 5000;
    expect(byKey(villageModel(d, { now }), "etsy-pod").carts).toBe(0);
  });

  it("smokes where work happened today: a busy agent, activity today or a sale today; never from a closed building", () => {
    const m = villageModel(base(), { now });
    expect(byKey(m, "roadgem").smoke).toBe(true); // agent ran 12 minutes ago
    expect(byKey(m, "copy-trade").smoke).toBe(true); // agent running now
    expect(byKey(m, "games").smoke).toBe(false);
    expect(byKey(m, "etsy-pod").smoke).toBe(false);
    const d = base();
    d.businesses.find((b) => b.id === "games")!.live!.lastActivityAt = minAgo(180);
    expect(byKey(villageModel(d, { now }), "games").smoke).toBe(true);
    d.businesses.find((b) => b.id === "games")!.live!.lastActivityAt = minAgo(60 * 30); // yesterday
    expect(byKey(villageModel(d, { now }), "games").smoke).toBe(false);
  });

  it("flies a flag over a building that needs Jarne, with the count: decisions, his to-dos and launch steps", () => {
    const m = villageModel(base(), { now });
    expect(byKey(m, "roadgem").flag).toBe(2); // one decision + one open launch step
    expect(byKey(m, "games").flag).toBe(2);
    expect(byKey(m, "etsy-pod").flag).toBe(0); // stopped: its old to-do does not count
    expect(byKey(m, "copy-trade").flag).toBe(0);
    expect(m.hq.flag).toBe(1); // the company-wide decision
  });

  it("pulses where something failed: a problem state, a failing agent or a failed task of the last 24 hours", () => {
    const m = villageModel(base(), { now });
    expect(byKey(m, "crash-explainer")).toMatchObject({ alert: true, pulse: true });
    expect(byKey(m, "roadgem")).toMatchObject({ alert: false, pulse: false });
    const d = base();
    d.problems.push({ taskId: "t2", agentId: "routify", agentName: "RoamGem", type: "seo", state: "retrying", error: "timeout", updatedAt: minAgo(30) });
    expect(byKey(villageModel(d, { now }), "roadgem")).toMatchObject({ alert: false, pulse: true });
    d.problems[1].updatedAt = minAgo(60 * 30);
    expect(byKey(villageModel(d, { now }), "roadgem").pulse).toBe(false);
  });
});

describe("village model: agents are the characters", () => {
  it("reads a mood from health and the last run", () => {
    expect(moodOf({ health: "running" }, now.getTime())).toBe("busy");
    expect(moodOf({ health: "ok", lastRunAt: minAgo(10) }, now.getTime())).toBe("busy");
    expect(moodOf({ health: "ok", lastRunAt: minAgo(300) }, now.getTime())).toBe("idle");
    expect(moodOf({ health: "waiting" }, now.getTime())).toBe("idle");
    expect(moodOf({ health: "paused" }, now.getTime())).toBe("asleep");
    for (const h of ["failing", "blocked", "retrying", "stale"]) expect(moodOf({ health: h }, now.getTime()), h).toBe("alert");
  });

  it("puts each agent at its building, and the company-wide ones at HQ", () => {
    const m = villageModel(base(), { now });
    expect(byKey(m, "roadgem").agents.map((a: { id: string; mood: string }) => [a.id, a.mood])).toEqual([["routify", "busy"], ["roamgem-growth", "asleep"]]);
    expect(byKey(m, "crash-explainer").agents[0]).toMatchObject({ mood: "alert", reason: "outreach is 3x mislukt" });
    expect(byKey(m, "etsy-pod").agents[0]).toMatchObject({ mood: "asleep" });
    expect(m.hq.crew.map((a: { id: string; mood: string }) => [a.id, a.mood])).toEqual([["ceo", "busy"], ["debug", "idle"]]);
  });
});

describe("village model: HQ and the three Vandaag numbers", () => {
  it("HQ carries the company state and the counts behind the three chips", () => {
    const m = villageModel(base(), { now });
    expect(m.hq).toMatchObject({ label: "Werkt", light: "warm" });
    expect(m.stats).toMatchObject({ revenueToday: 900, revenueMonth: 12900, netMonth: 8800, waiting: 5, wrong: 1 });
  });
  it("survives an almost empty dashboard", () => {
    const m = villageModel({ businesses: [], agents: [] }, { now });
    expect(m.buildings).toEqual([]);
    expect(m.hq.crew).toEqual([]);
    expect(m.stats).toMatchObject({ revenueToday: 0, waiting: 0, wrong: 0 });
    expect(villageModel(null, { now }).buildings).toEqual([]);
  });
});

describe("village model: where a tap on a building leads", () => {
  it("opens the page of a business that has one, else its business page", () => {
    expect(pageOf("roadgem")).toEqual({ section: "routify" });
    expect(pageOf("crash-explainer")).toEqual({ section: "crash" });
    expect(pageOf("something-new")).toEqual({ business: "something-new" });
    // every page it names exists in index.html
    const html = readFileSync(path.resolve("src/dashboard/index.html"), "utf8");
    for (const id of ["roadgem", "crash-explainer", "apify-store", "copy-trade", "beleggen", "games", "clipping", "cartoon-content", "black-box-files", "whatif"]) {
      const p = pageOf(id);
      expect(p.section, id).toBeTruthy();
      expect(html.includes(`id="section-${p.section}"`), `${id} -> ${p.section}`).toBe(true);
    }
  });
});

describe("village layout", () => {
  const many = (active: number, closed: number) => [
    ...Array.from({ length: active }, (_, i) => ({ key: `a${i}`, district: "town", revenueMonth: i === 3 ? 500 : 0, agents: [] })),
    ...Array.from({ length: closed }, (_, i) => ({ key: `c${i}`, district: "edge", revenueMonth: 0, agents: [] })),
  ];
  it.each([[0, 0], [1, 0], [6, 2], [10, 5], [14, 9], [30, 12]])("gives %i open and %i closed buildings room: none on HQ, none on each other, all on the island", (a, c) => {
    const L = layoutVillage(many(a, c));
    const pts = Object.values(L.at) as { x: number; z: number }[];
    expect(pts.length).toBe(a + c);
    for (const p of pts) {
      expect(Math.hypot(p.x, p.z)).toBeGreaterThanOrEqual(1.2);
      expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(L.radius - 0.5);
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) expect(Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z), `${i} and ${j}`).toBeGreaterThanOrEqual(0.95);
  });
  it("keeps the town near HQ and the closed ones on the edge, further out than any open building beside the first ring", () => {
    const L = layoutVillage(many(5, 4));
    const r = (k: string) => Math.hypot(L.at[k].x, L.at[k].z);
    const town = [0, 1, 2, 3, 4].map((i) => r(`a${i}`)), edge = [0, 1, 2, 3].map((i) => r(`c${i}`));
    expect(Math.max(...town)).toBeLessThan(Math.min(...edge));
    // closed buildings sit at the back (away from the viewer, z < 0)
    for (const i of [0, 1, 2, 3]) expect(L.at[`c${i}`].z).toBeLessThan(0);
  });
  it.each([[6, 2], [10, 5], [14, 9], [30, 12]])("leads a road from each of %i open and %i closed buildings to HQ's door, never across another plot", (a, c) => {
    const L = layoutVillage(many(a, c));
    for (const [k, place] of Object.entries(L.at) as [string, { x: number; z: number; ring: number }][]) {
      const road: number[][] = roadOf(place);
      expect(road[0]).toEqual([place.x, place.z]);
      expect(Math.hypot(road.at(-1)![0], road.at(-1)![1])).toBeCloseTo(HQ_DOOR, 2);
      for (let i = 1; i < road.length; i++) {
        expect(Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]), `${k} step ${i}`).toBeLessThan(1.3);
        // every step, and its middle, stays clear of the other plots
        for (const [o, q] of Object.entries(L.at) as [string, { x: number; z: number }][]) {
          if (o === k) continue;
          const mid = [(road[i][0] + road[i - 1][0]) / 2, (road[i][1] + road[i - 1][1]) / 2];
          for (const p of [road[i], mid]) expect(Math.hypot(p[0] - q.x, p[1] - q.z), `${k} near ${o}`).toBeGreaterThanOrEqual(0.5);
        }
      }
    }
  });
  it("is stable: the same businesses get the same places, whatever order the numbers of the day put them in", () => {
    const a = layoutVillage(many(8, 3));
    const b = layoutVillage(many(8, 3));
    expect(a).toEqual(b);
  });
});

describe("day and night by Prague time", () => {
  it("is night at 23:00 and 04:00, day at noon, dusk around sunset", () => {
    expect(skyAt(new Date("2026-12-16T22:00:00Z"))).toMatchObject({ phase: "night", light: 0 });
    expect(skyAt(new Date("2026-12-16T03:00:00Z"))).toMatchObject({ phase: "night" });
    expect(skyAt(new Date("2026-12-16T11:00:00Z"))).toMatchObject({ phase: "day", light: 1 });
    expect(skyAt(new Date("2026-12-16T15:10:00Z")).phase).toBe("dusk"); // 16:10 in Prague, the sun sets around 16:00 in December
    expect(skyAt(new Date("2026-06-21T15:10:00Z")).phase).toBe("day"); // 17:10 in June
    expect(skyAt(new Date("2026-06-21T19:20:00Z")).phase).toBe("dusk"); // 21:20 in June
    expect(skyAt(new Date("2026-06-21T03:00:00Z")).phase).toBe("dawn"); // 05:00 in June
  });
  it("light rises and falls smoothly between 0 and 1", () => {
    let prev = skyAt(new Date("2026-12-16T00:00:00Z")).light;
    for (let m = 10; m < 24 * 60; m += 10) {
      const s = skyAt(new Date(Date.UTC(2026, 11, 16, 0, m)));
      expect(s.light).toBeGreaterThanOrEqual(0);
      expect(s.light).toBeLessThanOrEqual(1);
      expect(Math.abs(s.light - prev)).toBeLessThan(0.2);
      prev = s.light;
    }
  });
});

describe("Overleg in the village: agents that talk stand together", () => {
  const thread = (threadId: string, kind: string, participants: string[], mins: number, more: Record<string, unknown> = {}) => ({ threadId, topic: `Onderwerp ${threadId}`, kind, participants, lastMessage: { author: participants[0], text: "Wat denken jullie?", at: minAgo(mins) }, at: minAgo(mins), ...more });
  it("turns a live thread into a scene: who, where, who speaks and a short topic", () => {
    const m = villageModel(base(), { now, overleg: [thread("t1", "question", ["routify", "copytrade"], 4, { topic: "Welke titel werkt het best voor de nieuwe landingspagina van RoamGem deze week?" })] });
    expect(m.talks).toHaveLength(1);
    expect(m.talks[0]).toMatchObject({ threadId: "t1", kind: "question", spot: "roadgem", speaker: "routify", members: ["routify", "copytrade"], label: "Vraag" });
    expect(m.talks[0].topic.length).toBeLessThanOrEqual(42);
    expect(m.talks[0].topic.endsWith("…")).toBe(true);
  });
  it("gathers a decision and a pitch at HQ; the presenter of a pitch is who spoke last", () => {
    const m = villageModel(base(), { now, overleg: [thread("d", "decision", ["ceo", "routify", "copytrade"], 3), thread("p", "pitch", ["debug", "games", "crash-explainer"], 5, { lastMessage: { author: "games", text: "Mijn idee", at: minAgo(5) } })] });
    expect(m.talks.map((t: { threadId: string; spot: string; label: string }) => [t.threadId, t.spot, t.label])).toEqual([["d", "hq", "CEO beslist"], ["p", "hq", "Pitch"]]);
    expect(m.talks[1].speaker).toBe("games");
  });
  it("an agent stands in one conversation at a time: the decision first, then the newest; paused and unknown agents stay out", () => {
    const m = villageModel(base(), { now, overleg: [
      thread("old", "share", ["routify", "games"], 50),
      thread("new", "debate", ["routify", "copytrade", "etsy-pod", "ghost"], 2),
      thread("dec", "decision", ["ceo", "debug"], 30),
      thread("left", "share", ["games", "copytrade"], 10),
    ] });
    expect(m.talks.map((t: { threadId: string }) => t.threadId)).toEqual(["dec", "new"]);
    expect(m.talks[1].members).toEqual(["routify", "copytrade"]); // etsy-pod sleeps, ghost does not exist
    // games and copytrade: copytrade is taken, so "left" has one free member and is not staged
  });
  it("drops old threads, keeps at most four scenes and survives a missing or broken list", () => {
    expect(villageModel(base(), { now, overleg: [thread("stale", "share", ["routify", "copytrade"], 60 * 7)] }).talks).toEqual([]);
    expect(villageModel(base(), { now }).talks).toEqual([]);
    expect(villageModel(base(), { now, overleg: { error: "not found" } }).talks).toEqual([]);
    expect(talksOf([null, { threadId: "x" }, thread("ok", "share", ["ceo", "debug"], 1)], base().agents, now.getTime()).map((t: { threadId: string }) => t.threadId)).toEqual(["ok"]);
    const d = base();
    for (let i = 0; i < 12; i++) d.agents.push({ id: `x${i}`, name: `X${i}`, businessId: null, health: "ok", lastRunAt: minAgo(5) });
    const lots = Array.from({ length: 6 }, (_, i) => thread(`t${i}`, "share", [`x${i * 2}`, `x${i * 2 + 1}`], i + 1));
    expect(villageModel(d, { now, overleg: lots }).talks).toHaveLength(4);
  });
});

describe("the village is the front page, and stays cheap", () => {
  const dir = path.resolve("src/dashboard");
  const read = (f: string) => readFileSync(path.join(dir, f), "utf8");
  it("sits on the start page above Vandaag's three blocks; the start page is still #today", () => {
    const html = read("index.html");
    const start = html.slice(html.indexOf('id="section-today"'), html.indexOf("</section>", html.indexOf('id="section-today"')));
    expect(start.indexOf('id="village"')).toBeGreaterThan(0);
    expect(start.indexOf('id="today"')).toBeGreaterThan(start.indexOf('id="village"'));
    expect(html).toMatch(/<section id="section-today" class="section">/); // the one section not hidden at load
    expect(html).toContain('id="section-map"'); // Het brein keeps its own page
    const app = read("app.js");
    expect(app).toContain("renderVillage(d)");
    expect(app).toMatch(/exists\(saved\) \? saved : "today"/);
    // the three numbers jump to Vandaag's blocks, which keep their ids
    for (const id of ["today-money-h", "today-wait-h", "today-wrong-h"]) { expect(read("js/village.js")).toContain(id); expect(read("js/today.js")).toContain(id); }
  });
  it("loads three.js from the dashboard's own files, only when the village starts, and never writes HTML from data", () => {
    const shell = read("js/village.js"), scene = read("js/village3d.js");
    expect(shell).toContain('import("../vendor/three.min.js")');
    expect(shell).not.toMatch(/^import .*three/m);
    expect(read("index.html")).not.toMatch(/three(\.min|\.module|@)/i);
    expect(readFileSync(path.join(dir, "vendor/three.min.js")).length).toBeGreaterThan(100_000);
    for (const src of [shell, scene, read("js/villageModel.js")]) {
      expect(src).not.toMatch(/innerHTML|insertAdjacentHTML|outerHTML|document\.write/);
      expect(src).not.toMatch(/https?:\/\//);
    }
    // what the vendored build exports is all the scene may use
    const exported = new Set(readFileSync(path.join(dir, "vendor/three.min.js"), "utf8").match(/export\{([^}]*)\}/)![1].split(",").map((e) => e.split(" as ").pop()!.trim()));
    for (const m of scene.matchAll(/\bT\.([A-Z][A-Za-z0-9]+)/g)) expect(exported.has(m[1]), `three export ${m[1]}`).toBe(true);
  });
  it("has a flat map for reduced motion or no WebGL, pauses out of sight, and keeps the moving parts instanced", () => {
    const shell = read("js/village.js"), scene = read("js/village3d.js");
    expect(shell).toMatch(/prefers-reduced-motion/);
    expect(shell).toMatch(/canWebGL\(\)/);
    expect(scene).toMatch(/IntersectionObserver/);
    expect(scene).toMatch(/document\.hidden/);
    expect(scene).toMatch(/setAnimationLoop\(on \? loop : null\)/);
    expect(scene).toMatch(/setPixelRatio\(Math\.min\(window\.devicePixelRatio \|\| 1, 2\)\)/);
    // one mesh per kind of thing: no mesh is created per building or per agent
    expect((scene.match(/new T\.Mesh\(/g) ?? []).length).toBeLessThanOrEqual(4);
    expect((scene.match(/\binst\(/g) ?? []).length).toBeLessThanOrEqual(13);
    expect(scene).not.toMatch(/castShadow|shadowMap/);
  });
  it("asks for the conversations and carries on without them", () => {
    const shell = read("js/village.js");
    expect(shell).toContain('api("/api/overleg/live")');
    expect(shell).toMatch(/\.catch\(\(\) => \{ overleg = null;/);
    expect(shell).toContain('openSection("overleg")');
  });
});

// Village polish (16 Dec): bubbles never over HQ's tower or each other; on a phone at most 2 at HQ plus a count chip;
// the flat map's name tags do not overlap (lower ones nudged or hidden, what needs Jarne always stays).
describe("village screen layout: bubbles and name tags do not overlap", async () => {
  type Placed = { id: string; x: number; y: number; hidden: boolean };
  type Tagged = { id: string; dy: number; hidden: boolean };
  // @ts-expect-error plain JS module without types
  const M = await import("../src/dashboard/js/villageModel.js");
  const placeBubbles = M.placeBubbles as (l: unknown[], o: Record<string, unknown>) => { placed: Placed[]; more: { count: number; ids: string[]; x: number; y: number } | null };
  const declutterTags = M.declutterTags as (l: unknown[], o: Record<string, unknown>) => Tagged[];
  type R = { x: number; y: number; w: number; h: number };
  // a bubble's (x, y) is its bottom centre; a tag's is its centre
  const bubbleBox = (b: R) => [b.x - b.w / 2, b.y - b.h, b.x + b.w / 2, b.y];
  const hit = (a: number[], b: number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const tower = { x0: 170, y0: 300, x1: 220, y1: 420 };
  const T = (id: string, hq = true, x = 195, y = 330) => ({ id, x, y, w: 130, h: 40, hq });

  it("fans HQ's bubbles out beside the tower, never over it or each other (desktop: all shown)", () => {
    const r = placeBubbles([T("a"), T("b"), T("c"), T("d", false, 200, 360)], { W: 1440, H: 900, top: 80, tower, phone: false });
    expect(r.more).toBeNull();
    const shown = r.placed.filter((p) => !p.hidden);
    expect(shown).toHaveLength(4);
    const boxes = shown.map((p) => bubbleBox({ ...p, w: 130, h: 40 }));
    for (const b of boxes) expect(hit(b, [tower.x0, tower.y0, tower.x1, tower.y1])).toBe(false);
    for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) expect(hit(boxes[i], boxes[j])).toBe(false);
    for (const p of shown) expect(p.y - 40).toBeGreaterThanOrEqual(80); // below the title strip
  });

  it("on a phone shows at most 2 at HQ and a count chip for the rest; stays on screen", () => {
    const r = placeBubbles([T("a"), T("b"), T("c"), T("e")], { W: 390, H: 700, top: 80, tower, phone: true });
    expect(r.placed.filter((p) => !p.hidden).map((p) => p.id)).toEqual(["a", "b"]);
    expect(r.more).toMatchObject({ count: 2, ids: ["c", "e"] });
    for (const p of r.placed.filter((x) => !x.hidden)) { expect(p.x - 65).toBeGreaterThanOrEqual(0); expect(p.x + 65).toBeLessThanOrEqual(390); }
    const chip = r.more!;
    expect(hit([chip.x - 20, chip.y - 12, chip.x + 20, chip.y + 12], [tower.x0, tower.y0, tower.x1, tower.y1])).toBe(false);
    expect(placeBubbles([T("a"), T("b")], { W: 390, H: 700, top: 80, tower, phone: true }).more).toBeNull();
  });

  it("without a tower (flat map off-screen) it only keeps bubbles apart", () => {
    const r = placeBubbles([T("a", false), T("b", false)], { W: 800, H: 600, top: 0, tower: null, phone: false });
    const [a, b] = r.placed.map((p) => bubbleBox({ ...p, w: 130, h: 40 }));
    expect(hit(a, b)).toBe(false);
  });

  it("flat tags: overlapping ones are nudged, else the lower priority one is hidden; flagged ones always stay", () => {
    const tags = [
      { id: "hq", x: 200, y: 300, w: 80, h: 20, pr: 50, keep: true },
      { id: "flag", x: 210, y: 305, w: 90, h: 20, pr: 33, keep: true },
      { id: "low", x: 205, y: 302, w: 90, h: 20, pr: 5, keep: false },
      { id: "far", x: 20, y: 20, w: 40, h: 20, pr: 1, keep: false },
    ];
    const r = Object.fromEntries(declutterTags(tags, { H: 600 }).map((t) => [t.id, t]));
    expect(r.far).toMatchObject({ hidden: false, dy: 0 });
    expect(r.hq.hidden).toBe(false);
    expect(r.flag.hidden).toBe(false);
    const box = (id: string) => { const t = tags.find((x) => x.id === id)!; const y = t.y + r[id].dy; return [t.x - t.w / 2, y - t.h / 2, t.x + t.w / 2, y + t.h / 2]; };
    expect(hit(box("hq"), box("flag"))).toBe(false);
    if (!r.low.hidden) { expect(hit(box("low"), box("hq"))).toBe(false); expect(hit(box("low"), box("flag"))).toBe(false); }
    // a crowded centre: every shown tag is free, the kept ones are all shown
    const crowd = Array.from({ length: 12 }, (_, i) => ({ id: `t${i}`, x: 195 + (i % 3) * 10, y: 300 + (i % 4) * 4, w: 90, h: 20, pr: i, keep: i === 0 }));
    const out = declutterTags(crowd, { H: 600 });
    const shown = out.filter((t) => !t.hidden).map((t) => { const c = crowd.find((x) => x.id === t.id)!; return [c.x - 45, c.y + t.dy - 10, c.x + 45, c.y + t.dy + 10]; });
    for (let i = 0; i < shown.length; i++) for (let j = 0; j < i; j++) expect(hit(shown[i], shown[j])).toBe(false);
    expect(out.find((t) => t.id === "t0")?.hidden).toBe(false);
  });
});
