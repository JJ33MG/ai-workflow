// Targeted proof per candidate (23 Dec): the keep-going mode ran 80+ candidates and none passed, because every candidate
// had to cite a random question from one generic demand bank and money proof about something else. Pure parts: which
// gates are about evidence only, which candidates get a proof search, which proof items are kept, the relevance of a
// cited gap to the candidate's market, the generic content-service gate, the per-market demand sources and the round line.
import { describe, expect, it } from "vitest";
import {
  EVIDENCE_GATES, MAX_PROOF_LOOKUPS, acceptProof, gateCounts, gateKey, genericServiceGate, hardGates, onlyEvidence, proofQuestion, proofTargets, relevanceGate,
  scoreWithoutEvidence,
} from "../src/lib/ideaProof.js";
import { MARKETS, avoidBlock, gapMarkets, gapsForPlan, marketPlan, untilRoundLine } from "../src/lib/ideaDiversity.js";
import { MARKET_SOURCES, SE_SITES, SUBREDDITS, SUGGEST_SEEDS, marketDemandTargets, topicMarkets } from "../src/lib/demandGaps.js";
import { type Concept, CRITIC_RUBRIC, MIN, totalScore } from "../src/lib/ideaLab.js";

const S = (o: Partial<Record<"novelty" | "evidence" | "timeToSale" | "cost" | "risk" | "fit", number>> = {}) => ({ novelty: 8, evidence: 2, timeToSale: 7, cost: 8, risk: 9, fit: 8, ...o });
const concept = (o: Partial<Concept> = {}): Concept => ({
  title: "Sourdough Crumb Lab", oneLiner: "crumb photo analysis", sells: "a crumb report", buyer: "home sourdough bakers", price: "$29", firstBuyers: "Etsy",
  advantage: "x", whyNotObvious: "x", sector: "hobbies", evidenceUrls: [], market: "hobbies", ...o,
});

describe("evidence gates and hard gates", () => {
  it("knows which gates proof can still fix", () => {
    expect(gateKey('herhaling van "Foo"')).toBe("herhaling van");
    expect(gateKey("geen zoekvraag geciteerd (vraag zonder goede antwoorden)")).toBe("geen zoekvraag geciteerd");
    expect(onlyEvidence(["onbewezen vraag", "geen bewijs uit de bank"])).toBe(true);
    expect(onlyEvidence(["onbewezen vraag", "te basic"])).toBe(false);
    expect(onlyEvidence([])).toBe(false);
    expect(hardGates(["zoekvraag past niet bij de markt (x)", "te duur om te starten"])).toEqual(["te duur om te starten"]);
    // Never an evidence gate: the critic's own judgement of the idea.
    for (const g of ["te basic", "te lokaal", "juridisch of ban-risico", "te duur om te starten", "verloor het debat"]) expect(EVIDENCE_GATES as readonly string[]).not.toContain(g);
  });

  it("counts per gate, each candidate once per gate", () => {
    expect(gateCounts([{ gates: ["te basic", "onbewezen vraag"] }, { gates: ["onbewezen vraag", 'herhaling van "A"', 'herhaling van "B"'] }]))
      .toEqual({ "onbewezen vraag": 2, "te basic": 1, "herhaling van": 1 });
  });
});

describe("which candidates get a proof search", () => {
  it("only critic-judged candidates failing on evidence alone, the best by their score without evidence, at most 5", () => {
    expect(MAX_PROOF_LOOKUPS).toBe(5);
    const rows = [
      { id: "a", gates: ["onbewezen vraag"], scores: S({ fit: 6 }), critic: "x" },
      { id: "b", gates: ["onbewezen vraag", "te basic"], scores: S({ novelty: 3 }), critic: "x" },
      { id: "c", gates: ["geen bewijs uit de bank", "onbewezen vraag"], scores: S({ fit: 10 }), critic: "x" },
      { id: "d", gates: ["onbewezen vraag"], scores: S(), critic: null },
      { id: "e", gates: ["te veel juridisch in één ronde (max 1)", "onbewezen vraag"], scores: S(), critic: "x" },
      { id: "f", gates: [], scores: S({ evidence: 8 }), critic: "x" },
      ...[1, 2, 3, 4, 5].map((i) => ({ id: `g${i}`, gates: ["onbewezen vraag"], scores: S({ fit: 5 - i * 0.1 }), critic: "x" })),
    ];
    const t = proofTargets(rows);
    expect(t.map((r) => r.id)).toEqual(["c", "a", "g1", "g2", "g3"]);
    expect(proofTargets(rows, 0)).toEqual([]);
  });

  it("ranks without the evidence dimension (what the idea is worth if proof exists)", () => {
    expect(scoreWithoutEvidence(S({ evidence: 0 }))).toBe(scoreWithoutEvidence(S({ evidence: 10 })));
    expect(scoreWithoutEvidence({ ...S(), taste: 10 })).toBeGreaterThan(scoreWithoutEvidence({ ...S(), taste: 0 }));
    // The real pass bar is unchanged: the total still counts evidence.
    expect(totalScore(S({ evidence: 2 }))).toBeLessThan(totalScore(S({ evidence: 7 })));
    expect(MIN).toEqual({ novelty: 6, evidence: 5, risk: 4, cost: 3, total: 6.5 });
  });

  it("asks who already pays for a similar result and how many search the exact problem", () => {
    const q = proofQuestion(concept());
    expect(q).toContain("Sourdough Crumb Lab");
    expect(q).toContain("home sourdough bakers");
    expect(q).toMatch(/ALREADY PAY/);
    expect(q).toMatch(/pricing pages/);
    expect(q).toMatch(/marketplace listings/);
    expect(q).toMatch(/gigs or job posts/);
    expect(q).toMatch(/search demand/);
  });
});

