// The learning trader's post-mortem (Jarne, 12 Dec): winners, losers and a random few as fact sheets, Claude's
// candidate lessons only on existing features, and nothing kept on its word alone.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { LIGHT, NIGHT, factSheet, pickForPostmortem, pricePath } from "../src/lib/postmortem.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe("post-mortem (pure)", () => {
  const rets = [0.5, 0.2, 0.1, 0.05, -0.01, -0.3, -0.6, 0.02, -0.02, null];
  const entries = rets.map((ret, i) => ({ id: `e${i}`, ret }));

  it("picks the biggest winners, the biggest losers and a random few, each once", () => {
    const p = pickForPostmortem(entries, NIGHT, () => 0);
    expect(p.winners.map((e) => e.ret)).toEqual([0.5, 0.2, 0.1]);
    expect(p.losers.map((e) => e.ret)).toEqual([-0.6, -0.3, -0.02]);
    expect(p.random).toHaveLength(2);
    const ids = [...p.winners, ...p.losers, ...p.random].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain("e9");
    const light = pickForPostmortem(entries, LIGHT, () => 0);
    expect([light.winners.length, light.losers.length, light.random.length]).toEqual([2, 2, 1]);
  });

  it("writes a compact fact sheet without what is only known afterwards", () => {
    const s = factSheet({ id: "x", label: "PEPE", symbol: "0x", market: "solana", side: "long", trader: "t1", at: new Date(), closedAt: new Date(), ret: -0.25,
      durationMin: 30, exitReason: "trader verkocht", features: { liq: "<25k", hold: "<10m" }, info: { liquidityUsd: 12000 }, score: 31, decision: "skip" }, "op zijn best +3.0%");
    expect(s).toContain("liq=<25k");
    expect(s).not.toContain("hold=");
    expect(s).toContain("−25.0%");
    expect(s).toContain("eigen oordeel vooraf: skip (score 31)");
    expect(s).toContain("op zijn best");
  });

  it("describes the price path for longs and shorts", () => {
    const c = [{ t: 0, o: 100, h: 110, l: 95, c: 100 }];
    expect(pricePath(c, 100, "long")).toMatch(/best \+10\.0%.*slechtst −5\.0%/);
    expect(pricePath(c, 100, "short")).toMatch(/best \+5\.0%.*slechtst −10\.0%/);
    expect(pricePath([], 100, "long")).toBeNull();
  });
});

