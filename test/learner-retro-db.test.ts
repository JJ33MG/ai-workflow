// The retro study of skipped winners and losers (Jarne, 12 Dec) against a real PostgreSQL (skipped without
// TEST_DATABASE_URL): trades judged "overslaan" without knowing the outcome, what was known at entry against what is only
// known now (DexScreener today, mocked), and only the known-then differences as candidate lessons for the walk-forward test.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { PairInfo } from "../src/lib/outside.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const H = 3600_000;
const DAY = 86_400_000;

describe.skipIf(!url)("retro study of skipped winners", async () => {
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { runRetroStudy, loadRetro } = await import("../src/agents/learnerRetro.js");
  const reset = async () => {
    await db.journalEntry.deleteMany();
    await db.lesson.deleteMany();
    await db.marketSignal.deleteMany();
    await db.setting.deleteMany({ where: { key: { startsWith: "learner." } } });
    await db.log.deleteMany({ where: { agentId: "learner" } });
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(reset);

  const now = new Date("2026-12-12T12:00:00Z");
  const pairOf = (o: Partial<PairInfo>): PairInfo => ({ address: null, createdAt: null, liquidityUsd: 40_000, volume24h: 10_000, volume1h: null, buysH1: null, sellsH1: null, buysH24: 50, sellsH24: 60, change1h: null, change24h: null, websites: 0, socials: 0, boosts: 0, fdv: null, ...o });

  async function seed() {
    const rows = Array.from({ length: 20 }, (_, i) => {
      const win = i < 4;
      const at = new Date(now.getTime() - (2 + i) * DAY);
      return {
        key: `sig:r${i}`, domain: "trade", kind: "signal", source: "wallet", market: "solana", symbol: `Mint${String(i).padStart(22, "0")}`, label: win ? `WIN${i}` : `LOSE${i}`,
        trader: "t1", side: "long", at, features: { market: "solana", src: "wallet", dexboost: win || i === 4 ? "ja" : "nee" }, info: { chain: "solana" },
        entryPrice: 1, score: 30, decision: "skip", reason: "overslaan (30): goede wallet −5", scoredAt: at, closedAt: new Date(at.getTime() + H), ret: win ? 1.5 + i : -0.4,
      };
    });
    await db.journalEntry.createMany({ data: rows });
    return rows;
  }

  it("compares skipped winners with skipped losers, known then against only known now, and proposes honest lessons", async () => {
    const rows = await seed();
    const asked: string[] = [];
    const pairs = async (chain: string, addrs: string[]) => {
      asked.push(chain, ...addrs);
      return new Map(addrs.map((a) => {
        const r = rows.find((x) => x.symbol.toLowerCase() === a.toLowerCase())!;
        const win = r.label.startsWith("WIN");
        // Winners have a website now (unknown at entry); one loser's pair was created after its entry.
        const createdAt = r.key === "sig:r5" ? r.at.getTime() + H : r.at.getTime() - (win ? 5 * H : 20 * DAY);
        return [a.toLowerCase(), pairOf({ createdAt, websites: win ? 1 : 0, socials: win ? 2 : 0 })];
      }));
    };
    const r = await runRetroStudy({ now, pairs, pauseMs: 0 });
    expect(r).toMatchObject({ winners: 4, losers: 16 });
    expect(asked[0]).toBe("solana");
    const s = (await loadRetro())!;
    expect(s.enough).toBe(true);
    expect(s.then.find((d) => d.key === "dexboost=ja")).toMatchObject({ winners: 4, losers: 1 });
    expect(s.now.map((d) => d.key)).toContain("socials_nu=ja");
    // The pair's age is fixed at creation: known at the time (not for the pair that did not exist yet).
    expect(s.then.map((d) => d.key)).toContain("age=1-24u");
    expect(s.top[0].label).toBe("WIN3");
    expect(s.top[0].then.join(" ")).toMatch(/geboost op DexScreener/);
    expect(s.top[0].now.join(" ")).toMatch(/website/);
    expect(s.conclusion).toMatch(/gemiste winnaars/);
    // Only differences known at entry, on features the journal knows, become candidates.
    const accepted = s.candidates.filter((c) => c.accepted).map((c) => c.key);
    expect(accepted).toContain("dexboost=ja&market=solana");
    expect(s.candidates.map((c) => c.key).join()).not.toMatch(/_nu/);
    const lesson = await db.lesson.findUniqueOrThrow({ where: { domain_key: { domain: "trade", key: "dexboost=ja&market=solana" } } });
    expect(lesson).toMatchObject({ origin: "retro", status: "candidate", direction: "win" });
    expect(lesson.testFrom).toEqual(now);
    const log = await db.log.findFirst({ where: { agentId: "learner", message: { startsWith: "Retro-studie" } } });
    expect(log?.message).toMatch(/4 gemiste winnaars/);
  });

  it("says so when there are too few judged trades, without inventing anything", async () => {
    await db.journalEntry.create({ data: { key: "sig:x", domain: "trade", kind: "signal", market: "solana", symbol: "M", at: new Date(now.getTime() - DAY), features: {}, decision: "skip", score: 30, reason: "overslaan", scoredAt: new Date(now.getTime() - DAY), closedAt: now, ret: 2 } });
    const r = await runRetroStudy({ now, pairs: async () => new Map(), pauseMs: 0 });
    expect(r.winners).toBe(0);
    const s = (await loadRetro())!;
    expect(s.enough).toBe(false);
    expect(s.conclusion).toMatch(/te weinig/i);
    expect(await db.lesson.count()).toBe(0);
  });

  it("measures what promoted or mentioned coins did 1 and 24 hours after the signal, per source", async () => {
    const mk = (i: number, f: Record<string, string>) => ({
      key: `sig:p${i}`, domain: "trade", kind: "signal", source: "fomo", market: "solana", symbol: `Pool${String(i).padStart(22, "0")}`, label: `P${i}`, trader: "t", side: "long",
      at: new Date(now.getTime() - (3 + i) * DAY), features: f, info: { chain: "solana", priceUsd: 1 },
    });
    await db.journalEntry.createMany({ data: [
      ...[0, 1, 2].map((i) => mk(i, { market: "solana", dexboost: "ja", reddit: "1u" })),
      ...[3, 4].map((i) => mk(i, { market: "solana", dexboost: "nee", reddit: "geen" })),
      { ...mk(9, { market: "hyperliquid" }), market: "hyperliquid", symbol: "PEPE", info: { priceUsd: 1 } },
    ] });
    const pairs = async (_c: string, addrs: string[]) => new Map(addrs.map((a) => [a.toLowerCase(), pairOf({ address: `pool-${a}` })]));
    const seen: string[] = [];
    const path = async (s: { symbol: string; pool: string | null; at: Date; market: string | null }) => {
      seen.push(s.market === "hyperliquid" ? `hl:${s.symbol}` : String(s.pool));
      const boosted = ["0", "1", "2"].some((d) => s.symbol.endsWith(d)) && s.market !== "hyperliquid";
      // An hourly candle closing 1 h and 24 h after the entry.
      return [{ t: s.at.getTime(), c: boosted ? 1.3 : 1.05 }, { t: s.at.getTime() + 23 * H, c: boosted ? 0.4 : 1.1 }];
    };
    await runRetroStudy({ now, pairs, path, pauseMs: 0 });
    const s = (await loadRetro())!;
    const boost = s.after!.groups.find((g) => g.group === "DexScreener-boost")!;
    expect(boost).toMatchObject({ n: 3, up1: 3, keptRising: 0, dumped: 3 });
    expect(s.after!.groups.find((g) => g.group === "genoemd op Reddit")).toMatchObject({ n: 3 });
    expect(s.after!.groups.find((g) => g.group === "geen promotie of vermelding")).toMatchObject({ n: 2, dumped: 0 });
    expect(seen.some((x) => x.toLowerCase().startsWith("pool-pool"))).toBe(true);
    expect(seen).not.toContain("hl:PEPE"); // no promotion features at all: not in the study
    expect(s.after!.measured).toBe(5);
    expect(s.after!.conclusion).toMatch(/DexScreener-boost/);
  });
});
