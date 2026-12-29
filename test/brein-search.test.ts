// "Vraag het" on the real rules (Jarne, 29 Dec): plain Dutch questions give the right rule on top, free and instantly.
import { describe, expect, it } from "vitest";
import { ask, breinFor, businessesIn, clause, plainRule, ruleItems, ruleSearchDocs, type BreinDoc } from "../src/lib/brein.js";
import { parseNote, readNotes } from "../src/lib/breinNotes.js";

const now = new Date("2026-12-29T20:00:00Z");
const notes = readNotes();
const items = ruleItems(notes, now);
const docs = ruleSearchDocs(notes, now);
const top = (q: string) => ask(q, docs, { now, k: 3 })[0];

describe("asking the real rules", () => {
  it.each([
    ["3D huis", /PlotFlight needs one complete example film/, /3D/],
    ["plattegrond niet verplicht", /PlotFlight needs one complete example film/, /plattegrond met maten is niet verplicht/],
    ["hoeveel mails per dag", /Mail volume/, /50 a day|50/],
    ["waarom geen drie what if per dag", /What If long videos/, /no third slot/],
    ["wie mag mijn huis zien", /Privacy/, /never Jarne's own home/],
    ["mag het ideeënlab draaien", /Ideeënlab stands still/, /./],
    ["wanneer worden the sticks geupload", /Consistent production/, /Sticks/],
    ["mag ik geld uitgeven", /Autonomy widened/, /€20/],
  ])("%s", (q, rule, words) => {
    const a = top(q);
    expect(a.title).toMatch(rule);
    expect(a.quotes.join(" ")).toMatch(words);
    expect(a.date).toMatch(/^2026-12-/);
  });
  it("gives nothing for a question no rule answers, and each rule once", () => {
    expect(ask("hoe laat vertrekt de trein naar Oostende", docs, { now })).toEqual([]);
    const t = ask("mails per dag crash explainer", docs, { now, k: 8 }).map((a) => `${a.note}|${a.title}`);
    expect(new Set(t).size).toBe(t.length);
  });
});

describe("what an agent reads", () => {
  const thought = (id: string, date: string, business: string, quote: string): BreinDoc => ({ id, source: "gedachte", kind: "gedachte", said: true, date, business: [business], link: "#brein", quote });
  const lesson = (agentId: string, quote: string): BreinDoc => ({ id: quote, source: "lesson", kind: "les", said: false, agentId, status: "bewezen", date: "2026-12-27", business: ["whatif"], link: "#experiments", quote });

  it("holds the business's newest decisions and stays within its budget, for every business", () => {
    for (const b of [null, "roadgem", "whatif", "plotflight", "crash-explainer", "cartoon-content", "black-box-files", "beleggen", "apify-store", "games"]) {
      for (const maxChars of [2200, 5200]) {
        const r = breinFor({ agentId: "x", businessId: b, now, items, docs, question: "mails per dag", maxChars });
        expect(r.text.length, `${b}`).toBeLessThanOrEqual(maxChars + 250);
        expect(r.stable).toMatch(/WHAT JARNE DECIDED/);
      }
    }
    expect(breinFor({ agentId: "x", businessId: "whatif", now, items, docs }).stable).toMatch(/no third slot/);
    expect(breinFor({ agentId: "x", businessId: "roadgem", now, items, docs }).stable).toMatch(/Tom and Nina/);
  });
  it("keeps the first part the same whatever the question, so the prompt stays cached", () => {
    const one = breinFor({ agentId: "x", businessId: "plotflight", now, items, docs, question: "3D huis" });
    const two = breinFor({ agentId: "x", businessId: "plotflight", now, items, docs, question: "hoeveel mails per dag" });
    expect(one.stable).toBe(two.stable);
    expect(one.moment).not.toBe(two.moment);
  });
  it("leaves a replaced rule out", () => {
    const r = breinFor({ agentId: "x", businessId: "roadgem", now, items, docs, maxChars: 40_000 });
    expect(items.some((i) => i.replaced)).toBe(true);
    expect(r.stable).not.toMatch(/daily format = story style/);
  });
  it("gives his recent thoughts and the colleagues' lessons, not its own and not another business's", () => {
    const extra = [thought("1", "2026-12-28", "whatif", "Iets met vulkanen"), thought("2", "2026-11-01", "whatif", "Oude gedachte"), thought("3", "2026-12-28", "roadgem", "Iets over campers"),
      lesson("yt-whatif", "Eigen les"), lesson("mkt-other", "Les van een collega")];
    const r = breinFor({ agentId: "yt-whatif", businessId: "whatif", now, items, docs: [...docs, ...extra], own: false });
    expect(r.moment).toMatch(/not an order[\s\S]*Iets met vulkanen/);
    expect(r.moment).toMatch(/Les van een collega/);
    expect(r.text).not.toMatch(/Eigen les|Oude gedachte|campers/);
  });
});

describe("small parts", () => {
  it("files a text on the businesses it names, and on none otherwise", () => {
    expect(businessesIn("de mails van crash explainer")).toEqual(["crash-explainer"]);
    expect(businessesIn("Plot flight moet ook in België")).toEqual(["plotflight"]);
    expect(businessesIn("road gem video en what-ifs").sort()).toEqual(["roadgem", "whatif"]);
    expect(businessesIn("het weer is mooi")).toEqual([]);
  });
  it("splits a rule into its dated decisions, newest first, without the quotes", () => {
    const n = parseNote("t", '---\ntitle: "T"\nbusiness: whatif\ntags: x\nupdated: 2026-12-29\n---\n- What If long (Jarne, 21 Dec: "elke week. Eén lange"): every week one long video. How it works: code in x. Later (Jarne, 25 Dec: "terug naar 2"): two uploads a day, no third one.\n');
    const r = ruleItems([n], now);
    expect(r.map((x) => [x.date, x.text])).toEqual([["2026-12-25", "Later: two uploads a day, no third one."], ["2026-12-21", "every week one long video."]]);
  });
  it("cuts at a clause and never in a word", () => {
    expect(clause("One two three. Four five six seven eight", 20)).toBe("One two three.");
    expect(clause("Eenheel langwoord en nog wat", 18)).toBe("Eenheel langwoord…");
    expect(plainRule('A rule (Jarne: "x (y) z") for all (really)')).toBe("A rule for all (really)");
  });
});
