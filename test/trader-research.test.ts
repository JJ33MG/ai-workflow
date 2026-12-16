// The learning trader's own research (Jarne, 16 Dec): the €1 cap, the question of the hour, the cross-check against
// the URLs the search really returned, and the mini-brain's shadow test of new methods. Pure, no database.
import { describe, expect, it } from "vitest";
import {
  type MethodTrial, canAfford, chooseMethod, crossCheck, ideasFromNote, judgeTrial, parseFindings, pickQuestion, researchSettings, reserveCents, shadowScore, siteOf,
} from "../src/lib/traderResearch.js";

describe("research settings and the cap", () => {
  it("never lets the cap go above €1 a day and keeps the hours in order", () => {
    expect(researchSettings({ capCents: 500 }).capCents).toBe(100);
    expect(researchSettings({ capCents: "abc" }).capCents).toBe(100);
    expect(researchSettings({ capCents: 0 }).capCents).toBe(0);
    expect(researchSettings({ fromHour: 10, toHour: 3 })).toMatchObject({ fromHour: 10, toHour: 10 });
    expect(researchSettings({ maxSearches: 50 }).maxSearches).toBe(6);
    expect(researchSettings({ model: "gpt-5" }).model).toBe("claude-haiku-5-5");
  });
  it("only asks when spend plus the most expensive recent call stays within the cap", () => {
    expect(reserveCents([])).toBe(8);
    expect(reserveCents([3, 12.5, 4])).toBe(12.5);
    expect(canAfford(90, 8, 100)).toBe(true);
    expect(canAfford(92.1, 8, 100)).toBe(false);
    expect(canAfford(0, 8, 0)).toBe(false);
  });
});

describe("the question of the hour", () => {
  const u = {
    positions: [{ symbol: "Mint1111111111111111111111", label: "PEPE2", chain: "solana" }],
    signals: [{ symbol: "ETH", label: "ETH", market: "hyperliquid", score: 71, decision: "enter" }, { symbol: "X", label: null, market: "solana", score: 20, decision: "skip" }],
    lessons: [{ key: "cg=trending", label: "CoinGecko trending", n: 18, winRate: 0.61 }],
  };
  it("takes turns over what it is unsure about, with new sources always possible", () => {
    const focuses = [0, 1, 2, 3].map((i) => pickQuestion(u, i).focus);
    expect(focuses).toEqual(["positie", "signaal", "les", "bronnen"]);
    expect(pickQuestion(u, 0).coins).toEqual(["mint1111111111111111111111"]);
    expect(pickQuestion(u, 1).coins).toEqual(["ETH"]);
    expect(pickQuestion(u, 1).prompt).not.toContain(" X ");
    expect(pickQuestion({ positions: [], signals: [], lessons: [] }, 5).focus).toBe("bronnen");
  });
});

describe("findings and the cross-check", () => {
  const text = 'Notes...\n```json\n{"findings":[{"claim":"PEPE2 deployer sold 40% of supply","coin":"PEPE2","type":"warning","urls":["https://www.coindesk.com/a","https://news.theblock.co/b/"],"testableAs":null},' +
    '{"claim":"some context here","type":"weird","urls":[]},{"nope":1}]}\n```';
  it("reads the json block and drops what does not fit", () => {
    const f = parseFindings(text);
    expect(f).toHaveLength(2);
    expect(f[1].type).toBe("context");
    expect(parseFindings("no json here")).toEqual([]);
  });
  it("knows which site owns a URL", () => {
    expect(siteOf("https://news.example.co.uk/x")).toBe("example.co.uk");
    expect(siteOf("https://www.coindesk.com/a")).toBe("coindesk.com");
    expect(siteOf("javascript:alert(1)")).toBeNull();
  });
  it("confirms only with two independent sites that the search really returned", () => {
    const [f] = parseFindings(text);
    const both = crossCheck(f, ["https://www.coindesk.com/a", "https://news.theblock.co/b"]);
    expect(both).toMatchObject({ confirmed: true, sites: ["coindesk.com", "theblock.co"] });
    expect(both.sources).toHaveLength(2);
    // One URL invented (not in the search results): a single source, unconfirmed.
    expect(crossCheck(f, ["https://www.coindesk.com/a"]).confirmed).toBe(false);
    // Two pages of the same site are one source.
    expect(crossCheck({ ...f, urls: ["https://a.coindesk.com/1", "https://coindesk.com/2"] }, ["https://a.coindesk.com/1", "https://coindesk.com/2"]).confirmed).toBe(false);
  });
});

