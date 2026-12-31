// The short free-preview request of Crash Explainer (31 Dec, a buyer walk: the free still asked as much as a paid order),
// from the real form on the page to the stored request, the message, both mails (stubbed) and the dashboard's numbers.
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const mails: { to: string; subject: string; text: string }[] = [], alerts: string[] = [];
vi.mock("../src/lib/crashSending.js", async (real) => ({ ...(await real<object>()), smtpTransport: async () => ({}), deliver: async (_t: unknown, m: { to: string; subject: string; text: string }) => { mails.push(m); } }));
vi.mock("../src/lib/notify.js", async (real) => ({ ...(await real<object>()), urgent: async (t: string) => { alerts.push(t); } }));

describe.skipIf(!url)("crash explainer: the short free-preview request (DB)", async () => {
  const { config } = await import("../src/config.js");
  const { db, getSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const { purgeDueCases } = await import("../src/lib/crashFiles.js");
  const { CRASH_MAILS_KEY } = await import("../src/customers.js");
  const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");
  const express = (await import("express")).default;
  const dry = config.dryRun;
  const serve = (limits: object) => { const app = express(); app.use(express.json()); crashExplainerRoutes(app, (_q, _s, next) => next(), limits); const s = app.listen(0); return { s, base: `http://127.0.0.1:${(s.address() as AddressInfo).port}` }; };
  const wipe = async () => { await db.crashCase.deleteMany(); await db.crashOrder.deleteMany(); await db.crashMailbox.deleteMany(); await db.setting.deleteMany({ where: { key: { in: [ce.SETTINGS_KEY, CRASH_MAILS_KEY] } } }); };
  let main: ReturnType<typeof serve>;
  beforeAll(() => { Object.assign(config, { dryRun: false }); main = serve({ ordersPerHour: 1000 }); });
  beforeEach(async () => { await wipe(); mails.length = alerts.length = 0; await db.crashMailbox.create({ data: { address: "hello@crash.test", domain: "crash.test", displayName: "Crash Explainer", smtpHostEnv: "A", smtpPortEnv: "D", smtpUserEnv: "B", smtpPassEnv: "C" } }); });
  afterAll(async () => { Object.assign(config, { dryRun: dry }); main?.s.close(); await wipe(); await db.$disconnect(); });

  const ask = { email: "Jane@SmithInjury.test", caseSummary: "Vehicle 1 northbound on green, Vehicle 2 turned left across its path.", confirmPreview: "on" };
  const form = (b: Record<string, string>, path = "preview", base = main.base) => fetch(`${base}/crash-explainer/${path}`, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(b).toString() });
  const post = async (path: string, b: object) => { const r = await fetch(`${main.base}/api/crash-explainer/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json() as Record<string, unknown> }; };

  it("the home page's own form gives a stored request, one message, one mail, and no word about paying", async () => {
    const html = await (await fetch(`${main.base}/crash-explainer`)).text();
    const f = /<form[^>]*data-preview-form>[\s\S]*?<\/form>/.exec(html)![0];
    expect([...f.matchAll(/ name="(\w+)"/g)].map((m) => m[1]).sort()).toEqual(["caseSummary", "confirmPreview", "email", "website"]);
    expect(f).toMatch(/do not send names or case files yet/);
    expect(f.replace(/class="\w+"/g, "")).not.toMatch(/\bpay|payment|stripe|\border\b|filesLink/i);
    const r = await form(ask);
    expect(r.status).toBe(200);
    expect(r.headers.get("location")).toBeNull();
    const page = await r.text();
    expect(page).toContain("we'll send you a free still");
    expect(page).not.toMatch(/\bpay/i);
    const o = await db.crashOrder.findFirstOrThrow({ include: { cases: true } });
    expect(o).toMatchObject({ email: "jane@smithinjury.test", firmName: "smithinjury.test", previewRequested: true, confirmMinimised: true, confirmAuthorised: false, confirmTerms: false, termsVersion: null, filesLink: "", caseSummary: "", paidAt: null, credits: 1 });
    expect(o.cases.map((c) => [c.n, c.summary, c.filesLink])).toEqual([[1, ask.caseSummary, ""]]);
    await vi.waitFor(async () => expect((await getSetting<Record<string, { sent: boolean }>>(CRASH_MAILS_KEY))?.[o.id]).toEqual({ sent: true }));
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({ to: "jane@smithinjury.test" });
    expect(mails[0].text).toContain(o.id);
    expect(mails[0].text).not.toMatch(/\bpay|northbound/i);           // no payment, and never an echo of what was typed
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toContain("smithinjury.test");
    expect(alerts[0]).not.toContain("northbound");                    // the privacy notice: e-mail only
  });

  it("the still goes out with its own mail, closes the request, and the lines are wiped 30 days later", async () => {
    await form(ask);
    await vi.waitFor(() => expect(mails).toHaveLength(1));
    const c = await db.crashCase.findFirstOrThrow();
    expect((await post(`cases/${c.id}/deliver`, { files: [{ label: "Still", url: "https://x.test/still.png" }] })).status).toBe(200);
    expect(mails[1].subject).toContain("free still is ready");
    expect(mails[1].text).toContain("https://x.test/still.png");
    expect(mails[1].text).not.toContain("animation for case");
    expect((await db.crashCase.findFirstOrThrow()).status).toBe("delivered");
    await purgeDueCases(new Date(Date.now() + 31 * 24 * 3600_000));
    expect((await db.crashCase.findFirstOrThrow()).summary).not.toContain("northbound");
  });

  it("refuses without the confirmation, with a bad address, too short, or with the trap filled; nothing is stored", async () => {
    for (const b of [{ ...ask, confirmPreview: "" }, { ...ask, email: "jane" }, { ...ask, caseSummary: "short" }, { ...ask, website: "x" }]) expect((await form(b)).status).toBe(400);
    expect(await db.crashOrder.count()).toBe(0);
    expect(mails).toHaveLength(0);
  });

  it("one per firm; the same firm can still place a paid order afterwards", async () => {
    expect((await form(ask)).status).toBe(200);
    const again = await form({ ...ask, email: "partner@smithinjury.test" });
    expect(again.status).toBe(400);
    expect(await again.text()).toContain("for a firm's first case");
    const order = { country: "US", firmName: "Smith Injury Law", email: "jane@smithinjury.test", caseSummary: ask.caseSummary, filesLink: "https://drive.google.com/x", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
    expect((await form(order, "order")).status).toBe(200);
    expect(await db.crashOrder.count({ where: { previewRequested: false } })).toBe(1);
  });

  it("shares the visitor limit with the order form, and has its own daily ceiling below the orders'", async () => {
    const small = serve({ ordersPerHour: 2 });
    await form({}, "order", small.base); await form({}, "preview", small.base);
    expect((await form(ask, "preview", small.base)).status).toBe(429);
    small.s.close();
    await db.crashOrder.createMany({ data: Array.from({ length: ce.PREVIEWS_PER_DAY }, (_, i) => ({ firmName: `f${i}`, email: `a@f${i}.test`, caseSummary: "", filesLink: "", previewRequested: true })) });
    const full = await form(ask);
    expect(full.status).toBe(400);
    expect(await full.text()).toContain("free previews are taken");
  });
});
