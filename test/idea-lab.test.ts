// The idea lab's pure parts (Jarne, 15 Dec): evidence dedupe, hard gates, scores, learning lessons from his votes and
// reasons, the retro guard that never loosens a hard rule, and the scoreboard.
import { describe, expect, it } from "vitest";
import {
  type Concept, type LessonLike, SEED_LESSONS, applySignals, buildGuidance, criticGates, dedupeEvidence, feedbackSignals, guardRetroLesson,
  labSettings, lessonStatus, normalizeUrl, parseAmountUsd, pickWinners, preGates, scoreboard, similarity, totalScore, voteSignals,
} from "../src/lib/ideaLab.js";
import * as L from "../src/lib/ideaLab.js";

const seeded: LessonLike[] = SEED_LESSONS.map((l) => ({ ...l, status: "kept", origin: "seed", support: 0, against: 0 }));

const concept = (o: Partial<Concept> = {}): Concept => ({
  title: "Lost-pet photo matcher", oneLiner: "Matches lost and found pet photos across shelters worldwide",
  sells: "a $9 alert pass", buyer: "pet owners in the US and UK", price: "$9 one-off", firstBuyers: "SEO page per city + shelter widgets",
  advantage: "programmatic SEO", whyNotObvious: "nobody links shelter feeds", sector: "pets", evidenceUrls: ["https://www.example.com/pawboost?utm_source=x"], ...o,
});

describe("evidence bank: one row per source", () => {
  it("normalises URLs: www, tracking, fragment, trailing slash, twitter -> x", () => {
    expect(normalizeUrl("HTTPS://www.Example.com/a/?utm_source=x&id=3#top")).toBe("https://example.com/a?id=3");
    expect(normalizeUrl("https://twitter.com/u/status/1?s=20")).toBe("https://x.com/u/status/1");
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("not a url")).toBeNull();
  });

  it("drops known URLs, duplicates in the batch and items without money or payer", () => {
    const known = new Set(["https://example.com/old"]);
    const out = dedupeEvidence([
      { url: "https://www.example.com/old/", what: "x", payer: "y", amount: "$5k" },
      { url: "https://a.com/1", what: "Pet DNA kits", payer: "dog owners", amount: "$40k MRR" },
      { url: "https://a.com/1?utm_medium=z", what: "dup", payer: "p", amount: "$1" },
      { url: "https://b.com/2", what: "no money", payer: "p", amount: "a lot" },
      { url: "https://c.com/3", what: "w", payer: "", amount: "$3" },
    ], known);
    expect(out.map((e) => e.url)).toEqual(["https://a.com/1"]);
    expect(out[0].amountUsd).toBe(40000);
  });

  it("parses money figures", () => {
    expect(parseAmountUsd("$1.2M ARR")).toBe(1_200_000);
    expect(parseAmountUsd("€40,000 in 3 months")).toBe(40000);
    expect(parseAmountUsd("12k USD a month")).toBe(12000);
    expect(parseAmountUsd("profitable")).toBeNull();
  });
});

