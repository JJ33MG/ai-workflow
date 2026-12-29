// 29 Dec (Jarne: "ik zou niet willen dat we al antwoorden hebben ontvangen"): nothing that came in is dropped any more.
import { deflateRawSync, gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { classifyInbound } from "../src/lib/crashIntake.js";
import { READER_VERSION, filePost, isService, parseDmarc } from "../src/lib/crashPost.js";

const xml = `<feedback><report_metadata><org_name>google.com</org_name><date_range><begin>1798329600</begin></date_range></report_metadata>${[["5", "pass"], ["2", "fail"]].map(([n, r]) => `<record><row><count>${n}</count><policy_evaluated><disposition>none</disposition><dkim>${r}</dkim><spf>${r}</spf></policy_evaluated></row></record>`).join("")}<!-- ${"pad ".repeat(40)} --></feedback>`;
const zip = (s: string) => { const b = deflateRawSync(s), h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(5, 26); return Buffer.concat([h, Buffer.from("a.xml"), b, Buffer.from("PK\x01\x02 the central directory")]); };
const report = (b: Buffer) => `From: noreply-dmarc-support@google.com\r\nSubject: Report domain: crashexplainer.com\r\nContent-Type: application/zip\r\nContent-Transfer-Encoding: base64\r\n\r\n${b.toString("base64").replace(/(.{76})/g, "$1\r\n")}\r\n`;
const mail = (from: string, subject: string, text: string, more = "") => `From: ${from}\r\nSubject: ${subject}\r\n${more}Content-Type: text/plain\r\n\r\n${text}`;
const start = { readAt: null, folders: {}, known: [], items: [], reports: [], counts: {}, v: READER_VERSION };
const post = (key: string, raw: string, folder = "inbox", seen = true) => ({ key, raw, at: new Date("2026-12-28T10:00:00Z"), folder, seen });
const now = new Date("2026-12-29T18:00:00Z");

describe("Crash Explainer's post", () => {
  it("reads a receiver's own report, zipped or gzipped: how many of our mails it took in", () => {
    for (const b of [gzipSync(xml), zip(xml)]) expect(parseDmarc(report(b))).toMatchObject({ org: "google.com", day: "2026-12-27", count: 7, pass: 5 });
    expect(parseDmarc(mail("a@b.test", "hi", "x"))).toBeNull();
  });
  it("keeps a stranger's mail from the spam folder that was already opened, and counts nothing twice", () => {
    const posts = [post("1", mail("Lee <lee@firm.test>", "Two cars?", "What does it cost?"), "spam"), post("2", mail("workspace-noreply@google.com", "Tips", "Save time")), post("3", report(zip(xml))), post("4", mail("bob@firm.test", "Away", "Out of office", "Auto-Submitted: auto-replied\r\n"))];
    const a = filePost(start, posts, now, { inbox: 3, spam: 1 });
    expect(a.state.items.map((i) => [i.from, i.kind, i.folder])).toEqual([["lee@firm.test", "person", "spam"], ["workspace-noreply@google.com", "service", "inbox"], ["bob@firm.test", "auto_reply", "inbox"]]);
    expect(a.fresh).toHaveLength(1);
    expect(a.state.reports).toHaveLength(1);
    const b = filePost(a.state, posts, now, {});
    expect([b.fresh, b.state.items.length, b.state.reports.length]).toEqual([[], 3, 1]);
  });
  it("an answer that quotes our own opt-out line is a reply, never an opt-out; a real opt-out stays one and is kept to read", () => {
    const ours = "Unsubscribe with one click: https://crashexplainer.com/crash-explainer/u/tok_abcdefghij or reply \"unsubscribe\"; we will not e-mail you again.";
    for (const quote of [`On Mon, Dec 28, 2026 Jarne wrote:\n> Hello\n> ${ours}`, `Hello from Jarne\n${ours}`]) {
      const m = classifyInbound(mail("jane@firm.test", "Re: Your crash case", `What does it cost?\n\n${quote}`));
      expect([m.kind, m.text.includes("What does it cost?"), /unsubscribe/i.test(m.text)]).toEqual(["reply", true, false]);
    }
    const out = mail("bob@firm.test", "Re: Your crash case", `Please unsubscribe me.\n\n> ${ours}`);
    expect(classifyInbound(out).kind).toBe("unsubscribe");
    expect(filePost(start, [post("1", out), post("2", mail("news@google.com", "Tips", "Unsubscribe here"))], now, {}).state.items.map((i) => i.kind)).toEqual(["unsubscribe", "service"]);
  });
  it("reads everything once more after the reader itself was fixed", () => {
    const old = { ...start, v: undefined, readAt: "2026-12-29T17:00:00Z", known: ["1"], counts: { unsubscribe: 1 } };
    expect(filePost(old, [post("1", mail("jane@firm.test", "Hi", "How much?"))], now, {}).state.counts).toEqual({ person: 1 });
  });
  it("knows a service from a person", () => {
    expect(["no-reply@accounts.google.com", "notifications@x.test", "workspace@google.com"].map(isService)).toEqual([true, true, true]);
    expect(["info@smithlaw.com", "jane@gmail.com", "reply@firm.test"].map(isService)).toEqual([false, false, false]);
  });
});
