// Experiment without asking (Jarne, 22 Dec), against a real PostgreSQL (skipped without TEST_DATABASE_URL): the levers
// the code really carries out (a Crash Explainer subject/copy A/B in the drafting, an upload-hour shift in the YouTube
// slot planning), the ones it cannot ("handmatige hefboom nodig" on the Verbeterlijst until a work block applies it),
// the weekly overview API, and Bing's numbers in the SEO check and the CEO's briefing (never the key).
import express from "express";
import type { AddressInfo } from "node:net";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const NOW = new Date("2026-12-22T10:00:00Z");
const okMx = async () => [{ exchange: "mx.test", priority: 10 }];

const pages: Record<string, string> = {
  "https://overpass-api.de/api/interpreter": JSON.stringify({ elements: [
    { tags: { name: "Smith Injury Law", website: "https://www.smithinjury.com", "addr:city": "Austin" } },
    { tags: { name: "Personal Lawyers", website: "https://jonesaccident.com" } },
  ] }),
  "https://www.smithinjury.com/robots.txt": "User-agent: *\nDisallow: /wp-admin",
  "https://www.smithinjury.com/": "Car accident and personal injury lawyers. Email intake@smithinjury.com",
  "https://jonesaccident.com/": "Truck accident attorneys. Call us.",
  "https://jonesaccident.com/contact": "Write to info@jonesaccident.com",
};
const crawl = { fetchText: async (u: string) => (u in pages ? { ok: true, status: 200, text: pages[u] } : { ok: false, status: 404, text: "" }), sleep: async () => undefined };

