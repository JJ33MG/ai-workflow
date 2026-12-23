// Verbeterlijst crash:no-replies (22 Dec: 53 mails, 0 replies): a measured A/B of the injury-firm mail. A = the current
// mail (v2), B = the free preview from their own case up front (v3, an offer that exists on crashexplainer.com). Arms are
// stable per lead, replies/positive replies/orders are counted per arm, and the decision rule is fixed in advance.
import { describe, expect, it } from "vitest";
import { SAMPLE_AB, abDecision, abStats, replyTone, sampleAbExperiment, sampleChoice } from "../src/lib/crashAb.js";
import { draftStyleIssues, draftPrompt, followUpEmail, wordCount } from "../src/lib/crashMail.js";
import { complianceIssues, crashSettings, draftSystem, finishEmail } from "../src/lib/crashExplainer.js";

const NOW = new Date("2027-01-20T12:00:00Z");
const DAY = 86_400_000;

describe("sampleChoice: which mail a lead gets", () => {
  it("before the test: the old v1/v2 split, no arm", () => {
    const c = sampleChoice("clx1", null);
    expect(["v1", "v2"]).toContain(c.variant);
    expect(c.experimentArm).toBeNull();
  });
  it("while it runs: stable per lead, about half each, A = v2 and B = v3, the arm recorded", () => {
    const exp = { id: "exp1", status: "running" };
    expect(sampleChoice("lead-a", exp)).toEqual(sampleChoice("lead-a", exp));
    const ids = Array.from({ length: 1000 }, (_, i) => `cm${i.toString(36)}lead${i * 7919}`);
    const picks = ids.map((id) => sampleChoice(id, exp));
    const b = picks.filter((p) => p.variant === "v3").length;
    expect(b).toBeGreaterThan(440);
    expect(b).toBeLessThan(560);
    for (const p of picks) expect(p.experimentArm).toBe(p.variant === "v3" ? "exp1:test" : "exp1:control");
  });
  it("after it: the winner for every lead", () => {
    expect(sampleChoice("x", { id: "e", status: "kept" })).toEqual({ variant: "v3", experimentArm: null });
    expect(sampleChoice("x", { id: "e", status: "dropped" })).toEqual({ variant: "v2", experimentArm: null });
  });
});

describe("replyTone: a positive reply from the first lines, never from our quoted mail", () => {
  it("reads interest", () => {
    for (const t of ["Yes, please send the link.", "Sure, send it over", "Interested. How much for a 3-case pack?", "Sounds good, tell me more"]) expect(replyTone(t)).toBe("positive");
  });
  it("reads a no", () => {
    for (const t of ["Not interested, thanks.", "No thank you", "Please remove us from your list", "We're all set.", "Not a fit for us"]) expect(replyTone(t)).toBe("negative");
  });
  it("neutral when it says neither, and the quoted original never counts", () => {
    expect(replyTone("Who is this?")).toBe("neutral");
    expect(replyTone("Forwarding to our case manager.\n\nOn Mon, Jan 4, Jarne wrote:\n> Want the link to send one case? Yes")).toBe("neutral");
    expect(replyTone("Thanks\n-----Original Message-----\nSure, send it")).toBe("neutral");
  });
});

const row = (arm: "A" | "B", daysAgo: number, o: { replied?: boolean; positive?: boolean; ordered?: boolean } = {}) =>
  ({ arm, sentAt: new Date(NOW.getTime() - daysAgo * DAY), replied: !!o.replied, positive: !!o.positive, ordered: !!o.ordered });
const many = (arm: "A" | "B", n: number, replies = 0, positive = 0, orders = 0, daysAgo = 5) =>
  Array.from({ length: n }, (_, i) => row(arm, daysAgo, { replied: i < replies, positive: i < positive, ordered: i < orders }));

