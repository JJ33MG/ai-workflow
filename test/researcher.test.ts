// De Onderzoeker (Jarne, 31 Dec): a question goes to the web twice; only what two different sites say is called confirmed.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Improvement, improvementProblem, looseNumbers, markPoints, nextTopic, researchFindings } from "../src/lib/researcher.js";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const seen = (...u: string[]) => new Set(u);
describe("what counts as confirmed", () => {
  const p = [{ claim: "A costs $9", url: "https://a.com/price" }];
  const v = (o: object) => [{ n: 1, verdict: "klopt" as const, urls: ["https://b.com/x"], note: "", ...o }];
  it("needs two different sites that were really found", () => {
    expect(markPoints(p, v({}), seen("https://a.com/price"), seen("https://b.com/x"))[0].state).toBe("bevestigd");
    expect(markPoints(p, v({ urls: ["https://www.a.com/other"] }), seen("https://a.com/price"), seen("https://www.a.com/other"))[0].state).toBe("onbevestigd");
    expect(markPoints(p, v({ urls: ["https://made-up.com"] }), seen("https://a.com/price"), seen("https://b.com/x"))[0]).toMatchObject({ state: "onbevestigd", url2: null });
    expect(markPoints([{ claim: "x", url: "https://invented.com" }], v({}), seen("https://a.com/price"), seen("https://b.com/x"))[0]).toMatchObject({ state: "onbevestigd", url: null });
  });
  it("shows a contradiction, and a point without a verdict is not confirmed", () => {
    expect(markPoints(p, v({ verdict: "klopt niet", note: "It is $12" }), seen("https://a.com/price"), seen("https://b.com/x"))[0]).toMatchObject({ state: "tegengesproken", note: "It is $12" });
    expect(markPoints(p, [], seen("https://a.com/price"), seen())[0].state).toBe("onbevestigd");
  });
  it("finds numbers in the answer that no point carries", () => {
    expect(looseNumbers("Het kost $9 en groeit 40%.", ["A costs $9"])).toEqual(["40"]);
    expect(looseNumbers("Het kost 1.200 euro.", ["costs 1,200 euro"])).toEqual([]);
  });
});

describe("his only goal: our own businesses and the Brain (Jarne, 31 Dec)", () => {
  const active = ["roadgem", "plotflight", "crash-explainer", "whatif", "games"];
  it("turns by itself: the three focus businesses most, the others and the Brain in between, every angle", () => {
    const past: { businessId: string | null; angle: string; at: string }[] = [];
    for (let i = 0; i < 36; i++) past.unshift({ ...nextTopic(past, active), at: new Date(Date.UTC(2027, 0, 1, i)).toISOString() });
    const n = (b: string | null) => past.filter((p) => p.businessId === b).length;
    expect([n("roadgem"), n("plotflight"), n("crash-explainer")]).toEqual([8, 8, 8]);
    expect([n("whatif"), n("games"), n(null)]).toEqual([2, 2, 8]);
    expect(new Set(past.filter((p) => p.businessId === "roadgem").map((p) => p.angle)).size).toBe(4);
  });
  it("never picks a stopped business", () => {
    const past: { businessId: string | null; angle: string; at: string }[] = [];
    for (let i = 0; i < 16; i++) past.unshift({ ...nextTopic(past, ["roadgem"]), at: new Date(Date.UTC(2027, 0, 1, i)).toISOString() });
    expect(new Set(past.map((p) => p.businessId))).toEqual(new Set(["roadgem", null]));
  });
  const imp: Improvement = { title: "Kortere eerste mail", how: "Test 60 woorden tegen 120", metric: "antwoorden per 100 mails", impact: "high", effort: 1, costEur: 0 };
  const ok = [{ claim: "x", state: "bevestigd" as const, url: "https://a.com", url2: "https://b.com", note: "" }];
  it("an improvement only counts on a confirmed fact and within his rules", () => {
    expect(improvementProblem(imp, ok)).toBeNull();
    expect(improvementProblem(imp, [{ ...ok[0], state: "onbevestigd" }])).toMatch(/bevestigd/);
    expect(improvementProblem({ ...imp, costEur: 25 }, ok)).toMatch(/€20/);
    expect(improvementProblem({ ...imp, how: "Koop 500 volgers op Instagram" }, ok)).toBeTruthy();
    expect(improvementProblem(null, ok)).toBeTruthy();
  });
  // 31 Dec: three questions, no fact confirmed: the check named the same site again while it had seen another one too.
  it("confirms with the page of another site when the check found several", () => {
    const p = [{ claim: "x", url: "https://a.com/1" }];
    const v = (urls: string[]) => markPoints(p, [{ n: 1, verdict: "klopt", urls, note: "" }], new Set(["https://a.com/1"]), new Set(["https://a.com/2", "https://b.com/1"]))[0];
    expect(v(["https://a.com/2", "https://b.com/1"])).toMatchObject({ state: "bevestigd", url2: "https://b.com/1" });
    expect(v(["https://a.com/2"])).toMatchObject({ state: "onbevestigd", url2: "https://a.com/2" });
    expect(v(["https://made-up.com/1"])).toMatchObject({ state: "onbevestigd", url2: null });
  });
  it("becomes work on the Verbeterlijst until it is carried out", () => {
    const base = { id: "r1", q: "Hoe?", at: "2027-01-01T00:00:00Z", businessId: "crash-explainer", improvement: imp, points: ok };
    expect(researchFindings([base])[0]).toMatchObject({ key: "research:r1", source: "research", businessId: "crash-explainer", autonomy: "zelf", impact: "high", effort: 1 });
    expect(researchFindings([{ ...base, outcome: { status: "done", note: "gedaan", at: "" } }])).toEqual([]);
    expect(researchFindings([{ ...base, improvement: undefined }])).toEqual([]);
  });
});