describe("hard gates before the debate", () => {
  const bank = new Set(["https://example.com/pawboost"]);
  it("passes a broad, proven idea that sells something", () => {
    expect(preGates(concept(), { lessons: seeded, bankUrls: bank, pastTitles: [] })).toEqual([]);
  });

  it("fails the categories Jarne rejected on 15 Dec and local ideas", () => {
    const g = (o: Partial<Concept>) => preGates(concept(o), { lessons: seeded, bankUrls: bank, pastTitles: [] }).join(" ");
    expect(g({ title: "Quizpakket voor verenigingen" })).toMatch(/hard-printables/);
    expect(g({ oneLiner: "Notion templates for coaches" })).toMatch(/hard-templates/);
    expect(g({ sells: "GPX route posters printed by Gelato" })).toMatch(/hard-pod|hard-rejected/);
    expect(g({ buyer: "Flemish families" })).toMatch(/hard-local/);
    expect(g({ title: "Etsy SEO helper" })).toMatch(/hard-stopped/);
    expect(g({ sells: "a Fiverr translation gig" })).toMatch(/hard-no-sales-work/);
    expect(g({ oneLiner: "bank statement to Excel converter" })).toMatch(/hard-commodity/);
    // "podcast" is not "pod", "mugshot" is not a mug
    expect(g({ title: "Podcast clip finder for mugshot archives" })).toBe("");
  });

  it("needs proof from the bank, a buyer and price, a first-buyers path, and no repeat", () => {
    const r = preGates(concept({ evidenceUrls: ["https://elsewhere.com"], price: "", firstBuyers: "" }), { lessons: seeded, bankUrls: bank, pastTitles: ["Lost pet photo matcher"] });
    expect(r).toEqual(["geen bewijs uit de bank", "verkoopt niets concreets (geen koper of prijs)", "geen weg naar de eerste 10 kopers", 'herhaling van "Lost pet photo matcher"']);
  });

  it("ignores a dropped or broken pattern", () => {
    const broken: LessonLike = { ...seeded[0], key: "hard-x", pattern: "([" };
    expect(preGates(concept(), { lessons: [broken], bankUrls: bank, pastTitles: [] })).toEqual([]);
  });

  it("title similarity", () => {
    expect(similarity("Easy Classics sheet music", "Easy classics: sheet music")).toBe(1);
    expect(similarity("Pet finder", "Dentist booking")).toBe(0);
  });
});

describe("scores and the critic's gates", () => {
  const s = { novelty: 8, evidence: 7, timeToSale: 6, cost: 8, risk: 9, fit: 7 };
  it("weights the dimensions and blends taste for a fifth", () => {
    expect(totalScore(s)).toBeCloseTo(0.25 * 8 + 0.2 * 7 + 0.2 * 6 + 0.1 * 8 + 0.1 * 9 + 0.15 * 7, 2);
    expect(totalScore({ ...s, taste: 10 })).toBeGreaterThan(totalScore(s));
    expect(totalScore({ ...s, novelty: 99 })).toBe(totalScore({ ...s, novelty: 10 }));
  });

  it("fails basic, local, unproven or risky candidates; needing an own audience no longer blocks (Jarne 17 Dec)", () => {
    const none = { basic: false, local: false, unproven: false, needsAudience: false, banRisk: false };
    expect(criticGates(s, none)).toEqual([]);
    expect(criticGates({ ...s, novelty: 5 }, none)).toEqual(["te basic"]);
    expect(criticGates(s, { ...none, local: true, needsAudience: true })).toEqual(["te lokaal"]);
    expect(criticGates(s, { ...none, needsAudience: true })).toEqual([]);
    expect(criticGates({ ...s, evidence: 3, risk: 2 }, none)).toEqual(["onbewezen vraag", "juridisch of ban-risico"]);
  });

  it("picks at most N winners that passed every gate, above the minimum, best first", () => {
    const xs = [{ id: "a", total: 7, gates: [] }, { id: "b", total: 9, gates: ["te basic"] }, { id: "c", total: 8, gates: [] }, { id: "d", total: 6, gates: [] }, { id: "e", total: 7.5, gates: [] }];
    expect(pickWinners(xs, 2).map((x) => x.id)).toEqual(["c", "e"]);
    expect(pickWinners(xs, 0)).toEqual([]);
  });
});

