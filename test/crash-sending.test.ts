// Crash Explainer sending, the pure rules (Jarne, 15 Dec: ~150 a day after a 3-4 week warm-up on 3 mailboxes):
// the warm-up curve per day, weekdays and the recipient's working hours only, the auto-pause thresholds, the
// List-Unsubscribe headers, plain text, and that nothing can leave under DRY_RUN or reach Telegram except via notify.ts.
import { readFile, readdir } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  SENDING_DEFAULTS, buildMessage, dailyPlan, deliver, globalPauseReason, inWorkingHours, listUnsubscribeHeaders, nextGapMs,
  pauseReason, renderForSend, sendingConfig, warmupCap, warmupDay,
} from "../src/lib/crashSending.js";
import { crashSiteUrl } from "../src/lib/crashExplainer.js";

const c = SENDING_DEFAULTS;

describe("warm-up caps per day", () => {
  it("starts at 10 per mailbox on day 1 and reaches 50 on day 25, never more", () => {
    expect(warmupCap(0, c)).toBe(0);
    expect(warmupCap(1, c)).toBe(10);
    expect(warmupCap(13, c)).toBe(30);
    expect(warmupCap(25, c)).toBe(50);
    expect(warmupCap(80, c)).toBe(50);
    for (let d = 1; d < 30; d++) expect(warmupCap(d + 1, c)).toBeGreaterThanOrEqual(warmupCap(d, c));
  });
  it("is configurable but a mailbox never goes above 50 a day", () => {
    const k = sendingConfig({ startPerMailbox: 5, capPerMailbox: 400, rampDays: 10 });
    expect(k.capPerMailbox).toBe(50);
    expect(warmupCap(1, k)).toBe(5);
    expect(warmupCap(10, k)).toBe(50);
  });
  it("counts only weekdays as warm-up days", () => {
    const start = new Date("2026-12-14T00:00:00Z");                      // Monday
    expect(warmupDay(start, new Date("2026-12-14T10:00:00Z"))).toBe(1);
    expect(warmupDay(start, new Date("2026-12-18T10:00:00Z"))).toBe(5);  // Friday
    expect(warmupDay(start, new Date("2026-12-20T10:00:00Z"))).toBe(5);  // Sunday: unchanged
    expect(warmupDay(start, new Date("2026-12-21T10:00:00Z"))).toBe(6);  // Monday
    expect(warmupDay(start, new Date("2026-12-13T10:00:00Z"))).toBe(0);
    expect(warmupDay(null, new Date())).toBe(0);
  });
  it("3 mailboxes: 30 on day 1, 150 when warm, trimmed to the daily target, nothing at weekends", () => {
    const at = (day: string) => new Date(`${day}T12:00:00Z`);
    const boxes = ["a", "b", "c"].map((address) => ({ address, warmupStart: new Date("2026-11-02T00:00:00Z"), active: true }));
    const fresh = boxes.map((b) => ({ ...b, warmupStart: new Date("2026-12-16T00:00:00Z") }));
    const sum = (p: Record<string, number>) => Object.values(p).reduce((a, b) => a + b, 0);
    expect(sum(dailyPlan(fresh, at("2026-12-16"), c))).toBe(30);
    expect(sum(dailyPlan(boxes, at("2026-12-16"), c))).toBe(150);
    expect(sum(dailyPlan(boxes, at("2026-12-16"), { ...c, dailyTarget: 120 }))).toBe(120);
    expect(sum(dailyPlan(boxes, at("2026-12-19"), c))).toBe(0);            // Saturday
    expect(dailyPlan([{ ...boxes[0], active: false }], at("2026-12-16"), c).a).toBe(0);
  });
});

