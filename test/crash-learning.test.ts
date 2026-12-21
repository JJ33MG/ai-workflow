// Crash Explainer on the shared learning loop, pure parts: KPIs from our own sent e-mails, replies, bounces, opt-outs,
// complaints and orders; the paper study by subject line, firm type and send hour; segments per country, state and
// sending domain with their lessons; the hard rules (volume, countries, honest subjects); its night schedule.
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { SCHEDULE } from "../src/scheduler.js";
import { experimentGates } from "../src/lib/learningLoop.js";
import { CRASH_HARD_LESSONS, CRASH_KPIS, CRASH_LENSES, type CrashEmailIn, crashGroupSignals, crashMetrics, crashRows, crashStudy, firmType, subjectFeatures } from "../src/lib/crashLearning.js";
import { clashes, nightTimes } from "./scheduleHelper.js";

const NOW = new Date("2026-12-16T02:03:00Z");
const at = (daysAgo: number, hourUtc = 15) => new Date(Date.UTC(2026, 11, 16 - daysAgo, hourUtc));

/** 60 sent e-mails: 30 to Texas with question subjects (6 replies), 30 to Ohio with statements (1 reply, 4 bounces). */
function sample() {
  const emails: CrashEmailIn[] = [];
  const events: { emailId: string; kind: string }[] = [];
  for (let i = 0; i < 60; i++) {
    const tx = i < 30;
    const id = `e${i}`;
    emails.push({ id, subject: tx ? "A crash animation for your next case?" : "Crash animations for Ohio injury firms in 72 hours", sentAt: at(4 + (i % 8), tx ? 14 : 19), mailbox: i % 2 ? "jarne@crashmail.com" : "hello@crashvid.com",
      lead: { firmName: i % 3 ? "Smith & Jones Law Group" : "Law Office of Ann Smith", email: `info@firm${i}.com`, city: tx ? "Austin" : "Columbus", state: tx ? "TX" : "OH", country: "US", timeZone: tx ? "America/Chicago" : "America/New_York" } });
    if (tx && i < 6) events.push({ emailId: id, kind: "reply" });
    if (!tx && i === 30) events.push({ emailId: id, kind: "reply" });
    if (!tx && i >= 50 && i < 54) events.push({ emailId: id, kind: "hard_bounce" });
    if (i === 40) events.push({ emailId: id, kind: "unsubscribe" });
  }
  // A recent e-mail (2 days old) counts for the KPIs but not yet in the study.
  emails.push({ id: "new", subject: "Hello?", sentAt: at(2), mailbox: "hello@crashvid.com", lead: { firmName: "New Firm PLLC", email: "info@new.com", city: "Austin", state: "TX", country: "US", timeZone: "America/Chicago" } });
  events.push({ emailId: "new", kind: "complaint" });
  const orders = [{ email: "partner@firm1.com", createdAt: at(1), status: "new" }, { email: "x@gmail.com", createdAt: at(3), status: "new" }, { email: "y@other.com", createdAt: at(40), status: "delivered" }, { email: "z@firm2.com", createdAt: at(1), status: "cancelled" }];
  return { emails, events, orders };
}