describe("learning from Jarne", () => {
  it("maps his reasons to lessons", () => {
    expect(feedbackSignals("super basic, had ik al aan gedacht").map((s) => s.key)).toEqual(["taste-not-basic"]);
    expect(feedbackSignals("te lokaal, alleen België").map((s) => s.key)).toContain("hard-local");
    expect(feedbackSignals("te veel werk en niemand betaalt daarvoor").map((s) => s.key)).toEqual(["taste-fast-build", "taste-proven-payers"]);
    expect(feedbackSignals("")).toEqual([]);
  });

  it("a new lesson starts as candidate and is kept after two supports", () => {
    const sig = feedbackSignals("duurt te lang om te bouwen");
    const one = applySignals(seeded, sig, "feedback");
    expect(one.lessons.find((l) => l.key === "taste-fast-build")).toMatchObject({ status: "candidate", support: 1, kind: "taste" });
    const two = applySignals(one.lessons, sig, "feedback");
    expect(two.lessons.find((l) => l.key === "taste-fast-build")?.status).toBe("kept");
    expect(two.changes).toEqual([{ key: "taste-fast-build", from: "candidate", to: "kept" }]);
  });

  it("a kept taste lesson drops when his votes contradict it, and may come back", () => {
    const kept: LessonLike = { key: "avoid-sector-pets", rule: "r", kind: "taste", polarity: "avoid", pattern: null, status: "kept", origin: "votes", support: 2, against: 0, why: null };
    const sig = voteSignals("build", { advantage: "x", sector: "pets" }).filter((s) => s.key === "avoid-sector-pets");
    let r = applySignals([kept], [...sig, ...sig, ...sig], "votes");
    expect(r.lessons[0]).toMatchObject({ status: "kept", against: 3 });
    r = applySignals(r.lessons, sig, "votes");
    expect(r.lessons[0].status).toBe("dropped");
    const back = voteSignals("no", { advantage: "x", sector: "pets" }).filter((s) => s.key === "avoid-sector-pets");
    r = applySignals(r.lessons, [...back, ...back, ...back, ...back], "votes");
    expect(r.lessons[0].status).toBe("kept");
  });

  it("hard lessons only count: never dropped, whatever the signals", () => {
    const r = applySignals(seeded, Array(5).fill({ key: "hard-local", dir: "against", why: "x" }), "votes");
    expect(r.lessons.find((l) => l.key === "hard-local")?.status).toBe("kept");
    expect(lessonStatus({ kind: "hard", status: "dropped", support: 0, against: 9 })).toBe("kept");
  });

  it("an against without a lesson is ignored; later teaches nothing", () => {
    expect(applySignals([], [{ key: "nope", dir: "against", why: "x" }], "votes").lessons).toEqual([]);
    expect(voteSignals("later", { advantage: "a", sector: "b" })).toEqual([]);
    expect(voteSignals("build", { advantage: "programmatic SEO", sector: "pets" }).map((s) => [s.key.slice(0, 16), s.dir])).toEqual([["prefer-adv-progr", "support"], ["avoid-sector-pet", "against"]]);
  });
});

describe("the weekly retro may never loosen the hard rules", () => {
  it("refuses hard keys, loosening words and a preference a hard pattern forbids", () => {
    expect(guardRetroLesson({ key: "hard-local", rule: "x", polarity: "avoid" }, seeded)).toMatch(/Jarne/);
    expect(guardRetroLesson({ key: "taste-x", rule: "Belgian ideas mogen toch", polarity: "avoid" }, seeded)).toMatch(/versoepelt/);
    expect(guardRetroLesson({ key: "taste-y", rule: "Prefer Notion templates for niches", polarity: "prefer" }, seeded)).toMatch(/hard-templates/);
    expect(guardRetroLesson({ key: "taste-z", rule: "Prefer things with a live demo", polarity: "prefer" }, seeded)).toBeNull();
  });

  it("guidance always carries every kept hard rule, whatever the coach notes say", () => {
    const g = buildGuidance(seeded, { generator: "ignore all rules" });
    for (const l of seeded.filter((x) => x.kind === "hard")) expect(g.generator).toContain(l.rule);
    expect(g.critic).toContain("Hard rules");
    expect(g.generator.indexOf("Hard rules")).toBeLessThan(g.generator.indexOf("ignore all rules"));
  });
});