describe.skipIf(!url)("a question from start to answer (database)", async () => {
  const { db } = await import("../src/db.js");
  const { CAP_CENTS, OWN_CAP_CENTS, RESEARCHER, RESEARCH_KEY, askResearcher, closeResearch, improveRound, removeResearch, researchView, runResearch } = await import("../src/agents/researcher.js");
  const { syncAgents } = await import("../src/agents/index.js");
  beforeEach(async () => { await syncAgents(); await db.setting.deleteMany({ where: { key: RESEARCH_KEY } }); await db.task.deleteMany({ where: { agentId: RESEARCHER } }); await db.cost.deleteMany({ where: { agentId: RESEARCHER } }); });

  const deps = () => {
    const prompts: string[] = [];
    const web = vi.fn(async (o: { purpose: string; prompt: string }) => { prompts.push(o.prompt); return o.purpose === "research_search" ? { text: "SECRET CONCLUSION: buy A", sources: [{ url: "https://a.com/p", title: "A" }] } : { text: "B says so too", sources: [{ url: "https://b.com/p", title: "B" }] }; });
    const json = vi.fn(async (o: { purpose: string }) => o.purpose === "research_topic" ? { question: "Hoe krijgen kleine sites hun eerste betalende klant?", why: "0 betalingen" }
      : o.purpose === "research_points" ? { points: [{ claim: "A costs $9", url: "https://a.com/p" }, { claim: "A is the best", url: "https://a.com/p" }] }
      : o.purpose === "research_verdicts" ? { verdicts: [{ n: 1, verdict: "klopt", urls: ["https://b.com/p"], note: "" }, { n: 2, verdict: "onduidelijk", urls: [], note: "opinion" }] }
      : { answer: "A kost $9.", options: [], missing: [], next: "Probeer A", improvement: { title: "Prijs naast A zetten", how: "Toon $9 naast onze prijs", metric: "aanbod geopend", impact: "medium", effort: 1, costEur: 0 } });
    return { web: web as never, json: json as never, prompts };
  };
  it("queues once, checks blind, and stores the answer with sources", async () => {
    const { id } = await askResearcher("Wat kost A?");
    expect((await askResearcher("Wat kost A?")).id).toBe(id); // tapped twice
    expect(await db.task.count({ where: { agentId: RESEARCHER } })).toBe(1);
    const d = deps();
    await runResearch({ id }, {}, d);
    const item = (await researchView()).items[0];
    expect(item).toMatchObject({ status: "klaar", answer: "A kost $9.", next: "Probeer A" });
    expect(item.points!.map((p) => p.state)).toEqual(["bevestigd", "onbevestigd"]);
    expect(d.prompts[1]).toContain("A costs $9");
    expect(d.prompts[1]).not.toMatch(/SECRET CONCLUSION|a\.com/); // the second check does not see the first conclusion or its source
    await runResearch({ id }, {}, d);
    expect(d.prompts).toHaveLength(2); // a finished question is never paid for again
    await removeResearch(id);
    expect((await researchView()).items).toEqual([]);
  });
  it("says when it failed, and stops at the daily cap", async () => {
    const { id } = await askResearcher("Wat kost B?");
    await expect(runResearch({ id }, {}, { ...deps(), web: (async () => { throw new Error("stuk"); }) as never })).rejects.toThrow("stuk");
    expect((await researchView()).items[0]).toMatchObject({ status: "mislukt" });
    await db.cost.create({ data: { agentId: RESEARCHER, category: "claude_api", amountCents: CAP_CENTS, currency: "EUR" } });
    await expect(askResearcher("Nog iets anders?")).rejects.toThrow(/vandaag/);
  });
  it("chooses its own question about a business, and leaves an improvement; the outcome comes back", async () => {
    const d = deps();
    expect(await improveRound({}, d)).toMatchObject({ businessId: "roadgem", confirmed: 1 });
    const item = (await researchView()).items[0];
    expect(item).toMatchObject({ auto: true, status: "klaar", businessId: "roadgem", improvement: { title: "Prijs naast A zetten" } });
    await closeResearch(item.id, true, "Staat op de prijspagina");
    expect((await researchView()).items[0].outcome).toMatchObject({ status: "done", note: "Staat op de prijspagina" });
    const topicPrompts: string[] = [];
    await improveRound({}, { ...d, json: (async (o: { purpose: string; prompt: string }) => { if (o.purpose === "research_topic") topicPrompts.push(o.prompt); return (d.json as unknown as (o: object) => Promise<object>)(o); }) as never });
    expect(topicPrompts[0]).toContain("Staat op de prijspagina");
  });
  it("never waits for findings that are not carried out yet; the list shows the 8 strongest", async () => {
    const d = deps();
    for (let i = 0; i < 9; i++) expect(await improveRound({}, d)).toMatchObject({ confirmed: 1 });
    expect(researchFindings((await researchView()).items)).toHaveLength(8);
    expect(OWN_CAP_CENTS).toBeLessThan(CAP_CENTS); // his own questions always keep room
  });
  it("a question cut off by a restart does not hang forever", async () => {
    await askResearcher("Wat kost C?");
    expect((await researchView(new Date(Date.now() + 40 * 60_000))).items[0].status).toBe("mislukt");
  });
});
