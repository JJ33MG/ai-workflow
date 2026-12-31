// 31 Dec: what the pages say about time and money back is what the terms say, everywhere we sell. The terms' own
// sentences are checked too, so neither side can change alone.
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { crashDeliveredMail, crashOrderReceivedMail } from "../src/lib/crashCustomerMail.js";
import { crashSettings, packageCards, REFUND_RULE, renderDemoPage, renderGuidePage, renderLegalPage, renderOfferPage, renderProcessPage, renderTruckPage, TIME_IS_TARGET } from "../src/lib/crashExplainer.js";
import { customerList } from "../src/lib/customers.js";

const s = crashSettings({ demos: [{ title: "Demo 1 · Left-turn failure to yield", url: "https://x.test/files/videos/a.mp4" }, { title: "Demo 5 · Truck turn", url: "https://x.test/files/videos/t.mp4" }] });
const read = (f: string) => readFile(`src/crashExplainer/${f}.html`, "utf8");

describe("time and refund: the pages follow the terms", () => {
  it("the terms still say exactly this", async () => {
    const t = renderLegalPage(await read("terms"), s);
    for (const x of ["Times are targets, not guarantees; if we are going to be late we tell you, and you may cancel for a full refund.", "If you cancel before we send the first draft, we refund the full amount; after the first draft we may keep half for the work done."]) expect(t).toContain(x);
  });
  it("every selling page says the 72 hours are a target and that half may be kept after the first draft", async () => {
    const pages = {
      offer: renderOfferPage(await read("offer"), s), classic: renderOfferPage(await read("classic"), s), guide: renderGuidePage(await read("demonstrative"), s),
      process: renderProcessPage(await read("how-it-works"), s), truck: renderTruckPage(await read("truck-accident-animation"), s)!,
    };
    for (const [name, html] of Object.entries(pages)) {
      expect(html, name).toContain(TIME_IS_TARGET);
      expect(html, name).toContain(REFUND_RULE);
      expect(html, name).not.toContain("{{");
    }
    expect(renderDemoPage(await read("demo"), s)).toContain("72 hours of payment (our target)");
    expect(packageCards(s).match(/after it we may keep half/g)).toHaveLength(3);
    const faq = /<summary>Do you offer a refund\?<\/summary><p>([^<]*)/.exec(pages.offer)![1];
    expect(faq).toContain("we may keep half");
  });
  it("the order form's script works on the order form, not on the free-preview form above it", async () => {
    const js = await readFile("src/crashExplainer/order.js", "utf8"), html = renderOfferPage(await read("offer"), s);
    expect(js).not.toMatch(/querySelector\("form\.order"\)/);
    expect(html.indexOf("data-preview-form")).toBeLessThan(html.indexOf('action="/crash-explainer/order"'));
    expect(html.match(/<form [^>]*data-preview-form/g)).toHaveLength(1);
  });
  it("the order mail promises the draft, not the animation, as a target", () => {
    const t = crashOrderReceivedMail({ id: "1", firmName: "F", email: "a@b.co", credits: 1, preview: false, addUrl: null }).text;
    expect(t).toContain("first draft");
    expect(t).toContain("not a fixed deadline");
    expect(crashDeliveredMail({ id: "1", firmName: "F", email: "a@b.co", credits: 1, preview: false, addUrl: null, caseN: 1 }, []).text).toContain("is ready");
  });
  it("a short preview request is followed as a still within 24 hours, never as an unpaid order", () => {
    const now = new Date("2026-12-31T12:00:00Z"), row = (h: number) => ({ id: "p", firmName: "smith.test", createdAt: new Date(now.getTime() - h * 3600_000), paidAt: null, package: "single", status: "new", previewRequested: true, confirmTerms: false, mail: { sent: true }, cases: [{ status: "new", deliveredAt: null }] });
    const at = (h: number) => customerList({ payments: [], crash: [row(h)], plot: [] }, now)[0];
    expect(at(2).steps.map((x) => x.label)).toEqual(["Aanvraag binnen", "Bevestigingsmail verstuurd", "Gratis beeld verstuurd (binnen 24 uur)"]);
    expect(at(2).state).toBe("wacht");
    expect(at(30).state).toBe("fout");
  });
});
