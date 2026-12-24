import { describe, expect, it } from "vitest";
import { crashDeliveredMail, crashOrderReceivedMail } from "../src/lib/crashCustomerMail.js";

// Jarne, 24 Dec ("controleer dat dit ook gebeurt voor roamgem en crash explainer"): the firm gets an e-mail when its
// order comes in and one with the files when its animation is delivered.
describe("Crash Explainer customer mails", () => {
  const order = { id: "co_1", firmName: "Hines Law", email: "info@hineslaw.org", credits: 1, preview: false, addUrl: null as string | null };
  it("confirms the order: what we got, the 72 hours from payment, no files by e-mail", () => {
    const m = crashOrderReceivedMail(order);
    expect(m.subject).toMatch(/Crash Explainer/);
    expect(m.text).toMatch(/Hines Law/);
    expect(m.text).toMatch(/72 hours/);
    expect(m.text).not.toMatch(/attach|reply with (the )?files/i);
  });
  it("a free preview order says preview, not payment", () => {
    expect(crashOrderReceivedMail({ ...order, preview: true }).text).toMatch(/preview/i);
  });
  it("a pack gets its link to add the next cases", () => {
    expect(crashOrderReceivedMail({ ...order, credits: 3, addUrl: "https://crashexplainer.com/add/abc" }).text).toContain("https://crashexplainer.com/add/abc");
  });
  it("delivers with the download links and the 30-day deletion", () => {
    const m = crashDeliveredMail({ ...order, caseN: 1 }, [{ label: "Animation (MP4)", url: "https://x/a.mp4" }]);
    expect(m.text).toContain("https://x/a.mp4");
    expect(m.text).toMatch(/Illustrative animation/);
    expect(m.text).toMatch(/30 days/);
  });
});