describe("which proof items are kept", () => {
  it("only URLs the search for that candidate returned, with a number and a reason, 3 at most, each once", () => {
    const sources = new Map([[0, new Set(["https://etsy.com/listing/1", "https://etsy.com/listing/2", "https://a.com/x", "https://b.com/y"])], [1, new Set(["https://c.com/z"])]]);
    const it = (o: Record<string, unknown>) => ({ index: 0, url: "https://etsy.com/listing/1", kind: "payment" as const, what: "crumb report", payer: "bakers", amount: "$24, 1,900 sales", answersNow: "", why: "same bakers", ...o });
    const out = acceptProof([
      it({}), it({}), it({ url: "https://www.etsy.com/listing/2?utm_source=x" }),
      it({ url: "https://invented.example/x" }), it({ url: "https://c.com/z" }), // not returned for #0
      it({ url: "https://a.com/x", amount: "lots" }), it({ url: "https://a.com/x", why: " " }),
      it({ url: "https://b.com/y", kind: "demand", amount: "2,400 searches/month" }), it({ url: "https://a.com/x", amount: "$5" }),
      it({ index: 1, url: "https://c.com/z" }),
    ], sources);
    expect(out.get(0)!.map((x) => x.url)).toEqual(["https://etsy.com/listing/1", "https://etsy.com/listing/2", "https://b.com/y"]);
    expect(out.get(0)![2].kind).toBe("demand");
    expect(out.get(1)!.map((x) => x.url)).toEqual(["https://c.com/z"]);
  });
});

describe("a cited demand gap must be the candidate's own market", () => {
  it("knows a gap's market from where it was asked, a targeted search's market, or its own words", () => {
    expect(gapMarkets({ what: "why do I have 2 gas lines for my hot water tank", sector: "diy" })).toEqual(expect.arrayContaining(["home", "trades"]));
    expect(gapMarkets({ what: "Who is hiring? (December)", sector: "Ask HN" })).toEqual(["builders"]);
    expect(gapMarkets({ what: "anything", sector: "pets" })).toEqual(["pets"]);
    expect(gapMarkets({ what: "Is there a tool that makes accident diagrams for insurance claims?", sector: "softwarerecs" })).toContain("insurance");
    expect(gapMarkets({ what: "zzz", sector: "nowhere" })).toEqual([]);
  });

  it("fails a candidate citing only other markets' questions, unless it says in one line why the gap fits", () => {
    const landscaper = concept({ title: "Yard Sketch Videos", buyer: "landscapers", sector: "trades", market: "trades" });
    const petSitter = concept({ title: "Sitter Briefs", buyer: "pet sitters", sector: "pets", market: "pets" });
    const hn = { what: "Ask HN: Who is hiring? (December 2026)", sector: "Ask HN" };
    const gas = { what: "Why do I have 2 gas lines for my hot water tank", sector: "diy" };
    expect(relevanceGate(petSitter, [hn])).toMatch(/^zoekvraag past niet bij de markt/);
    expect(relevanceGate(landscaper, [gas])).toBeNull(); // diy is home and trades
    expect(relevanceGate(concept({ title: "Clinic Diary Videos", buyer: "clinics", sector: "health", market: "health" }), [{ what: "Who wants to be hired?", sector: "Ask HN" }])).not.toBeNull();
    expect(relevanceGate({ ...petSitter, gapFit: "pet sitters post on HN hiring threads to find clients" }, [hn])).toBeNull();
    expect(relevanceGate(petSitter, [])).toBeNull(); // nothing cited: the evidence gates handle it
    expect(relevanceGate(petSitter, [{ what: "zzz", sector: "nowhere" }])).toBeNull(); // unknown market: the critic judges
  });

  it("shows the generator only gaps of the round's markets, a few per market, each once", () => {
    const gaps = [
      { url: "u1", what: "is there a tool to plan dog walks?", sector: "r/dogs" },
      { url: "u2", what: "how do I price a horchata stand", sector: "cooking" },
      { url: "u3", what: "best leash?", sector: "r/dogs" },
      { url: "u4", what: "a third dog question", sector: "r/dogs" },
      { url: "u5", what: "German entry stamp question", sector: "travel" },
    ];
    const g = gapsForPlan(gaps, ["pets", "games", "pets"], 2);
    expect(g).toEqual([{ market: "pets", gaps: [gaps[0], gaps[2]] }, { market: "games", gaps: [] }]);
  });
});

