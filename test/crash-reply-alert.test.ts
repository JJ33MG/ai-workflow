// Review (16 Dec): a reply from a law firm is time-critical money. It goes to Jarne at once (notify.ts urgent) with the
// firm, the subject and the first lines, plus a short draft answer from the cheap model that is never sent by itself.
import { describe, expect, it } from "vitest";
import { replyAlert } from "../src/lib/crashIntake.js";

const reply = { firm: "Smith & Jones LLP", email: "info@smith.test", subject: "Re: Crash animations", text: "How much for two cars?\nWe have a trial in March.\n\n> On Mon you wrote:\n> quoted", mailbox: "jarne@send1.test" };

describe("replyAlert", () => {
  it("sends one urgent message with the firm, subject, first lines and a draft marked as not sent", async () => {
    const sent: string[] = [];
    await replyAlert(reply, { draft: async () => "Hi, two cars is $X. Want a sample?", send: async (t) => { sent.push(t); } });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("Smith & Jones LLP");
    expect(sent[0]).toContain("info@smith.test");
    expect(sent[0]).toContain("Re: Crash animations");
    expect(sent[0]).toContain("How much for two cars?");
    expect(sent[0]).not.toContain("quoted");
    expect(sent[0]).toMatch(/niet verstuurd/i);
    expect(sent[0]).toContain("Hi, two cars is $X.");
  });
  it("still alerts Jarne when the draft fails (budget, no key)", async () => {
    const sent: string[] = [];
    await replyAlert(reply, { draft: async () => { throw new Error("budget"); }, send: async (t) => { sent.push(t); } });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("Smith & Jones LLP");
    expect(sent[0]).toMatch(/geen concept/i);
  });
});

// 22 Dec (audit): "Bounces/antwoorden verwerkt" filled the log every 20 minutes; only a run that processed something logs.
describe("inboxSummary", async () => {
  const { inboxSummary } = await import("../src/lib/crashIntake.js");
  it("is null when nothing was read, else names what came in", () => {
    const none = { hard_bounce: 0, soft_bounce: 0, complaint: 0, reply: 0, unsubscribe: 0, other: 0 };
    expect(inboxSummary({ read: { "a@x": none }, skipped: [] })).toBeNull();
    expect(inboxSummary({ read: {}, skipped: [] })).toBeNull();
    expect(inboxSummary({ read: { "a@x": { ...none, reply: 1, hard_bounce: 2 } }, skipped: [] })).toBe("Bounces/antwoorden verwerkt: 2 harde bounce(s), 1 antwoord(en)");
  });
});