describe.skipIf(!url)("experiment levers (DB)", async () => {
  const { db, getSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const L = await import("../src/lib/learningLoop.js");
  const { armOf } = await import("../src/lib/experiments.js");
  const { slotsNow } = await import("../src/agents/youtubeUpload.js");
  const S = await import("../src/agents/selfImprove.js");
  const M = await import("../src/agents/siteMarketing.js");
  const { learningRoutes } = await import("../src/learningRoutes.js");
  const { formatBriefing } = await import("../src/agents/ceo.js");
  const { bingKeyOf } = await import("../src/lib/bingWebmaster.js");

  const AGENTS = ["crash-explainer", "yt-whatif", "debug", "mkt-roadgem"];
  const reset = async () => {
    await db.crashEmail.deleteMany(); await db.crashLead.deleteMany(); await db.crashCheckedSite.deleteMany();
    await db.learnExperiment.deleteMany({ where: { agentId: { in: AGENTS } } });
    await db.improveItem.deleteMany({ where: { key: { startsWith: "lever:" } } });
    await db.setting.deleteMany({ where: { key: { in: [ce.SETTINGS_KEY, bingKeyOf("roamgem.com")] } } });
  };
  beforeEach(reset);
  afterAll(reset);

  const own = (agentId: string, data: Record<string, unknown>) => db.learnExperiment.create({ data: {
    agentId, title: "t", hypothesis: "h", action: "a", metric: "m", status: "running", autonomous: true, startedAt: NOW, measureAfter: new Date(NOW.getTime() + 7 * 86_400_000), ...data,
  } });

  it("a subject-line test splits the new leads: the test arm gets the variant line, every e-mail records its arm, the checks stay", async () => {
    await ce.gatherLeads({ states: ["TX"], deps: crawl });
    const leads = await db.crashLead.findMany();
    expect(leads).toHaveLength(2);
    // An experiment id that puts one lead in each arm (the arm is a stable hash of experiment + lead).
    let id = "";
    for (let n = 0; n < 64 && !id; n++) { const c = `exp-subj-${n}`; if (new Set(leads.map((l) => armOf(c, l.id))).size === 2) id = c; }
    expect(id).not.toBe("");
    await own("crash-explainer", { id, lever: "mail_subject", variants: ["<state> truck cases"], execution: "auto" });
    const prompts: { prompt: string }[] = [];
    await ce.draftEmails({ mx: okMx, ask: async (o) => { prompts.push(o); return { subject: "Austin truck cases", body: "Hello team,\n\nA short note." }; } });
    const mails = await db.crashEmail.findMany({ include: { lead: true } });
    expect(mails).toHaveLength(2);
    for (const m of mails) expect(m.experimentArm).toBe(`${id}:${armOf(id, m.leadId)}`);
    const variantLine = /Subject line for this e-mail \(an experiment; every rule above still applies\): <state> truck cases/;
    const testLead = leads.find((l) => armOf(id, l.id) === "test")!;
    const ctrlLead = leads.find((l) => armOf(id, l.id) === "control")!;
    expect(prompts.some((p) => p.prompt.includes(`Firm: ${testLead.firmName}`) && variantLine.test(p.prompt))).toBe(true);
    expect(prompts.filter((p) => p.prompt.includes(`Firm: ${ctrlLead.firmName}`)).some((p) => variantLine.test(p.prompt))).toBe(false);
    // Without a running test nothing changes in the prompt and no arm is stored.
    await db.learnExperiment.update({ where: { id }, data: { status: "kept" } });
    await db.crashEmail.deleteMany(); await db.crashLead.updateMany({ data: { status: "new" } });
    prompts.length = 0;
    await ce.draftEmails({ mx: okMx, ask: async (o) => { prompts.push(o); return { subject: "s", body: "b" }; } });
    expect(prompts.some((p) => /an experiment/.test(p.prompt))).toBe(false);
    expect((await db.crashEmail.findMany()).every((m) => m.experimentArm === null)).toBe(true);
  });

  it("an upload-hour test moves the channel's nearest slot while it runs; What If keeps Jarne's fixed hours (25 Dec)", async () => {
    await db.learnExperiment.deleteMany({ where: { agentId: { in: ["yt-sticks", "yt-whatif"] } } });  // rows other test files left
    expect((await slotsNow("the-sticks")).slots).toEqual([[19, 45]]);
    const e = await own("yt-sticks", { lever: "upload_hour", variants: ["18:30"], execution: "auto" });
    expect(await slotsNow("the-sticks")).toEqual({ slots: [[18, 30]], experimentId: e.id });
    expect((await slotsNow("black-box-files")).slots).toEqual([[18, 0]]); // no coach, no test
    await db.learnExperiment.update({ where: { id: e.id }, data: { variants: ["03:00"] } });
    expect((await slotsNow("the-sticks")).slots).toEqual([[19, 45]]); // an unusable variant changes nothing
    // What If: no hour test and no rotation moves its two fixed slots
    await own("yt-whatif", { lever: "upload_hour", variants: ["14:00"], execution: "auto" });
    expect(await slotsNow("whatif")).toEqual({ slots: [[12, 45], [17, 30]], experimentId: null });
  });

  it("a manual lever is on the Verbeterlijst as 'zelf' until a work block applies it", async () => {
    const e = await own("debug", { title: "Backoff 2x voor uploads", lever: "schedule", variants: ["retry after 10 min"], execution: "manual", conditions: [] });
    const deps = { checks: async () => [], crash: async () => null };
    const { findings } = await S.gatherFindings(NOW, deps);
    const f = findings.find((x) => x.key === `lever:${e.id}`);
    expect(f).toMatchObject({ source: "experiment", autonomy: "zelf", title: expect.stringMatching(/Handmatige hefboom nodig/) });
    expect(f!.fix).toContain(`/api/experiments/${e.id}/applied`);
    await L.markApplied(e.id, "werkblok zette de backoff", NOW);
    expect((await S.gatherFindings(NOW, deps)).findings.some((x) => x.key === `lever:${e.id}`)).toBe(false);
  });

  it("the weekly overview API lists every learning agent with what runs, and a work block can mark a manual test applied", async () => {
    const e = await own("mkt-roadgem", { title: "Kortere H1 op de tolpagina's", lever: "page_text", variants: ["Croatia tolls 2027"], execution: "manual", metric: "seo_score" });
    const app = express();
    app.use(express.json());
    learningRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const v = (await (await fetch(`${base}/api/experiments`)).json()) as { at: string; counts: { running: number; manual: number }; agents: { agent: { id: string }; running: { title: string; leverLabel: string; applied: boolean }[] }[] };
      expect(v.at).toBeTruthy();
      const mine = v.agents.find((a) => a.agent.id === "mkt-roadgem")!;
      expect(mine.running[0]).toMatchObject({ title: "Kortere H1 op de tolpagina's", leverLabel: "paginatekst", applied: false });
      expect(v.agents.length).toBeGreaterThanOrEqual(13);
      const r = await fetch(`${base}/api/experiments/${e.id}/applied`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ note: "live, getest, screenshots ok" }) });
      expect(r.status).toBe(200);
      expect(await db.learnExperiment.findUniqueOrThrow({ where: { id: e.id } })).toMatchObject({ appliedNote: "live, getest, screenshots ok" });
    } finally {
      server.close();
    }
  });

  it("Bing: no key, nothing runs; with a key the site's numbers are stored (never the key) and reach the CEO's briefing", async () => {
    const rg = M.SITES.find((s) => s.businessId === "roadgem")!;
    expect(await M.refreshBing(rg, { now: NOW, env: {} })).toBeNull();
    expect(await getSetting(bingKeyOf("roamgem.com"))).toBeNull();
    const KEY = "bing-secret-xyz";
    const fx = (n: string) => readFileSync(path.join(__dirname, "fixtures/bing", `${n}.json`), "utf8");
    const fetchFn = (async (u: string) => new Response(fx(new URL(String(u)).pathname.split("/").pop()!), { status: 200 })) as unknown as typeof fetch;
    const snap = await M.refreshBing(rg, { now: NOW, env: { BING_API_KEY: KEY }, fetchFn });
    expect(snap).toMatchObject({ ok: true, keyName: "BING_API_KEY", siteUrl: "https://www.roamgem.com/" });
    const stored = await getSetting(bingKeyOf("roamgem.com"));
    expect(JSON.stringify(stored)).not.toContain(KEY);
    expect((await M.siteView(rg, NOW)).search?.summary?.clicks7d).toBe(8);
    // A failure is stored as such, with the key redacted.
    const bad = (async (u: string) => new Response(`no access for ${new URL(String(u)).searchParams.get("apikey")}`, { status: 401 })) as unknown as typeof fetch;
    const err = await M.refreshBing(rg, { now: NOW, env: { BING_API_KEY: KEY }, fetchFn: bad });
    expect(err).toMatchObject({ ok: false });
    expect(err!.error).not.toContain(KEY);
    // The CEO's briefing carries the numbers.
    const text = formatBriefing({ date: "d", revenue: { yesterday: 0, monthToDate: 0 }, costs: { yesterday: 0, monthToDate: 0 }, agents: [], incidents: [], opportunities: [], approvals: [], routify: null,
      search: [{ host: "roamgem.com", at: NOW.toISOString(), ok: true, error: null, summary: snap!.summary, topQueries: ["croatia toll calculator"] }] });
    expect(text).toMatch(/🔎 Zoeken \(Bing\)\n• roamgem\.com: 8 klikken, 320 vertoningen \(7 d\), positie 10\.4; top: croatia toll calculator/);
  });
});