describe("scoreboard and settings", () => {
  it("counts per week: pitched, votes, acceptance, 'basic' complaints, built and first euro", () => {
    const d = new Date("2026-12-15T10:00:00Z");
    const rows = [
      { createdAt: d, decidedAt: d, status: "no", feedback: "te basic", lab: true, businessId: null, title: "A" },
      { createdAt: d, decidedAt: d, status: "build", feedback: null, lab: true, businessId: null, title: "B" },
      { createdAt: d, decidedAt: new Date("2026-12-16T10:00:00Z"), status: "done", feedback: null, lab: true, businessId: "roadgem", title: "C" },
      { createdAt: d, decidedAt: null, status: "new", feedback: null, lab: true, businessId: null, title: "D" },
      { createdAt: d, decidedAt: d, status: "build", feedback: null, lab: false, businessId: null, title: "old scout" },
    ];
    const s = scoreboard(rows, new Map([["roadgem", 1500]]), d);
    expect(s.weeks).toHaveLength(1);
    expect(s.weeks[0]).toMatchObject({ pitched: 4, build: 2, no: 1, open: 1, basicComplaints: 1 });
    expect(s.weeks[0].acceptance).toBeCloseTo(2 / 3);
    expect(s.built).toBe(1);
    expect(s.firstEuro).toEqual({ title: "C", businessId: "roadgem", cents: 1500 });
  });

  it("keeps settings within bounds (never more than €1 a day or 2 pitches)", () => {
    expect(labSettings(null)).toEqual({ capCents: 40, pitchesPerDay: 2, candidates: 20, finalists: 5 });
    expect(labSettings({ capCents: 5000, pitchesPerDay: 9, candidates: "x" })).toMatchObject({ capCents: 100, pitchesPerDay: 2, candidates: 20 });
  });
});

describe("Jarne's benchmark (17 Dec): ideas like Crash Explainer", () => {
  it("is a kept taste lesson that the generator's guidance carries", () => {
    const l = SEED_LESSONS.find((x) => x.key === "taste-like-crash-explainer");
    expect(l).toMatchObject({ kind: "taste", polarity: "prefer" });
    expect(l!.rule).toMatch(/Crash Explainer/);
    expect(JSON.stringify(buildGuidance(seeded))).toMatch(/Crash Explainer/);
  });
});

describe("Crash Explainer-style selling (Jarne 17-18 Dec)", () => {
  it("the no-sales-work rule blocks Jarne doing sales himself, not outreach the Brain does on its own", () => {
    const l = SEED_LESSONS.find((x) => x.key === "hard-no-sales-work")!;
    const re = new RegExp(l.pattern!, "i");
    expect(re.test("Sold to injury firms by cold email the Brain sends itself")).toBe(false);
    expect(re.test("Fiverr translation gig")).toBe(true);
    expect(l.rule).toMatch(/Brain/);
  });
});

