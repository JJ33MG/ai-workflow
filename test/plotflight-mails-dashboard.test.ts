// PlotFlight → "Mails" on a fake DOM: the status, what it waits for, and strangers' mail text only as text nodes.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

class FakeNode {
  children: FakeNode[] = []; attrs: Record<string, string> = {}; className = "";
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener() {}
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}
const all = (n: FakeNode): FakeNode[] => [n, ...n.children.flatMap(all)];
const view = (o: object = {}) => ({
  status: "waiting", reasons: ["nog geen geldig postadres"], settings: { enabled: true, postalAddress: "" }, paused: null,
  mailbox: { address: "hello@plotflight.com", login: { ok: true, at: new Date().toISOString(), error: null }, inboxReadAt: null, inboxError: null },
  today: { day: 3, cap: 8, used: 2, left: 6 }, totals: { sent: 12, hardBounces: 1, softBounces: 0, complaints: 0, unsubscribes: 1, replies: 2, errors: 0 }, queue: 4, waiting: 1, unknownResult: [], at: new Date().toISOString(),
  inbox: [{ id: "i1", kind: "unknown", from: "x@y.com", subject: "Hi", text: "<img src=x onerror=alert(1)>", receivedAt: new Date().toISOString(), handledAt: null, orderId: null }],
  mails: [{ id: "m1", status: "held", to: "a@b.com", name: "Land Co", local: "Tue 10:00", subject: "S", body: "B", issues: ["te kort"], details: [{ inMail: "15 acres", quote: "15 acres", sourceUrl: "javascript:alert(1)" }] }], ...o,
});

describe("PlotFlight mails block", () => {
  let mailsBlock: (v: unknown) => FakeNode;
  beforeAll(async () => {
    const g = globalThis as Record<string, unknown>;
    g.Node = FakeNode; g.window = g.window ?? {};
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    // @ts-expect-error plain JS module without types
    ({ mailsBlock } = await import("../src/dashboard/js/plotflightMails.js"));
  });
  afterAll(() => { const g = globalThis as Record<string, unknown>; delete g.document; delete g.Node; delete g.window; });

  it("a mail with a still of their own land has a button to look at it, any other mail has none", () => {
    const label = "Bekijk het beeld van hun perceel", m = view().mails[0];
    expect(mailsBlock(view()).textContent).not.toContain(label);
    const b = mailsBlock(view({ ab: { still: { sent: 1, replies: 0 }, plain: { sent: 1, replies: 0 }, own: { sent: 3, replies: 1 } }, mails: [{ ...m, own: { place: "15 acres" }, variant: "own", caption: "Your 15 acres" }] }));
    expect(b.textContent).toContain(label);
    expect(b.textContent).toContain("met hun eigen perceel: 3 verstuurd, 1 antwoord");
    expect(b.textContent).toContain("Your 15 acres");
  });
  it("shows what it waits for, today's budget, the totals, the queue and the message as plain text", () => {
    const b = mailsBlock(view());
    expect(b.textContent).toMatch(/Wacht op:.*nog geen geldig postadres/s);
    expect(b.textContent).toMatch(/2 van 8 \(opwarmdag 3\)/);
    expect(b.textContent).toMatch(/12.*1 hard, 0 zacht/s);
    expect(all(b).some((n) => n.tag === "#text" && n.text === "<img src=x onerror=alert(1)>")).toBe(true);
    expect(all(b).some((n) => n.tag === "img")).toBe(false);
    expect(all(b).some((n) => n.tag === "a" && !/^https:/.test(n.attrs.href))).toBe(false);
  });
  it("shows what the finder did last night and why the others fell off", () => {
    const feed = { at: new Date().toISOString(), target: 12, added: 7, checked: 80, calls: 9, costCents: 0.9, drops: { "heeft al een video": 21, "site niet bereikbaar": 30 }, stopped: "tijd op na 45 minuten" };
    const t = mailsBlock(view({ feed })).textContent;
    expect(t).toMatch(/Gevonden vannacht/);
    expect(t).toMatch(/7 van 12.*80 sites.*tijd op na 45 minuten/s);
    expect(t).toMatch(/site niet bereikbaar: 30.*heeft al een video: 21/s);
    expect(mailsBlock(view()).textContent).toMatch(/nog niet gezocht/);
  });
  it("shows the half with and without the picture, and the caption that goes along", () => {
    const v = view({ ab: { still: { sent: 6, replies: 1 }, plain: { sent: 5, replies: 0 } } }) as { mails: object[] };
    v.mails = v.mails.map((m) => ({ ...m, variant: "still", caption: "Example of another property: 15 acres in Blanco County, Texas." }));
    const t = mailsBlock(v).textContent;
    expect(t).toMatch(/Met voorbeeldbeeld: 6 verstuurd, 1 antwoord.*zonder: 5 verstuurd, 0 antwoorden/s);
    expect(t).toMatch(/Met beeld.*Example of another property: 15 acres/s);
  });
  it("off and on read differently", () => {
    expect(mailsBlock(view({ status: "off", settings: { enabled: false, postalAddress: "" } })).textContent).toMatch(/Uit.*Staat uit\. Ook nodig/s);
    expect(mailsBlock(view({ status: "on", reasons: [] })).textContent).toMatch(/Niets blokkeert/);
  });
});