describe("abStats: per arm sent, sent 3+ days ago, replies per 100", () => {
  it("counts rates only over mails old enough for an answer", () => {
    const s = abStats([...many("A", 10, 1), ...many("A", 5, 0, 0, 0, 1), ...many("B", 20, 2, 1, 1)], NOW);
    expect(s.A).toMatchObject({ sent: 15, matured: 10, replies: 1, per100: 10 });
    expect(s.B).toMatchObject({ sent: 20, matured: 20, replies: 2, positive: 1, orders: 1, per100: 10, positivePer100: 5 });
    expect(abStats([], NOW).A.per100).toBeNull();
  });
});

describe("abDecision: the rule fixed before the test starts", () => {
  const decide = (rows: ReturnType<typeof row>[]) => abDecision(abStats(rows, NOW));
  it("waits until each arm has 60 mails sent 3+ days ago", () => {
    const d = decide([...many("A", 60, 0), ...many("B", 59, 5, 5)]);
    expect(d).toMatchObject({ done: false, winner: null });
    expect(d.why).toMatch(/59\/60/);
  });
  it("B wins with 2+ replies and at least 1.5x A's rate", () => {
    expect(decide([...many("A", 60, 1), ...many("B", 60, 3)])).toMatchObject({ done: true, winner: "B" });
    expect(decide([...many("A", 60, 0), ...many("B", 60, 2)])).toMatchObject({ done: true, winner: "B" });
  });
  it("A stays when it wins the same way", () => {
    expect(decide([...many("A", 60, 3), ...many("B", 60, 1)])).toMatchObject({ done: true, winner: "A" });
  });
  it("no clear difference at 60: runs on to 120 per arm", () => {
    const d = decide([...many("A", 60, 1), ...many("B", 60, 1)]);
    expect(d).toMatchObject({ done: false, extended: true, winner: null });
    expect(d.why).toMatch(/120/);
  });
  it("still unclear at 120: positive replies, then replies, then orders decide; a full tie keeps A", () => {
    expect(decide([...many("A", 120, 1, 0), ...many("B", 120, 1, 1)])).toMatchObject({ done: true, winner: "B" });
    expect(decide([...many("A", 120, 0), ...many("B", 120, 1)])).toMatchObject({ done: true, winner: "B" });
    expect(decide([...many("A", 120, 0, 0, 1), ...many("B", 120, 0)])).toMatchObject({ done: true, winner: "A" });
    expect(decide([...many("A", 120, 0), ...many("B", 120, 0)])).toMatchObject({ done: true, winner: "A" });
  });
});

describe("sampleAbExperiment: recorded on the crash agent's learning loop", () => {
  it("has a hypothesis, the metric replies per 100 mails, the end condition and the decision rule", () => {
    const e = sampleAbExperiment(NOW);
    expect(e).toMatchObject({ agentId: "crash-explainer", lever: "mail_copy", execution: "auto", autonomous: true, status: "running", lessonKey: SAMPLE_AB.lessonKey, measureAfter: null });
    expect(e.hypothesis).toMatch(/preview/i);
    expect(e.metric).toBe("reply_pct_14d");
    expect((e.conditions as string[]).join(" ")).toMatch(/60/);
    expect((e.conditions as string[]).join(" ")).toMatch(/1,5x|1\.5x/);
  });
});

// ------------------------------------------------------------------ the B text and its checks
const b = {
  subject: "Houston truck crash preview",
  body: "Hi Doan team,\n\nFor your first disputed-fault truck case in Houston, send us the police report and diagram, and within 24 hours we e-mail you a free still from an illustrative animation of it. You pay nothing unless you want the full video.\n\nThe full video is a top-down replay with a timeline: $390, first draft in 72 hours, labelled as an illustration, not an expert reconstruction.\n\nWant the link to send one case?",
};