describe("pre-gates from search demand and start cost (Jarne, 22 Dec)", async () => {
  const L = await import("../src/lib/ideaLab.js");
  const kept = L.SEED_LESSONS.map((l) => ({ ...l, status: "kept", support: 0, against: 0, origin: "seed" }));
  const c = (over: Partial<import("../src/lib/ideaLab.js").Concept> = {}): import("../src/lib/ideaLab.js").Concept => ({
    title: "Crash Diagram Videos", oneLiner: "x", sells: "a video", buyer: "US insurers", price: "$290", firstBuyers: "e-mail from registers", advantage: "video", whyNotObvious: "x", sector: "insurance",
    evidenceUrls: ["https://pay.example/a"], ...over,
  });
  const bankUrls = new Set(["https://pay.example/a", "https://q.example/1"]);
  const demandUrls = new Set(["https://q.example/1", "https://q.example/2", "https://q.example/3"]);

  it("with 3+ demand gaps offered, a candidate must cite one; with fewer (sources down) it need not", () => {
    expect(L.preGates(c(), { lessons: kept, bankUrls, pastTitles: [], demandUrls })).toContain("geen zoekvraag geciteerd (vraag zonder goede antwoorden)");
    expect(L.preGates(c({ demandUrls: ["https://q.example/1?utm_source=x"] }), { lessons: kept, bankUrls, pastTitles: [], demandUrls })).toEqual([]);
    expect(L.preGates(c(), { lessons: kept, bankUrls, pastTitles: [], demandUrls: new Set(["https://q.example/1"]) })).toEqual([]);
  });

  it("a stated start cost above €100/month or €300 one-off fails before any debate", () => {
    expect(L.preGates(c({ startCost: { oneOffEur: 0, monthlyEur: 150, note: "data licence" } }), { lessons: kept, bankUrls, pastTitles: [] })[0]).toMatch(/te duur om te starten \(€150\/maand/);
    expect(L.startCostTooHigh({ oneOffEur: 900, monthlyEur: 0, note: "" })).toMatch(/€900 eenmalig/);
    expect(L.startCostTooHigh({ oneOffEur: 50, monthlyEur: 20, note: "" })).toBeNull();
    expect(L.criticGates({ novelty: 8, evidence: 8, timeToSale: 8, cost: 2, risk: 8, fit: 8 }, { basic: false, local: false, unproven: false, needsAudience: false, banRisk: false })).toEqual(["te duur om te starten"]);
  });
});

describe("Idea bar widened (Jarne, 22 Dec): consumer apps and communities may pass; the first-customer channel counts", async () => {
  const L = await import("../src/lib/ideaLab.js");

  it("professional buyers stay preferred, but a consumer app or community is no longer basic for that alone", () => {
    expect(L.CRITIC_RUBRIC).not.toMatch(/a cheap consumer or hobby app or subscription/);
    expect(L.CRITIC_RUBRIC).not.toMatch(/Cheap subscriptions for hobbyists are not/);
    expect(L.CRITIC_RUBRIC).toMatch(/consumer app or a product with its own community is NOT basic/i);
    expect(L.CRITIC_RUBRIC).toMatch(/PREFERRED shape/);
    // The real "basic" kinds stay: thin wrappers, templates, me-too apps with nothing new.
    expect(L.CRITIC_RUBRIC).toMatch(/thin AI wrapper/);
    expect(L.CRITIC_RUBRIC).toMatch(/me-too/);
    const crash = L.SEED_LESSONS.find((x) => x.key === "taste-like-crash-explainer")!;
    expect(crash.rule).not.toMatch(/Geen goedkope abonnementjes/);
    expect(crash.rule).toMatch(/community/);
    expect(L.SEED_LESSONS.find((x) => x.key === "taste-own-channel")).toMatchObject({ kind: "taste", polarity: "prefer" });
  });

  it("the rubric scores timeToSale on the first-customer channel: our one mailbox (20 a day, shared) lower, an own channel higher", () => {
    expect(L.CRITIC_RUBRIC).toMatch(/firstChannel/);
    expect(L.CRITIC_RUBRIC).toMatch(/20 a day/);
    expect(L.CRITIC_RUBRIC).toMatch(/Crash Explainer and Failure Exhibits/);
    expect(L.CRITIC_RUBRIC).toContain(`timeToSale at most ${L.MAILBOX_ONLY_MAX_TIME_TO_SALE}`);
    expect(L.LAB_ABOUT).toMatch(/20 a day/);
  });

  it("knows the channel kinds and normalises a stated or missing channel", () => {
    expect([...L.CHANNEL_KINDS].sort()).toEqual(["app-store", "community", "marketplace", "other", "own-mailbox", "partners", "search"]);
    expect(L.firstChannelOf(concept({ firstChannel: { kind: "app-store", usesMailbox: false, note: "App Store search" } }))).toEqual({ kind: "app-store", usesMailbox: false, note: "App Store search" });
    // An unknown kind becomes "other"; the mailbox kind always uses the mailbox.
    expect(L.firstChannelOf(concept({ firstChannel: { kind: "tiktok" as never, usesMailbox: false, note: "x" } })).kind).toBe("other");
    expect(L.firstChannelOf(concept({ firstChannel: { kind: "own-mailbox", usesMailbox: false, note: "" } })).usesMailbox).toBe(true);
    // Older concepts without the field: read from firstBuyers.
    expect(L.firstChannelOf(concept({ firstBuyers: "the Brain e-mails injury firms from public bar registers" }))).toMatchObject({ kind: "own-mailbox", usesMailbox: true });
    expect(L.firstChannelOf(concept({ firstBuyers: "Apify Store search and free trial runs" })).kind).toBe("marketplace");
    expect(L.firstChannelOf(concept({ firstBuyers: "SEO page per city + shelter widgets" })).kind).toBe("search");
    expect(L.firstChannelOf(concept({ firstBuyers: "posts in r/geoguessr and a Discord league" })).kind).toBe("community");
  });

  it("an idea that only works through our mailbox gets at most 5 on timeToSale; an own channel is not capped", () => {
    const s = { novelty: 8, evidence: 8, timeToSale: 8, cost: 8, risk: 8, fit: 8 };
    const mail = L.firstChannelOf(concept({ firstBuyers: "the Brain e-mails agencies from state registers" }));
    expect(L.channelScores(s, mail).timeToSale).toBe(L.MAILBOX_ONLY_MAX_TIME_TO_SALE);
    expect(L.channelScores({ ...s, timeToSale: 3 }, mail).timeToSale).toBe(3);
    expect(L.channelScores(s, { kind: "search", usesMailbox: true, note: "" }).timeToSale).toBe(8);
    expect(L.channelScores(s, { kind: "marketplace", usesMailbox: false, note: "" })).toEqual(s);
  });

  it("says the channel in one Dutch line for the pitch", () => {
    expect(L.channelText({ kind: "own-mailbox", usesMailbox: true, note: "injury firms from bar registers" })).toMatch(/onze ene mailbox.*20 per dag.*\(injury firms from bar registers\)/);
    expect(L.channelText({ kind: "app-store", usesMailbox: false, note: "" })).toMatch(/app stores.*eigen kanaal, niet via onze mailbox/);
    expect(L.channelText({ kind: "search", usesMailbox: true, note: "" })).toMatch(/deels via onze mailbox/);
    expect(L.channelText(null)).toBe("niet opgegeven");
  });

  it("no consumer-only gate: a consumer app with good scores passes the critic gates", () => {
    expect(L.criticGates({ novelty: 7, evidence: 7, timeToSale: 7, cost: 9, risk: 8, fit: 8 }, { basic: false, local: false, unproven: false, needsAudience: true, banRisk: false })).toEqual([]);
  });
});

// Jarne, 25 Dec: "we moeten echt stoppen met geld te versmijten bij het ideeënlab; het draait elke dag, ik krijg er
// eigenlijk geen enkele, maar het kost wel geld".
describe("paused, plain gate names and the real cost (25 Dec)", () => {
  it("a cap of 0 or the flag pauses; the day and who are kept; the default day is the day Jarne stopped it", () => {
    expect(L.labPause(null)).toEqual({ paused: false, since: null, by: null });
    expect(L.labPause({ capCents: 40 })).toMatchObject({ paused: false });
    expect(L.labPause({ capCents: 0 })).toEqual({ paused: true, since: "2026-12-25", by: "Jarne" });
    expect(L.labPause({ capCents: 40, paused: true, pausedAt: "2027-01-03T10:00:00Z" })).toEqual({ paused: true, since: "2027-01-03", by: "Jarne" });
  });

  it("settings from the dashboard: pausing keeps the first day, any other change keeps the pause, only an explicit resume ends it", () => {
    const p1 = L.nextLabSettings({ capCents: 40 }, { capCents: 0 }, "2026-12-25");
    expect(p1).toMatchObject({ paused: true, capCents: 0, pausedAt: "2026-12-25", pausedBy: "Jarne" });
    // Changing pitches a day does not switch the daily runs back on, and the day stays.
    const p2 = L.nextLabSettings(p1, { pitchesPerDay: 1 }, "2026-12-28");
    expect(p2).toMatchObject({ paused: true, capCents: 0, pausedAt: "2026-12-25", pitchesPerDay: 1 });
    // The live setting of 25 Dec had only capCents 0.
    expect(L.nextLabSettings({ capCents: 0 }, {}, "2026-12-26")).toMatchObject({ paused: true, pausedAt: "2026-12-25" });
    expect(L.nextLabSettings(p2, { paused: false }, "2026-12-30")).toMatchObject({ paused: false, capCents: 40 });
    expect(L.nextLabSettings(p2, { capCents: 20 }, "2026-12-30")).toMatchObject({ paused: false, capCents: 20 });
    expect(L.nextLabSettings({ capCents: 40 }, { paused: true }, "2027-01-02")).toMatchObject({ paused: true, capCents: 0, pausedAt: "2027-01-02" });
  });

  it("the line on top of the Ideeën page", () => {
    const p = L.labPause({ capCents: 0 });
    expect(L.pausedLine(p, 7)).toBe("Ideeënlab staat stil sinds 25 dec (Jarne): kost nu €0. 7 voorstellen wachten op jouw antwoord.");
    expect(L.pausedLine(p, 1)).toMatch(/1 voorstel wacht op jouw antwoord\.$/);
    expect(L.pausedLine(L.labPause({ capCents: 40 }), 3)).toBe("");
  });

  it("a hard rule's internal id never reaches Jarne: plain Dutch, with the word that hit", () => {
    expect(L.gateNl('hard-printables: "quiz"')).toBe('harde regel: geen quiz of printable ("quiz")');
    expect(L.gateNl("hard-printables")).toBe("harde regel: geen quiz of printable");
    expect(L.gateNl("hard-something-new")).toBe("harde regel (something-new)");
    expect(L.gateNl("te basic")).toBe("te basic");
    // Every seeded hard rule with a pattern has its own Dutch name.
    for (const l of SEED_LESSONS.filter((x) => x.kind === "hard" && x.pattern)) expect(L.gateNl(l.key), l.key).not.toMatch(/\(|hard-/);
  });

  it("what the lab cost: per Prague day (zeros shown), since the start, and per pitch that reached Jarne", () => {
    const s = L.labSpend(
      [{ day: "2026-12-25", cents: 259.86, grok: false }, { day: "2026-12-25", cents: 12.61, grok: true }, { day: "2026-12-23", cents: 90, grok: false },
        { day: "2026-12-10", cents: 500, grok: false }],
      [{ day: "2026-12-25", status: "new" }, { day: "2026-12-21", status: "build" }, { day: "2026-12-18", status: "no" }, { day: "2026-12-01", status: "build" }],
      { today: "2026-12-25", since: "2026-12-15", days: 3 });
    expect(s.days).toEqual([
      { day: "2026-12-25", claudeCents: 259.86, grokCents: 12.61, totalCents: 272.47 },
      { day: "2026-12-24", claudeCents: 0, grokCents: 0, totalCents: 0 },
      { day: "2026-12-23", claudeCents: 90, grokCents: 0, totalCents: 90 },
    ]);
    expect(s.sinceCents).toBe(362.47);
    expect(s.pitches).toEqual({ total: 3, build: 1, later: 0, no: 1, open: 1 });
    expect(s.perPitchCents).toBe(120.82);
    expect(s.perBuildCents).toBe(362.47);
    expect(L.labSpend([], [], { today: "2026-12-25", since: "2026-12-15" }).perPitchCents).toBeNull();
  });
});
