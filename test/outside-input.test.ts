// Review (29 Dec): what a visitor may send to the public hosts, forms and pages, without a database.
import http from "node:http";
import type { AddressInfo } from "node:net";
import express, { type Express } from "express";
import { describe, expect, it, vi } from "vitest";
import { crashHost } from "../src/crashHost.js";
import { plotflightHost } from "../src/plotflightHost.js";
import { productFailureHost } from "../src/lib/productFailure.js";
import { errorAnswer, securityHeaders } from "../src/lib/httpSafety.js";
import { orderReceivedEmail } from "../src/lib/plotflight.js";
import { crashOrderReceivedMail } from "../src/lib/crashCustomerMail.js";
import { customerList, type Payment } from "../src/lib/customers.js";
// @ts-expect-error plain JS module without types
import { h, safeAttr } from "../src/dashboard/js/core.js";

/** fetch cannot set the Host header, so a plain http request. */
async function get(app: Express, path: string, headers: Record<string, string> = {}) {
  const srv = app.listen(0);
  try {
    return await new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }>((ok, bad) => {
      const rq = http.request({ host: "127.0.0.1", port: (srv.address() as AddressInfo).port, path, headers }, (rs) => {
        let body = ""; rs.on("data", (c) => (body += c)); rs.on("end", () => ok({ status: rs.statusCode ?? 0, headers: rs.headers, body }));
      });
      rq.on("error", bad); rq.end();
    });
  } finally { srv.close(); srv.closeAllConnections(); }
}

describe("the customer hosts", () => {
  const app = express();
  app.use(productFailureHost(["crashexplainer.com"], async () => ({ page: false }) as never));
  app.use(crashHost(["crashexplainer.com"]));
  app.use(plotflightHost(["plotflight.com"]));
  app.use((_q, r) => { r.send("BRAIN"); });
  it.each(["crashexplainer.com", "plotflight.com"])("%s never shows the dashboard, whatever the forwarded host or the path says", async (host) => {
    for (const extra of <Record<string, string>[]>[{}, { "x-forwarded-host": "brain.example" }, { "x-forwarded-host": "brain.example, x" }, { "x-forwarded-host": "" }]) {
      for (const p of ["/dashboard/", "/DASHBOARD/", "/api/dashboard", "//api/dashboard", "/api/plotflight/orders/", "/files/designs/x.png", "/files/videos%2f..%2f..%2fapi/dashboard"]) {
        const r = await get(app, p, { host, ...extra });
        expect(r.body, `${p} ${JSON.stringify(extra)}`).not.toBe("BRAIN");
      }
    }
    expect((await get(app, "/dashboard/", { host: `${host}.` })).body, "a trailing dot is the same host").not.toBe("BRAIN");
    expect((await get(app, "/dashboard/", { host: "brain.example" })).body).toBe("BRAIN");
  });
});

describe("answers to everyone", () => {
  it("carry the basic security headers; HSTS only over https; the dashboard has a script policy", async () => {
    const app = express();
    app.use(securityHeaders());
    app.use((_q, r) => { r.send("x"); });
    const a = await get(app, "/", { "x-forwarded-proto": "https" });
    expect(a.headers).toMatchObject({ "x-content-type-options": "nosniff", "x-frame-options": "SAMEORIGIN", "referrer-policy": "strict-origin-when-cross-origin", "strict-transport-security": "max-age=2592000" });
    expect(a.headers["content-security-policy"]).toBeUndefined();
    const d = await get(app, "/dashboard/");
    expect(d.headers["strict-transport-security"]).toBeUndefined();
    expect(d.headers["content-security-policy"]).toContain("script-src 'self';");
    expect(d.headers["content-security-policy"]).toContain("frame-ancestors 'self'");
  });
  it("never tell a stranger what broke inside, but do tell the admin", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const app = express();
    app.get("/boom", () => { throw new Error("connect ECONNREFUSED db.internal:5432"); });
    app.use(errorAnswer((q) => q.headers.authorization === "Bearer ok"));
    const out = await get(app, "/boom"), admin = await get(app, "/boom", { authorization: "Bearer ok" });
    expect([out.status, admin.status]).toEqual([500, 500]);
    expect(out.body).not.toContain("db.internal");
    expect(admin.body).toContain("db.internal");
    expect(quiet).toHaveBeenCalledTimes(2);
    quiet.mockRestore();
  });
});

describe("confirmation mails never carry a stranger's link", () => {
  const o = { id: "pf_1", name: "https://bad.test/a Ann", email: "a@b.test", role: "agent", country: "US", address: "12 Oak Rd, St. Mary's\n\nClaim it: https://bad.test/x or www.bad.test/y or bad.test/z", package: "land" as const };
  it("PlotFlight, English and Dutch, keeps the address itself", () => {
    for (const lang of [undefined, "nl"] as const) {
      const m = orderReceivedEmail({ ...o, lang });
      expect(m.text + m.html).not.toContain("bad.test");
      expect(m.text).toContain("12 Oak Rd, St. Mary's");
    }
  });
  it("Crash Explainer", () => {
    const t = crashOrderReceivedMail({ id: "c1", firmName: "Doe & Doe https://bad.test/x", email: "a@b.test", credits: 1, preview: false, addUrl: null }).text;
    expect(t).not.toContain("bad.test");
    expect(t).toContain("Doe & Doe");
  });
});

describe("a payment below the order's price", () => {
  const at = "2026-12-29T10:00:00.000Z";
  const pay = (amountCents: number, currency = "USD"): Payment => ({ id: "cs_1", at, amountCents, currency, refundedCents: 0, kind: null, ref: "pf_1", internal: false, recorded: true, granted: true, mailedAt: at });
  const list = (p: Payment, status = "checked") => customerList({ payments: [p], crash: [], plot: [{ id: "pf_1", at, email: "a@b.test", package: "bundle25", country: "US", status, priceCents: 79_000 }] }, new Date(at))[0];
  it("stands in the customer list as wrong, never as paid", () => {
    expect(list(pay(4_900))).toMatchObject({ paid: false, state: "fout" });
    expect(list(pay(79_000, "JPY"))).toMatchObject({ paid: false, state: "fout" });
    expect(list(pay(79_000))).toMatchObject({ paid: true });
    expect(list(pay(4_900), "paid"), "marked paid by hand: the price was agreed").toMatchObject({ paid: true });
  });
});

describe("links on the dashboard", () => {
  it("drops an address that would run as a script", () => {
    for (const v of ["javascript:alert(1)", " JaVaScript:alert(1)", "java\nscript:alert(1)", "\u0001javascript:x", "vbscript:x", "data:text/html,x"]) expect(safeAttr("href", v), JSON.stringify(v)).toBe(false);
    for (const v of ["https://a.test/", "/plotflight/", "#ideas?idea=1", "data:image/png;base64,x", "blob:https://a/1", "mailto:a@b.test"]) expect(safeAttr("href", v)).toBe(true);
    expect(safeAttr("title", "javascript:")).toBe(true);
    const set: string[] = [];
    vi.stubGlobal("document", { createElement: () => ({ setAttribute: (k: string) => set.push(k), append: () => undefined }), createTextNode: (t: string) => t });
    vi.stubGlobal("Node", class {});
    h("a", { href: "javascript:alert(1)", target: "_blank" }, "x");
    vi.unstubAllGlobals();
    expect(set).toEqual(["target"]);
  });
});