describe("v3 (B): the free preview up front, every check of A plus honesty about what is free", () => {
  it("a good B passes the style and compliance checks", () => {
    expect(wordCount(b.body)).toBeLessThanOrEqual(80);
    expect(draftStyleIssues(b, "v3")).toEqual([]);
    expect(complianceIssues(finishEmail(b, crashSettings({ postalAddress: "1 Main St, Austin, TX 78701" })), crashSettings({ postalAddress: "1 Main St, Austin, TX 78701" }))).toEqual([]);
  });
  it("never promises a free video, never asks for files by e-mail, always says free still, first case, illustration", () => {
    expect(draftStyleIssues({ ...b, body: b.body.replace("a free still from an illustrative animation of it", "a free 20-second sample animation") }, "v3")).toContain("offers a free video or animation (only a free still exists)");
    expect(draftStyleIssues({ ...b, body: b.body.replace("a free still", "a free video") }, "v3")).toContain("offers a free video or animation (only a free still exists)");
    expect(draftStyleIssues({ ...b, body: b.body.replace("send us the police report", "attach the police report") }, "v3")).toContain("asks for case files by e-mail (only through the order form)");
    expect(draftStyleIssues({ ...b, body: b.body.replace(" free still", " still") }, "v3")).toContain("does not say the preview is free");
    expect(draftStyleIssues({ ...b, body: b.body.replace("For your first disputed-fault", "For any disputed-fault") }, "v3")).toContain("does not say the preview is for a first case");
    expect(draftStyleIssues({ ...b, body: b.body.replace("as an illustration", "clearly").replace("an illustrative animation", "an animation") }, "v3")).toContain("does not say it is an illustration");
    expect(draftStyleIssues({ ...b, body: b.body.replace("free still from an illustrative animation of it", "free picture of it") }, "v3")).toContain("does not offer the preview still");
    expect(draftStyleIssues({ ...b, subject: "Houston disputed-fault truck crash preview" }, "v3")).toContain("subject over 40 characters");
  });
  it("its instructions keep the honest limits and only facts from the site", () => {
    const t = draftSystem("v3");
    expect(t).toMatch(/\$390/);
    expect(t).toMatch(/24 hours/);
    expect(t).toMatch(/first case/);
    expect(t).toMatch(/never a free video/i);
    expect(t).toMatch(/not an expert reconstruction/);
    expect(t).toMatch(/NO links/);
    expect(t).not.toBe(draftSystem("v2"));
  });
  it("its prompt keeps B short enough to pass (23 Dec: both B drafts held at 100+ words for listing the full video)", () => {
    const t = draftSystem("v3");
    expect(t).toMatch(/55-70 words/);
    expect(t).not.toMatch(/what the full video is/);
    // the shape the prompt now asks for fits under the hard line of 80 words
    const body = "Hi Stein team,\n\nFor your first disputed-fault car crash case in Maspeth, send the police report and crash diagram through our order form. Within 24 hours you get a free still from an illustrative animation of that crash.\n\nThe full video is $390, first draft in 72 hours, labelled as an illustration, not an expert reconstruction.\n\nWant the link to send one case?";
    expect(wordCount(body)).toBeLessThanOrEqual(70);
    expect(draftStyleIssues({ subject: "Maspeth car crash preview", body }, "v3")).toEqual([]);
  });
  it("its prompt greets like v2 and names no demo", () => {
    const p = draftPrompt({ firmName: "The Doan Law Firm", city: "Houston", state: "TX", country: "US", focus: "truck" }, "United States", "v3", "highway lane-change sideswipe");
    expect(p).toMatch(/Greet them as: Hi Doan team,/);
    expect(p).not.toMatch(/Demo to offer/);
  });
  it("its follow-up repeats the free preview, with the same checks", () => {
    const f = followUpEmail({ subject: b.subject, sentAt: new Date("2026-12-28T15:00:00Z") }, { firmName: "The Doan Law Firm", focus: "truck", country: "US" }, "America/Chicago", "v3");
    expect(f.subject).toBe(b.subject);
    expect(f.body).toMatch(/Hi Doan team,/);
    expect(f.body).toMatch(/free still/);
    expect(draftStyleIssues(f, "v3")).toEqual([]);
    expect(followUpEmail({ subject: "s", sentAt: new Date("2026-12-28T15:00:00Z") }, { firmName: "X", country: "US" }, "America/Chicago").body).toMatch(/short demo/);
  });
});