describe("demand research targeted per market", () => {
  it("every market has its own sources, and every general source belongs to a market", () => {
    for (const m of MARKETS) expect(MARKET_SOURCES[m.key], m.key).toBeDefined();
    for (const x of [...SE_SITES, ...SUBREDDITS, ...SUGGEST_SEEDS]) expect(topicMarkets(x).length, x).toBeGreaterThan(0);
    expect(topicMarkets("r/HVAC")).toContain("trades");
  });

  it("asks the markets with the fewest gaps first, rotating per round, within the free limits", () => {
    const plan = marketPlan(20, 3);
    const inBank = new Map([["pets", 40], ["creators", 0]]);
    const a = marketDemandTargets(plan, 0, inBank);
    const b = marketDemandTargets(plan, 1, inBank);
    expect(a.markets[0]).not.toBe("pets");
    expect(a.markets.at(-1)).toBe("pets");
    expect(a.seSites.length).toBeLessThanOrEqual(10);
    expect(a.subreddits.length).toBeLessThanOrEqual(10);
    expect(a.subreddits).not.toEqual(b.subreddits);
    expect(marketDemandTargets(["pets"], 0, new Map())).toMatchObject({ seSites: ["pets"], subreddits: ["dogs"] });
  });
});

describe("fighting 'te basic'", () => {
  it("the generic content-service shape needs a named mechanism", () => {
    const reels = { title: "Gym Reels Studio", oneLiner: "short reels for gyms", sells: "10 reels a month" };
    expect(genericServiceGate({ ...reels, mechanism: "reels" })).toBe("generieke contentdienst zonder eigen mechanisme");
    expect(genericServiceGate({ ...reels, mechanism: "" })).not.toBeNull();
    expect(genericServiceGate({ ...reels, mechanism: "each gym's own class-booking data turned into a weekly leaderboard reel automatically" })).toBeNull();
    expect(genericServiceGate({ title: "Hidden Gem Guessr", oneLiner: "a daily geo game", sells: "a $4 season pass", mechanism: "" })).toBeNull();
    expect(genericServiceGate(reels)).toBeNull(); // concepts from before the field existed
  });

  it("the avoid block names the basic ones with the critic's words and warns about the content-service shape and off-topic proof", () => {
    const b = avoidBlock([
      { title: "Podcast Clip Packs for Coaches", gates: ["te basic", "onbewezen vraag"], critic: "Generiek freelance-idee." },
      { title: "Tutor Explainer Clip Sets", gates: ["te basic", "onbewezen vraag"], critic: "De vraag gaat over podcasts." },
      { title: "Family Event Video Desk", gates: ["te basic", "onbewezen vraag"], critic: "Bestaande freelance-dienst." },
      { title: "Train Class Map", gates: ["onbewezen vraag"], critic: "Bewijs is een odds-API." },
    ]);
    expect(b).toMatch(/3 were judged BASIC/);
    expect(b).toMatch(/content-service shape/);
    expect(b).toMatch(/4 failed "onbewezen vraag"/);
    expect(b).toContain("Generiek freelance-idee.");
    expect(b.indexOf("Podcast Clip Packs")).toBeLessThan(b.indexOf("Train Class Map"));
  });

  it("the rubric's hard bar is untouched", () => {
    expect(CRITIC_RUBRIC).toContain(`A candidate passes with novelty >= ${MIN.novelty}, evidence >= ${MIN.evidence}, risk >= ${MIN.risk}, cost >= ${MIN.cost}`);
  });
});

describe("the round line", () => {
  it("says per round how many fell on which gate and what the proof search did", () => {
    expect(untilRoundLine({ round: 5, candidates: 20, pitched: 0, gates: { "te basic": 18, "onbewezen vraag": 19, "juridisch of ban-risico": 1 }, proof: { searched: 3, found: 2, rescued: 1 } }))
      .toBe("Ronde 5: 20 kandidaten, 0 door · onbewezen vraag 19×, te basic 18×, juridisch of ban-risico 1× · gericht bewijs: 3 gezocht, 2 gevonden, 1 gered");
    expect(untilRoundLine({ round: 1, candidates: 4, pitched: 2, gates: {} })).toBe("Ronde 1: 4 kandidaten, 2 door");
  });
});
