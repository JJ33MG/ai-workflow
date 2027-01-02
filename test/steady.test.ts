// Jarne, 31 Dec: the Onderzoeker and the Drempelzoeker "nooit stilvallen, nooit vastlopen, constant bezig".
import { beforeEach, describe, expect, it, vi } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const { STEADY, backoffMs, nextRoomAt, quietWhy, STEADY_KEY, readBeats, steadyRound, watchSteady } = await import("../src/lib/steady.js");
const { STEADY_LANE, laneOf, SCHEDULED_TICKS } = await import("../src/lib/tasks.js");
const { SCHEDULE } = await import("../src/scheduler.js");
const { barrierFindings, nextLook, onPage, pageText, shownText, SHOPS, LOOKS } = await import("../src/lib/barrier.js");

const T = new Date("2027-01-05T12:00:00Z"), min = (n: number) => new Date(T.getTime() + n * 60_000);
describe("never standing still", () => {
  it("each has its own lane and a tick every 20 minutes; a deploy never blocks the next one", () => {
    for (const s of STEADY) {
      const k = `${s.agentId}:${s.type}`;
      expect(laneOf(s.agentId, s.type)).toBe("steady");
      expect(STEADY_LANE.has(k) && SCHEDULED_TICKS.has(k)).toBe(true);
      expect(SCHEDULE.find((x) => x.agentId === s.agentId && x.type === s.type)!.cron.split(" ")[0].split(",")).toHaveLength(3);
    }
  });
  it("spreads the money over the day, and always tries again after a failure", () => {
    const day = new Date("2027-01-05T00:00:00Z");
    expect(nextRoomAt(0, 100, day)).toEqual(day);
    expect(nextRoomAt(50, 100, day).toISOString()).toBe("2027-01-05T12:00:00.000Z");
    expect(nextRoomAt(900, 100, day).toISOString()).toBe("2027-01-06T00:00:00.000Z");
    expect([1, 2, 3, 4, 5, 50].map((n) => backoffMs(n) / 60_000)).toEqual([10, 20, 40, 80, 120, 120]);
  });
  it("knows when one is silent", () => {
    const ok = { tickAt: T.toISOString(), okAt: T.toISOString(), fails: 0 };
    expect(quietWhy(ok, 8, min(30))).toBeNull();
    expect(quietWhy(ok, 8, min(61))).toMatch(/klok/);
    expect(quietWhy({ ...ok, tickAt: min(500).toISOString() }, 8, min(501))).toMatch(/8 uur/);
    expect(quietWhy({ ...ok, fails: 4, reason: "stuk" }, 8, T)).toMatch(/stuk/);
    expect(quietWhy(undefined, 8, T)).toMatch(/niet gestart/);
  });
});

describe("the buyer's eyes", () => {
  it("only words that really stand on the page count", () => {
    const t = pageText("<style>x</style><h1>Pay once</h1><p>We don&#39;t <b>store</b> cards</p><script>var hidden=1</script>");
    expect(t).not.toContain("hidden");
    expect(onPage("We don’t store cards.", t)).toBe(true);
    expect(onPage("100% money back", t)).toBe(false);
    expect(onPage(" ", t)).toBe(false);
  });
  it("knows that a film plays or a picture shows, though it reads text only (PlotFlight, 31 Dec)", () => {
    const t = pageText('<h1>Your land</h1><video class="hero" muted><source src="a.mp4"></video><img src="x.jpg" alt="Lake lot from above"><img src="y.jpg" alt="">');
    expect(t).toContain("[film]");
    expect(t).toContain("[picture: Lake lot from above]");
    expect(t.match(/\[picture/g)).toHaveLength(1);
  });
  it("turns over every shop and every question", () => {
    const past: { businessId: string; look: string; at: string }[] = [];
    for (let i = 0; i < 15; i++) past.push({ ...nextLook(past, SHOPS.map((s) => s.businessId))!, at: min(i).toISOString() });
    expect(new Set(past.map((p) => p.businessId + p.look)).size).toBe(SHOPS.length * Object.keys(LOOKS).length);
    expect(nextLook([], [])).toBeNull();
  });
  it("a barrier is called a suspicion, a page that fails twice is urgent", () => {
    const f = barrierFindings([], [{ url: SHOPS[0].pages[0], ok: false, status: 500, ms: 1, at: "", fails: 2 }, { url: SHOPS[0].pages[1], ok: false, status: 500, ms: 1, at: "", fails: 1 }]);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ impact: "high", businessId: "roadgem" });
  });
});

