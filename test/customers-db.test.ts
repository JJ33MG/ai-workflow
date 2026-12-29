// Runs only with TEST_DATABASE_URL (a throwaway database). A payment read from RoamGem marks the order paid, is booked once
// as a sale and told once; a stranger's mail to Crash Explainer reaches Jarne.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("customers (db)", () => {
  let db: typeof import("../src/db.js"), cu: typeof import("../src/customers.js"), ci: typeof import("../src/lib/crashIntake.js");
  beforeAll(async () => {
    db = await import("../src/db.js"); cu = await import("../src/customers.js"); ci = await import("../src/lib/crashIntake.js");
    for (const id of ["routify", "plotflight", "crash-explainer"]) await db.db.agent.upsert({ where: { id }, create: { id, name: id, phase: 1 }, update: {} });
  });
  const clean = async () => { await db.db.sale.deleteMany({ where: { source: "stripe" } }); await db.db.setting.deleteMany({ where: { key: { in: ["customers.payments", "customers.told", "plotflight.orders"] } } }); };
  beforeEach(clean);
  afterAll(async () => { if (db) { await clean(); await db.db.$disconnect(); } });
  const at = new Date(Date.now() - 3_600_000).toISOString(), c = { url: "https://rg.test", statsToken: "t" };
  const row = { at, currency: "USD", refundedCents: 0, internal: false, recorded: true, granted: true, mailedAt: at };
  const answer = (payments: object[]) => vi.fn(async () => new Response(JSON.stringify({ at, payments, links: null }))) as unknown as typeof fetch;

  it("marks the order paid, books and tells once, and keeps the last list when Stripe cannot be read", async () => {
    await db.setSetting("plotflight.orders", [{ id: "pf_9", at, name: "A", role: "agent", address: "x", email: "a@land.test", package: "land", country: "US", status: "checked" }]);
    const send = vi.fn(async (_t: string) => undefined), f = answer([{ ...row, id: "cs_p", kind: null, ref: "pf_9", amountCents: 9900 }, { ...row, id: "cs_r", kind: "plus", ref: null, amountCents: 900, currency: "EUR" }]);
    await cu.syncCustomers({ send, c, fetchImpl: f });
    await cu.syncCustomers({ send, c, fetchImpl: f });
    expect((await db.getSetting<{ status: string }[]>("plotflight.orders"))![0].status).toBe("paid");
    expect((await db.db.sale.findMany({ where: { source: "stripe" }, orderBy: { externalId: "asc" } })).map((s) => [s.externalId, s.agentId, s.amountCents, s.currency])).toEqual([["cs_p", "plotflight", 9900, "USD"], ["cs_r", "routify", 900, "EUR"]]);
    expect(send.mock.calls.filter(([t]) => /EERSTE betalende klant/.test(t))).toHaveLength(2);
    const before = send.mock.calls.length;
    await cu.syncCustomers({ send, c, fetchImpl: (async () => new Response("no", { status: 500 })) as never });
    const v = await cu.customersView();
    expect([v.customers.length, v.error, send.mock.calls.length]).toEqual([2, "HTTP 500", before]);
  });
  it("passes on a mail from somebody we never wrote to, but not a service's", async () => {
    const seen: string[] = [], box = { address: "j@crash.test", domain: "crash.test" }, m = (from: string) => `From: ${from}\r\nSubject: Question\r\nContent-Type: text/plain\r\n\r\nCan you do two cars?`;
    await ci.processInbound([m("new-client@unknown-firm.test"), m("no-reply@tool.test")], box, async (r) => { seen.push(`${r.email} ${r.text}`); });
    expect(seen).toEqual(["new-client@unknown-firm.test Can you do two cars?"]);
  });
});