describe("the mini-brain's methods", () => {
  const s = (f: Record<string, string>, decision: string, ret: number) => ({ features: f, decision, ret });
  const samples = [
    s({ cg: "trending" }, "enter", -0.3), s({ cg: "trending" }, "enter", -0.2), s({ cg: "niet" }, "enter", 0.1),
    s({ cg: "trending" }, "skip", -0.5), s({ cg: "niet" }, "skip", 0.4), s({ cg: "niet" }, "doubt", 0.2),
  ];
  it("scores a rule next to the trader's own decisions after costs", () => {
    expect(shadowScore(samples, "cg=trending", "skip_when")).toMatchObject({ n: 6, baseN: 3, methodN: 1, changed: 2, baseSum: -0.4, methodSum: 0.1, diff: 0.5 });
    expect(shadowScore(samples, "cg=niet", "add_when")).toMatchObject({ methodN: 5, changed: 2, diff: 0.6 });
  });
  it("keeps only what beats the baseline on enough unseen trades; too little data gets one more week", () => {
    const r = { n: 12, changed: 4, baseN: 8, methodN: 5, baseSum: -0.1, methodSum: 0.2, diff: 0.3 };
    expect(judgeTrial(r, false).status).toBe("kept");
    expect(judgeTrial({ ...r, diff: -0.01 }, false).status).toBe("dropped");
    expect(judgeTrial({ ...r, n: 4 }, false).status).toBe("extend");
    expect(judgeTrial({ ...r, n: 4 }, true).status).toBe("dropped");
  });
  it("chooses research first, never a rule tried in the last 30 days, never an unknown feature", () => {
    const now = new Date("2026-12-16T08:00:00Z");
    const known = (k: string) => ["cg=trending", "xwaarschuwing=ja", "onderzoek=waarschuwing"].includes(k);
    const ideas = [
      { key: "cg=trending", mode: "skip_when" as const, origin: "eigen gat" as const, why: "" },
      { key: "onderzoek=waarschuwing", mode: "skip_when" as const, origin: "onderzoek" as const, why: "" },
      { key: "magic=yes", mode: "add_when" as const, origin: "onderzoek" as const, why: "" },
    ];
    expect(chooseMethod(ideas, [], now, known)?.key).toBe("onderzoek=waarschuwing");
    const tried: MethodTrial = { id: "1", key: "onderzoek=waarschuwing", mode: "skip_when", label: "", origin: "onderzoek", why: "", startedAt: "2026-12-01T00:00:00Z", endsAt: "2026-12-08T00:00:00Z", status: "dropped" };
    expect(chooseMethod(ideas, [tried], now, known)?.key).toBe("cg=trending");
    expect(chooseMethod(ideas, [{ ...tried, startedAt: "2026-11-01T00:00:00Z" }], now, known)?.key).toBe("onderzoek=waarschuwing");
  });
  it("reads feature values and their direction from a colleague's note", () => {
    const known = (k: string) => k === "cg=trending";
    expect(ideasFromNote("Vermijd coins met cg=trending, die verliezen vaak", known)).toEqual([{ key: "cg=trending", mode: "skip_when" }]);
    expect(ideasFromNote("cg=trending werkte goed", known)).toEqual([{ key: "cg=trending", mode: "add_when" }]);
    expect(ideasFromNote("niets", known)).toEqual([]);
  });
});
