// Customer mails: a delivery with a dead link never goes out, and "accepted by Resend" is checked until it says where the
// mail ended (29 Dec: Jarne's test mails were "sent" but never seen, and one sheet link was dead).
import { afterEach, describe, expect, it, vi } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const reply = (status: number, type: string, body: unknown = {}) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "content-type": type } });

describe.skipIf(!url)("PlotFlight customer mails (DB)", () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it("names dead links and our own 404 page", async () => {
    const { deadLinks } = await import("../src/plotflightHost.js");
    const f = (async (u: string) => u.endsWith("ok.pdf") ? reply(206, "application/pdf") : u.endsWith("gone.pdf") ? reply(404, "text/html") : u.endsWith("soft.pdf") ? reply(200, "text/html; charset=utf-8") : Promise.reject(new Error("down"))) as unknown as typeof fetch;
    expect(await deadLinks(["ok.pdf", "gone.pdf", "soft.pdf", "down.pdf"].map((n) => ({ label: n, url: `https://x.test/${n}` })), f)).toEqual(["gone.pdf", "soft.pdf", "down.pdf"]);
  });

  it("follows each mail to its end and reports a bounce once", async () => {
    const { ORDERS_KEY, mailEvents, plotflightOrders } = await import("../src/plotflightHost.js");
    const { setSetting } = await import("../src/db.js");
    const m = (id: string) => ({ id, kind: "confirm", at: "2026-12-29T15:00:00Z", event: null });
    await setSetting(ORDERS_KEY, [{ id: "pf_1", mails: [m("a"), m("b")] }, { id: "pf_2" }]);
    vi.stubEnv("PLOTFLIGHT_RESEND_KEY", "k");
    const f = (async (u: string) => reply(200, "application/json", { last_event: u.endsWith("/a") ? "delivered" : "bounced" })) as unknown as typeof fetch;
    expect(await mailEvents(f)).toEqual({ checked: 2, problems: ["pf_1 (confirm): bounced"] });
    expect((await plotflightOrders())[0].mails!.map((x) => x.event)).toEqual(["delivered", "bounced"]);
    expect(await mailEvents(f)).toEqual({ checked: 0, problems: [] });
    await setSetting(ORDERS_KEY, [{ id: "pf_1", mails: [m("a")] }]);
    expect(await mailEvents((async () => reply(401, "application/json")) as unknown as typeof fetch)).toMatchObject({ checked: 0, reason: expect.stringContaining("alleen versturen") });
    expect((await plotflightOrders())[0].mails![0].event).toBeNull();
    await setSetting(ORDERS_KEY, []);
  });
});