describe("scheduling: weekdays and the recipient's working hours only", () => {
  it("uses the recipient's clock, Monday to Friday, 9:00-17:00", () => {
    const wed1500 = new Date("2026-12-16T15:00:00Z");
    expect(inWorkingHours(wed1500, "America/New_York", c)).toBe(true);     // 10:00
    expect(inWorkingHours(wed1500, "America/Los_Angeles", c)).toBe(false); // 07:00
    expect(inWorkingHours(wed1500, "Europe/London", c)).toBe(true);        // 15:00
    expect(inWorkingHours(new Date("2026-12-16T17:30:00Z"), "Europe/London", c)).toBe(false);
    expect(inWorkingHours(new Date("2026-12-19T15:00:00Z"), "America/New_York", c)).toBe(false); // Saturday
    // Friday 6 pm in LA is already Saturday in London: still Friday for the recipient, but after hours.
    expect(inWorkingHours(new Date("2026-12-19T01:30:00Z"), "America/Los_Angeles", c)).toBe(false);
    expect(inWorkingHours(new Date("2026-12-18T23:30:00Z"), "America/Los_Angeles", c)).toBe(true);
  });
  it("never on the recipient's holidays: 24, 25 and 31 Dec, 1 Jan, 4 Jul (24 Dec: 36 mails were planned for Christmas Day)", () => {
    expect(inWorkingHours(new Date("2026-12-25T15:00:00Z"), "America/New_York", c)).toBe(false); // Fri 10:00, Christmas
    expect(inWorkingHours(new Date("2026-12-24T15:00:00Z"), "America/New_York", c)).toBe(false); // Christmas Eve
    expect(inWorkingHours(new Date("2027-01-01T15:00:00Z"), "Europe/London", c)).toBe(false);
    expect(inWorkingHours(new Date("2026-12-28T15:00:00Z"), "America/New_York", c)).toBe(true);  // Mon 10:00
    // 24 Dec 10:30 in Sydney, still 23 Dec in New York: the recipient's own date counts.
    expect(inWorkingHours(new Date("2026-12-23T23:30:00Z"), "Australia/Sydney", c)).toBe(false);
  });
  it("random gaps between min and max", () => {
    expect(nextGapMs(c, () => 0)).toBe(c.minGapMin * 60_000);
    expect(nextGapMs(c, () => 1)).toBe(c.maxGapMin * 60_000);
  });
});

describe("auto-pause thresholds", () => {
  const ok = { sent7d: 100, hard7d: 0, soft7d: 0, complaints24h: 0, errors24h: 0 };
  it("pauses a mailbox above 3% hard bounces", () => {
    expect(pauseReason({ ...ok, hard7d: 3 })).toBeNull();                 // 3.0%
    expect(pauseReason({ ...ok, hard7d: 4 })).toMatch(/harde bounces 4\/100/);
  });
  it("22 Dec: two hard bounces on a small sample no longer pause (2/5, 2/10, 2/17 were noise); 4 do", () => {
    expect(pauseReason({ ...ok, sent7d: 10, hard7d: 2 })).toBeNull();
    expect(pauseReason({ ...ok, sent7d: 17, hard7d: 2 })).toBeNull();
    expect(pauseReason({ ...ok, sent7d: 30, hard7d: 4 })).not.toBeNull();
  });
  it("any spam complaint in 24 hours, or 3 provider errors, pauses", () => {
    expect(pauseReason({ ...ok, complaints24h: 1 })).toMatch(/spamklacht/);
    expect(pauseReason({ ...ok, errors24h: 2 })).toBeNull();
    expect(pauseReason({ ...ok, errors24h: 3 })).toMatch(/fouten/);
  });
  it("everything pauses above 5% bounces in total", () => {
    expect(globalPauseReason({ ...ok, hard7d: 2, soft7d: 3 })).toBeNull();  // 5.0%
    expect(globalPauseReason({ ...ok, hard7d: 2, soft7d: 4 })).toMatch(/5%/);
    expect(globalPauseReason({ ...ok, sent7d: 10, soft7d: 5 })).toBeNull(); // too few to judge globally
    expect(globalPauseReason({ ...ok, sent7d: 20, hard7d: 2 })).toBeNull();  // 10%, but only 2 bounces (22 Dec)
  });
});