describe.skipIf(!url)("post-mortem run", async () => {
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { runPostmortem, loadPostmortems } = await import("../src/agents/learnerPostmortem.js");
  const now = new Date("2026-12-12T03:31:00Z");
  const reset = async () => {
    await db.journalEntry.deleteMany();
    await db.lesson.deleteMany();
    await db.setting.deleteMany({ where: { key: { startsWith: "learner." } } });
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(reset);

  const entry = (i: number, ret: number, f: Record<string, string>) => ({
    key: `sig:pm${i}`, domain: "trade", kind: "signal", market: f.market, symbol: `T${i}`, label: `T${i}`, trader: "u", side: "long",
    at: new Date(now.getTime() - 10 * 3600_000), closedAt: new Date(now.getTime() - 3600_000), ret, features: f, info: { liquidityUsd: 1000 * i },
  });

  it("asks once about the chosen trades and stores only valid conditions as candidates, untested", async () => {
    await db.journalEntry.createMany({ data: [
      entry(1, 0.4, { market: "solana", liq: ">1M" }), entry(2, 0.1, { market: "solana", liq: "100k-1M" }), entry(3, -0.5, { market: "solana", liq: "<25k" }),
      entry(4, -0.2, { market: "solana", liq: "<25k" }), entry(5, 0.01, { market: "evm", liq: "<25k" }),
    ] });
    const prompts: string[] = [];
    const r = await runPostmortem({ now, rand: () => 0, candles: async () => [], ask: async (p) => {
      prompts.push(p);
      const ids = [...p.matchAll(/\[([a-z0-9]+)\]/g)].map((m) => m[1]);
      return {
        trades: ids.map((id) => ({ id, why: "kleine liquiditeit", feature: "liq" })),
        lessons: [
          { conditions: [{ dim: "liq", value: "<25k" }, { dim: "market", value: "solana" }], direction: "lose", why: "kleine coins zakken" },
          { conditions: [{ dim: "maan", value: "vol" }], direction: "win", why: "verzonnen" },
        ],
      };
    } });
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain("liq: 100k-1M | <25k | >1M");
    expect(r).toMatchObject({ asked: true, proposed: 1 });
    const l = await db.lesson.findFirstOrThrow();
    expect(l).toMatchObject({ key: "liq=<25k&market=solana", status: "candidate", origin: "post-mortem", direction: "lose", why: "kleine coins zakken" });
    expect(l.testFrom.getTime()).toBe(now.getTime());
    const [pm] = await loadPostmortems();
    expect(pm.kind).toBe("nacht");
    expect(pm.trades).toHaveLength(5);
    expect(pm.trades[0]).toMatchObject({ group: "winnaar", why: "kleine liquiditeit" });
    expect(pm.lessons.map((x) => x.accepted)).toEqual([true, false]);
    expect((await db.log.findFirstOrThrow({ where: { agentId: "learner" }, orderBy: { createdAt: "desc" } })).message).toMatch(/Post-mortem \(nacht\): 5 trades/);
  });

  it("adds the worst moment of its own picks and the big winners it skipped, compactly, in the same single call", async () => {
    const DAY = 86_400_000;
    const judged = (i: number, daysAgo: number, ret: number, decision: string, f: Record<string, string>, reason = `${decision} (40): FOMO −10`) => {
      const closedAt = new Date(now.getTime() - daysAgo * DAY);
      const at = new Date(closedAt.getTime() - 3600_000);
      return { key: `sig:wm${i}`, domain: "trade", kind: "signal", market: "solana", symbol: `W${i}`, label: `W${i}`, trader: "u", side: "long", at, closedAt, ret, features: f,
        decision, score: decision === "enter" ? 70 : 30, reason, scoredAt: at };
    };
    const data = [];
    // 22 own picks over three weeks: winning, then six small coins losing in a row (the worst moment), then winning again.
    for (let i = 0; i < 22; i++) {
      const losing = i >= 8 && i < 14;
      data.push(judged(i, 20 - i * 0.8, losing ? -0.3 : 0.1, "enter", { market: "solana", liq: losing ? "<25k" : ">1M" }));
    }
    // Skipped: two big winners from a good wallet, three losers from FOMO.
    data.push(judged(30, 6, 1.2, "skip", { market: "solana", src: "wallet", liq: ">1M" }, "overslaan (30): goede wallet −3, FOMO −12"));
    data.push(judged(31, 5, 0.7, "doubt", { market: "solana", src: "wallet", liq: "<25k" }));
    for (let i = 32; i < 35; i++) data.push(judged(i, 4, -0.4, "skip", { market: "solana", src: "fomo", liq: "<25k" }));
    await db.journalEntry.createMany({ data });
    await db.journalEntry.createMany({ data: [entry(1, 0.4, { market: "solana", liq: ">1M" }), entry(2, -0.3, { market: "solana", liq: "<25k" }), entry(3, 0.05, { market: "solana", liq: ">1M" })] });
    const prompts: string[] = [];
    const r = await runPostmortem({ now, rand: () => 0, candles: async () => [], ask: async (p) => {
      prompts.push(p);
      return {
        trades: [...p.matchAll(/\[([a-z0-9]+)\]/g)].map((m) => ({ id: m[1], why: "uitleg", feature: "liq" })),
        worst: "zes kleine coins na elkaar, allemaal onder $25k liquiditeit",
        missed: "goede wallets werden onderschat door het FOMO-gewicht",
        lessons: [
          { conditions: [{ dim: "liq", value: "<25k" }, { dim: "market", value: "solana" }], direction: "lose", why: "kleine coins vallen samen", group: "slechtste moment" },
          { conditions: [{ dim: "src", value: "wallet" }], direction: "win", why: "goede wallets", group: "gemiste winnaars" },
        ],
      };
    } });
    expect(prompts).toHaveLength(1);
    const p = prompts[0];
    expect(p).toMatch(/Slechtste moment/);
    expect(p).toMatch(/Gemiste winnaars/);
    expect(p).toMatch(/liq=<25k/);
    expect(p.length).toBeLessThan(9000);
    const ids = Object.fromEntries((await db.journalEntry.findMany()).map((e) => [e.key, e.id]));
    expect(p).toContain(`[${ids["sig:wm30"]}]`);
    expect(p).toContain(`[${ids["sig:wm10"]}]`);
    expect(r).toMatchObject({ asked: true, proposed: 2 });
    const [pm] = await loadPostmortems();
    expect(pm.worst!.d30!.drop).toBeCloseTo(18);
    expect(pm.worst!.d30!.n).toBe(6);
    expect(pm.worst!.d30!.common[0]).toMatchObject({ key: "liq=<25k", count: 6 });
    expect(pm.worst!.why).toMatch(/zes kleine coins/);
    expect(pm.missed!.top.map((t) => t.label)).toEqual(["W30", "W31"]);
    expect(pm.missed!.top[0].reason).toMatch(/FOMO −12/);
    expect(pm.missed!.distinguishing[0]).toMatchObject({ key: "src=wallet", count: 2 });
    expect(pm.missed!.why).toMatch(/goede wallets/);
    expect(pm.trades.some((t) => t.group === "slechtste moment")).toBe(true);
    expect(pm.trades.some((t) => t.group === "gemiste winnaar")).toBe(true);
    expect(pm.lessons.map((l) => l.group)).toEqual(["slechtste moment", "gemiste winnaars"]);
    const logs = (await db.log.findMany({ where: { agentId: "learner" } })).map((l) => l.message).join("\n");
    expect(logs).toMatch(/Slechtste moment \(30 dagen\): −€18,00/);
    expect(logs).toMatch(/Gemiste winnaars \(30 dagen\): 2 overgeslagen/);
  });

  it("does not ask anything with fewer than three closed trades, and survives a failed call", async () => {
    let asked = 0;
    await db.journalEntry.createMany({ data: [entry(1, 0.4, { market: "solana" }), entry(2, -0.1, { market: "solana" })] });
    expect(await runPostmortem({ now, ask: async () => { asked++; return { trades: [], lessons: [] }; } })).toMatchObject({ asked: false });
    expect(asked).toBe(0);
    await db.journalEntry.create({ data: entry(3, -0.3, { market: "solana" }) });
    const r = await runPostmortem({ now, light: true, ask: async () => { throw new Error("budget op"); } });
    expect(r).toMatchObject({ asked: true, proposed: 0, error: "budget op" });
    expect((await loadPostmortems())[0]).toMatchObject({ kind: "middag", error: "budget op" });
  });
});