describe.skipIf(!url)("in the database", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { BARRIER_KEY, barrierRound, barrierState, checkPages, closeBarrier } = await import("../src/agents/barrier.js");
  const ids = STEADY.map((s) => s.agentId);
  beforeEach(async () => { await syncAgents(); await db.setting.deleteMany({ where: { key: { in: [STEADY_KEY, BARRIER_KEY] } } }); await db.task.deleteMany({ where: { agentId: { in: ids } } }); await db.cost.deleteMany({ where: { agentId: { in: ids } } }); });

  it("a failure is written down, waited out and tried again; it never throws", async () => {
    const bad = vi.fn(async () => { throw new Error("API weg"); });
    expect(await steadyRound("barrier", bad, undefined, T)).toEqual({ failed: "API weg" });
    await setSetting(STEADY_KEY, { barrier: { ...(await readBeats()).barrier, failAt: T.toISOString() } });
    expect(await steadyRound("barrier", bad, undefined, min(5))).toHaveProperty("waits");
    expect(await steadyRound("barrier", async () => ({ found: 1 }), undefined, min(11))).toEqual({ found: 1 });
    expect((await readBeats()).barrier).toMatchObject({ fails: 0, startedAt: null });
  });
  it("a round cut off halfway goes on by itself", async () => {
    await setSetting(STEADY_KEY, { researcher: { tickAt: T.toISOString(), startedAt: T.toISOString(), fails: 0 } });
    expect(await steadyRound("researcher", async () => ({ ok: true }), undefined, min(20))).toEqual({ ok: true });
  });
  it("waits while the money of this hour is used, and says until when", async () => {
    await db.cost.create({ data: { agentId: "barrier", category: "claude_api", amountCents: 45, currency: "EUR", occurredAt: T } });
    expect(await steadyRound("barrier", async () => ({}), undefined, T)).toEqual({ waits: "budget is over de dag verdeeld" });
    expect((await readBeats()).barrier.nextAt).toBeTruthy();
  });
  it("the guard restarts a silent one and tells Jarne once a day", async () => {
    await setSetting(STEADY_KEY, { researcher: { tickAt: T.toISOString(), okAt: T.toISOString(), fails: 0 }, barrier: { tickAt: min(95).toISOString(), okAt: min(95).toISOString(), fails: 0 }, vastgoed: { tickAt: min(95).toISOString(), okAt: min(95).toISOString(), fails: 0 }, belegger: { tickAt: min(95).toISOString(), okAt: min(95).toISOString(), fails: 0 } });
    const told: string[] = [];
    const tell = async (l: string) => { told.push(l); };
    expect((await watchSteady(tell, min(100))).map((q) => q.agentId)).toEqual(["researcher"]);
    await watchSteady(tell, min(110));
    expect(told).toHaveLength(1);
    expect(await db.task.count({ where: { agentId: "researcher", type: "improve_round", status: "pending" } })).toBe(1);
  });
  it("looks blind first, keeps a barrier with its real quote once, and learns what came of it", async () => {
    const page = `<p>${"Plan your trip with every cost of the day. ".repeat(8)}</p><p>Plus is for people who keep going.</p>`;
    const get = (async (u: string) => new Response(String(u).includes("plotflight") ? "stuk" : page, { status: String(u).includes("plotflight") ? 500 : 200 })) as unknown as typeof fetch;
    const texts = await checkPages(get);
    await checkPages(get);
    expect((await barrierState()).pages.filter((p) => p.fails === 2).every((p) => p.url.includes("plotflight"))).toBe(true);
    const prompts: { purpose: string; prompt: string }[] = [];
    const deps = (quote: string, sameAs = "") => ({ get, json: (async (o: { purpose: string; prompt: string }) => { prompts.push(o); return o.purpose === "barrier_look"
      ? { stops: [{ what: "Onduidelijk waarom betalen", quote, page: [...texts.keys()].find((p) => o.prompt.includes(p)), weight: "high" }] }
      : { sameAs, n: 1, title: "Zeg wat Plus extra geeft", why: "De reden om te betalen ontbreekt.", how: "Zet het verschil naast de prijs", metric: "aanbod geopend", impact: "high", effort: 1, costEur: 0 }; }) as never });
    expect(await barrierRound(texts, {}, deps("This is not there at all"))).toMatchObject({ found: 0 });
    expect(await barrierRound(texts, {}, deps("Plus is for people who keep going"))).toMatchObject({ found: 1, again: false });
    expect(prompts[0].prompt).not.toMatch(/ALREADY|NUMBERS/);
    // 31 Dec: "the order form breaks off mid-sentence" was our own cut at 9,000 characters.
    expect(shownText("a".repeat(12_000))).toHaveLength(12_000);
    expect(shownText("a".repeat(30_000))).toMatch(/a\n\[we left the rest of this page out/);
    const b = (await barrierState()).items[0];
    await closeBarrier(b.id, true, "Staat nu naast de prijs");
    for (let i = 0; i < 2; i++) await barrierRound(texts, {}, deps("Plus is for people who keep going", b.id));
    const s = await barrierState();
    expect(s.items.find((x) => x.id === b.id)!.outcome).toMatchObject({ status: "done" });
    expect(s.looks).toHaveLength(4);
    expect(prompts.filter((p) => p.purpose === "barrier_weigh").some((p) => p.prompt.includes("Staat nu naast de prijs"))).toBe(true);
  });
  it("drops a remedy the page already has, but only on words that really stand there", async () => {
    const page = `<p>${"A 3D film of your land with its boundary. ".repeat(8)}</p><p>Open the fact sheet of this parcel.</p>`;
    const texts = await checkPages((async () => new Response(page)) as unknown as typeof fetch);
    const seen: { purpose: string; prompt: string }[] = [];
    const deps = (quote: string) => ({ get: fetch, json: (async (o: { purpose: string; prompt: string }) => {
      seen.push(o);
      const at = [...texts.keys()].find((p) => o.prompt.includes(p));
      return o.purpose === "barrier_look" ? { stops: [{ what: "Geen voorbeeld", quote: "A 3D film of your land", page: at, weight: "high" }] }
        : o.purpose === "barrier_check" ? { there: true, quote, page: at }
        : { sameAs: "", n: 1, title: "Toon een voorbeeld", why: "w", how: "Zet het feitenblad op de pagina", metric: "aanvragen", impact: "high", effort: 1, costEur: 0 };
    }) as never });
    expect(await barrierRound(texts, {}, deps("Open the fact sheet of this parcel"))).toMatchObject({ found: 0, problem: expect.stringContaining("Staat er al op") });
    expect((await barrierState()).items[0].outcome).toMatchObject({ status: "dropped" });
    expect(await barrierRound(texts, {}, deps("Words nobody wrote"))).toMatchObject({ found: 1 });
    expect((await barrierState()).items[0].outcome).toBeUndefined();
    // The remedy is judged with the pages in hand, and RoamGem's trip page (drawn by a script) is described.
    const checks = seen.filter((p) => p.purpose === "barrier_check");
    expect(checks.every((p) => p.prompt.includes("Open the fact sheet of this parcel"))).toBe(true);
    expect(checks.some((p) => p.prompt.includes("Trip pass for this trip, €4.99"))).toBe(true);
  });
  it("what they found is open at once, and the outcome goes back to them", async () => {
    const { openFound, settleFound } = await import("../src/agents/found.js");
    await setSetting(BARRIER_KEY, { looks: [], pages: [], items: [{ id: "b1", businessId: "roadgem", look: "price", at: "a", lastAt: "a", seen: 1, title: "Zeg wat je krijgt", why: "w", quote: "q", page: "p", how: "h", metric: "m", impact: "high", effort: 1 }] });
    expect((await openFound()).map((f) => f.key)).toContain("barrier:b1");
    await expect(settleFound("barrier:b1", "done", "")).rejects.toThrow(/gedaan/);
    await settleFound("barrier:b1", "done", "Staat op de prijspagina");
    expect((await barrierState()).items[0].outcome).toMatchObject({ status: "done", note: "Staat op de prijspagina" });
    await expect(settleFound("barrier:b1", "done", "nog eens")).rejects.toThrow(/niet meer open/);
  });
});