describe("the message: plain text, List-Unsubscribe, one-click", () => {
  it("has the mailto and the HTTPS one-click address (RFC 8058)", () => {
    const hd = listUnsubscribeHeaders("jarne@getcrash.com", "tok_abcdefghij", "https://brain.test/");
    expect(hd["List-Unsubscribe"]).toBe("<mailto:jarne@getcrash.com?subject=unsubscribe%20tok_abcdefghij>, <https://brain.test/crash-explainer/u/tok_abcdefghij>");
    expect(hd["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });
  it("fills the opt-out link, has no HTML and no tracking, and an honest From", () => {
    const m = buildMessage({ mailbox: { address: "jarne@getcrash.com", displayName: "Jarne \"CE\"" }, to: "intake@smithlaw.com", subject: "Crash\nanimations", body: "Hi\nUnsubscribe with one click: {{UNSUBSCRIBE_URL}}", token: "tok_abcdefghij", emailId: "e1", base: "https://brain.test" });
    expect(m.text).toContain("https://brain.test/crash-explainer/u/tok_abcdefghij");
    expect(m.text).not.toMatch(/<img|<html|\{\{/i);
    expect(m).not.toHaveProperty("html");
    expect(m.subject).toBe("Crash animations");
    expect(m.from).toBe("\"Jarne CE\" <jarne@getcrash.com>");
    expect(m.headers["X-Crash-Email-Id"]).toBe("e1");
  });
  it("an older draft without the placeholder still gets the link", () => {
    expect(renderForSend("Hi", "https://x.test/u/1")).toBe("Hi\nUnsubscribe with one click: https://x.test/u/1");
  });
});

describe("nothing leaves under DRY_RUN", () => {
  it("deliver refuses and never touches the transport", async () => {
    let called = 0;
    const t = { sendMail: async () => { called++; return { messageId: "x" }; } };
    await expect(deliver(t, { from: "a", to: "b", subject: "s", text: "t", headers: {} }, true)).rejects.toThrow(/DRY_RUN/);
    expect(called).toBe(0);
    await deliver(t, { from: "a", to: "b", subject: "s", text: "t", headers: {} }, false);
    expect(called).toBe(1);
  });
});

describe("Telegram only through notify.ts", () => {
  it("no Crash Explainer file talks to Telegram or a bot API itself", async () => {
    const files = [
      ...(await readdir("src/lib")).filter((f) => /^crash/i.test(f)).map((f) => `src/lib/${f}`),
      "src/agents/crashExplainer.ts", "src/crashExplainerRoutes.ts",
    ];
    for (const f of files) {
      const src = await readFile(f, "utf8");
      expect(src, f).not.toMatch(/api\.telegram\.org|TELEGRAM_BOT_TOKEN|from "\.\.?\/(lib\/)?telegram/);
      for (const m of src.matchAll(/import [^;]+ from "([^"]+)"/g)) expect(m[1], f).not.toMatch(/telegram/i);
    }
  });
});

// 21 Dec audit: without a base the body link pointed to crashexplainer.com but the List-Unsubscribe header to the
// Brain's Railway address: the opt-out in the header (Gmail's and Yahoo's unsubscribe button) must be on the sending
// domain too, the same link as in the body.
describe("buildMessage: the opt-out header and the body use the same link on the sending domain", () => {
  it("defaults both to the Crash Explainer site", () => {
    const m = buildMessage({ mailbox: { address: "jarne@crashexplainer.com", displayName: "Jarne" }, to: "intake@smithlaw.com", subject: "Tampa crash cases", body: "Hi\nUnsubscribe with one click: {{UNSUBSCRIBE_URL}}", token: "tok_abcdefghij", emailId: "e3" });
    const link = /https:\/\/[^\s>]+\/crash-explainer\/u\/tok_abcdefghij/;
    const inBody = m.text.match(link)?.[0];
    const inHeader = m.headers["List-Unsubscribe"].match(link)?.[0];
    expect(inBody).toBeTruthy();
    expect(inHeader).toBe(inBody);
    expect(new URL(inHeader!).hostname).toBe(new URL(crashSiteUrl()).hostname);
  });
});

describe("buildMessage: a follow-up is threaded under the first e-mail (17 Dec)", () => {
  it("sets In-Reply-To and References to the first e-mail's Message-ID; a first e-mail has neither", () => {
    const base = { mailbox: { address: "jarne@getcrash.com", displayName: "Jarne" }, to: "intake@smithlaw.com", subject: "Tampa crash cases", body: "Hi", token: "tok_abcdefghij", emailId: "e2", base: "https://brain.test" };
    const f = buildMessage({ ...base, inReplyTo: "<abc@getcrash.com>" });
    expect(f.headers["In-Reply-To"]).toBe("<abc@getcrash.com>");
    expect(f.headers.References).toBe("<abc@getcrash.com>");
    expect(f.subject).toBe("Tampa crash cases");
    expect(buildMessage(base).headers["In-Reply-To"]).toBeUndefined();
  });
});

