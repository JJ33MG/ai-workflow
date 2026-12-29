// Review (29 Dec): the PlotFlight form and the payment sync against a throwaway database (TEST_DATABASE_URL).
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const { sent } = vi.hoisted(() => ({ sent: [] as string[] }));
vi.mock("../src/lib/notify.js", async (orig) => ({ ...(await orig<object>()), urgent: async (t: string) => { sent.push(t); } }));

describe.skipIf(!url)("PlotFlight form and payments (DB)", () => {
  const KEYS = ["plotflight.orders", "customers.payments", "customers.told", "plotflight.visits"];
  const clean = async () => { const { db } = await import("../src/db.js"); await db.setting.deleteMany({ where: { key: { in: KEYS } } }); await db.sale.deleteMany({ where: { source: "stripe" } }); };
  beforeEach(async () => { sent.length = 0; await clean(); });
  afterAll(async () => { if (url) { await clean(); await (await import("../src/db.js")).db.$disconnect(); } });
  const order = (email: string) => ({ name: "Ann", email, role: "agent", country: "US", address: "12 Oak Rd", package: "land", consent: true });
  async function form<T>(run: (post: (email: string, ip: string) => Promise<number>) => Promise<T>): Promise<T> {
    const { plotflightRoutes } = await import("../src/plotflightHost.js");
    const app = express(); plotflightRoutes(app, (_q, _r, n) => n());
    const srv = app.listen(0), at = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/plotflight/orders`;
    try { return await run(async (email, ip) => (await fetch(at, { method: "POST", headers: { "content-type": "application/json", "x-real-ip": ip }, body: JSON.stringify(order(email)) })).status); }
    finally { srv.close(); srv.closeAllConnections(); }
  }

  it("counts per visitor, not per proxy: one busy visitor never closes the form for the next", async () => {
    await form(async (post) => {
      const one: number[] = [];
      for (let i = 0; i < 6; i++) one.push(await post(`a${i}@example.com`, "198.51.100.1"));
      expect(one).toEqual([200, 200, 200, 200, 200, 429]);
      expect(await post("b@example.com", "198.51.100.2")).toBe(200);
    });
  });
  it("mails and messages stop when one address or one day gets too many, the orders are still kept", async () => {
    const { plotflightOrders, MAILS_PER_ADDRESS } = await import("../src/plotflightHost.js");
    await form(async (post) => { for (let i = 0; i < MAILS_PER_ADDRESS + 2; i++) expect(await post("victim@land.test", `198.51.100.${10 + i}`)).toBe(200); });
    const all = await plotflightOrders();
    expect(all).toHaveLength(MAILS_PER_ADDRESS + 2);
    expect(all.filter((o) => o.mailHeld)).toHaveLength(2);
    expect(sent).toHaveLength(MAILS_PER_ADDRESS + 1); // and one that says why it goes quiet
  });
  it("a full list drops trial requests before any order that was checked, paid or delivered", async () => {
    const { trimOrders } = await import("../src/plotflightHost.js");
    const o = (id: string, status: string) => ({ id, status }) as never;
    const list = [o("paid", "paid"), o("n1", "new"), o("done", "delivered"), o("n2", "new"), o("n3", "new")];
    expect(trimOrders(list, 3).map((x) => x.id)).toEqual(["paid", "done", "n3"]);
    expect(trimOrders([o("paid", "paid"), o("done", "delivered"), o("n4", "new")], 2).map((x) => x.id), "the newest always stays").toContain("n4");
  });
  it("a payment lower than the order's price does not mark it paid", async () => {
    const { syncCustomers } = await import("../src/customers.js"), { setSetting, getSetting, db } = await import("../src/db.js");
    for (const id of ["plotflight", "crash-explainer"]) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 1 }, update: {} });
    const at = new Date(Date.now() - 60_000).toISOString();
    await setSetting("plotflight.orders", [{ id: "pf_low", at, email: "a@land.test", package: "bundle25", country: "US", status: "checked" }]);
    const crash = await db.crashOrder.create({ data: { firmName: "F", email: "f@firm.test", caseSummary: "x", filesLink: "https://x.test/", country: "US", package: "pack5", credits: 5, confirmAuthorised: true, confirmMinimised: true } });
    const p = { at, currency: "USD", refundedCents: 0, internal: false, recorded: true, granted: true, mailedAt: at, kind: null };
    const f = (async () => new Response(JSON.stringify({ at, links: null, payments: [{ ...p, id: "cs_a", ref: "pf_low", amountCents: 4900 }, { ...p, id: "cs_b", ref: crash.id, amountCents: 39_000 }] }))) as unknown as typeof fetch;
    try {
      const send = vi.fn(async (_t: string) => undefined);
      await syncCustomers({ send, c: { url: "https://rg.test", statsToken: "t" }, fetchImpl: f });
      expect((await getSetting<{ status: string }[]>("plotflight.orders"))![0].status).toBe("checked");
      expect((await db.crashOrder.findUniqueOrThrow({ where: { id: crash.id } })).paidAt).toBeNull();
      expect(send.mock.calls.filter(([t]) => /lager dan de prijs/.test(t))).toHaveLength(2);
      // The money itself is real and stays booked.
      expect(await db.sale.count({ where: { source: "stripe" } })).toBe(2);
    } finally { await db.crashOrder.delete({ where: { id: crash.id } }); }
  });
});