describe("Crash Explainer learning (pure)", () => {
  it("firm type and subject features", () => {
    expect(firmType("Law Office of Ann Smith")).toBe("solo");
    expect(firmType("Ann Smith, Attorney at Law")).toBe("solo");
    expect(firmType("Smith & Jones Law Group")).toBe("group");
    expect(firmType("Morgan & Morgan, P.A.")).toBe("group");
    expect(firmType("Acme")).toBe("other");
    const f = subjectFeatures("A crash animation for Smith in Austin?", { firmName: "Smith & Jones Law Group", city: "Austin", state: "TX" });
    expect(f).toEqual({ question: true, firm: true, place: true, short: true, video: true });
    expect(subjectFeatures("Quick note", { firmName: "The Law Office of Bo", city: null, state: "TX" })).toEqual({ question: false, firm: false, place: false, short: true, video: false });
  });

  it("rows join replies, bounces, opt-outs, complaints and orders from the same firm domain (not free mail, not cancelled)", () => {
    const { emails, events, orders } = sample();
    const rows = crashRows(emails, events, orders);
    expect(rows.filter((r) => r.replied)).toHaveLength(7);
    expect(rows.filter((r) => r.bounced)).toHaveLength(4);
    expect(rows.find((r) => r.id === "e1")?.ordered).toBe(true);
    expect(rows.find((r) => r.id === "e2")?.ordered).toBe(false);
    expect(rows.find((r) => r.id === "e1")?.sendHour).toBe(8); // 14:00 UTC in Chicago
  });

  it("KPIs over 7, 14 and 30 days", () => {
    const { emails, events, orders } = sample();
    const m = crashMetrics(crashRows(emails, events, orders), orders, NOW);
    expect(Object.keys(m).sort()).toEqual(CRASH_KPIS.map((k) => k.key).sort());
    // sent 3.3 to 10.5 days ago: the first half of each 8-day cycle is within 7 days (32), plus the new one
    expect(m.sent_7d).toBe(33);
    expect(m.reply_pct_14d).toBeCloseTo((7 / 61) * 100, 1);
    expect(m.bounce_pct_14d).toBeCloseTo((4 / 61) * 100, 1);
    expect(m.complaint_pct_14d).toBeCloseTo((1 / 61) * 100, 1);
    expect(m.orders_30d).toBe(2);
    expect(m.orders_per_100_30d).toBeCloseTo((1 / 61) * 100, 1);
    expect(Object.values(crashMetrics([], [], NOW)).filter((v) => v !== null)).toEqual([0, 0]);
  });

  it("paper study: question subjects win; only e-mails at least 3 days old; segment tables", () => {
    const { emails, events, orders } = sample();
    const s = crashStudy(crashRows(emails, events, orders), NOW);
    expect(s.sample).toMatch(/^60 /);
    expect(s.findings.find((f) => f.key === "subject-question")).toMatchObject({ nA: 30, nB: 30, verdict: "a" });
    expect(s.findings.find((f) => f.key === "subject-place")?.verdict).toBe("b");
    expect(s.groups.map((g) => g.title)).toEqual(["Per land", "Per staat", "Per soort kantoor", "Per verzenddomein"]);
    expect(s.groups[1].rows.find((r) => r[0] === "TX")).toEqual(["TX", "30", "20%", "0%", "0%", "0", "1"]);
  });

  it("segment lessons: Texas replies more, Ohio bounces more", () => {
    const { emails, events, orders } = sample();
    const sig = crashGroupSignals(crashRows(emails, events, orders), NOW, "week 51");
    expect(sig).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "taste-paper-reply-state-tx", dir: "support", polarity: "prefer" }),
      expect.objectContaining({ key: "taste-paper-reply-state-oh", dir: "against" }),
      expect.objectContaining({ key: "taste-paper-bounce-state-oh", dir: "support", polarity: "avoid" }),
    ]));
  });

  it("A/B of the first e-mail (21 Dec): v2 against v1; a follow-up counts for its first e-mail's version; older mails stay out", () => {
    const { emails, events, orders } = sample();
    // the 30 Texas mails are v2 (6 replies), the 30 Ohio mails v1 (1 reply); the 2-day-old one has no version
    const tagged = emails.map((e, i) => (e.id === "new" ? e : { ...e, variant: i < 30 ? "v2" : "v1" }));
    tagged.push({ id: "fu1", subject: "x", sentAt: at(4), mailbox: "hello@crashvid.com", followsId: "e31", variant: null, lead: tagged[31].lead });
    const rows = crashRows(tagged, events, orders);
    expect(rows.find((r) => r.id === "fu1")?.variant).toBe("v1");
    expect(rows.find((r) => r.id === "new")?.variant).toBeNull();
    const f = crashStudy(rows, NOW).findings.find((x) => x.key === "draft-variant");
    expect(f).toMatchObject({ nA: 30, nB: 31, verdict: "a" });
    expect(crashStudy(crashRows(emails, events, orders), NOW).findings.find((x) => x.key === "draft-variant")).toMatchObject({ nA: 0, nB: 0 });
  });

  it("hard rules block volume changes, new countries and deceptive subjects", () => {
    const lessons = CRASH_HARD_LESSONS.map((l) => ({ ...l, status: "kept", support: 0, against: 0, origin: "seed" }));
    const o = { kpis: CRASH_KPIS, pastTitles: [], lessons };
    const base = { title: "t", hypothesis: "h", metric: "reply_pct_14d", durationDays: 14 };
    expect(experimentGates({ ...base, action: "Increase the volume to 300 e-mails per day" }, o).join()).toMatch(/hard-crash-volume/);
    expect(experimentGates({ ...base, action: "Skip the warm-up for the new mailbox" }, o).join()).toMatch(/hard-crash-volume/);
    expect(experimentGates({ ...base, action: "Try new countries like Australia" }, o).join()).toMatch(/hard-crash-countries/);
    expect(experimentGates({ ...base, action: "Start the subject with Re: to look like a reply" }, o).join()).toMatch(/hard-crash-honest/);
    expect(experimentGates({ ...base, action: "Ask a short question in the subject for Texas firms" }, o)).toEqual([]);
    expect(CRASH_LENSES.length).toBeGreaterThanOrEqual(8);
  });

  it("runs on the Crash Explainer agent at night without clashing, never as a chat task", () => {
    const a = agents.get("crash-explainer");
    const mine = SCHEDULE.filter((s) => s.agentId === "crash-explainer" && s.type.startsWith("learn_"));
    expect(mine.map((s) => s.type)).toEqual(["learn_daily", "learn_propose", "learn_retro"]);
    for (const s of mine) {
      expect(a?.handlers[s.type]).toBeTypeOf("function");
      expect(a?.chatTasks).not.toContain(s.type);
      expect(nightTimes(s.cron), s.cron).toBe(true);
      expect(clashes(s, SCHEDULE), s.cron).toEqual([]);
    }
  });
});
