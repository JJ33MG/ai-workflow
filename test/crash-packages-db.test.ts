// Crash Explainer packages against a real PostgreSQL (skipped without TEST_DATABASE_URL): a pack stores its cases and
// credits, its private "add a case" link adds the rest under the same rules (credits, 6 months, country, the three
// confirmations), the files purge works per case, and the migration turns every older order into one case.
import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const DAY = 24 * 3600_000;
const key = randomBytes(32).toString("base64");

describe.skipIf(!url)("crash packages (DB)", async () => {
  const { db } = await import("../src/db.js");
  const { config } = await import("../src/config.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const cf = await import("../src/lib/crashFiles.js");
  const told: string[] = [];
  const notify = async (t: string) => { told.push(t); };
  const base = { country: "US", firmName: "Smith Law", email: "intake@smithlaw.com", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
  const summary = (n: number) => `Case ${n}: rear-end at Elm St, client stopped at a red light, pickup at 25 mph.`;
  const link = (n: number) => `https://www.dropbox.com/s/case${n}/report.pdf`;
  const confirmed = { confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
  let tmp = "";
  const prevStorage = config.storageDir, prevKey = process.env.CRASH_FILES_KEY;

  const clean = async () => { await db.crashFileAccess.deleteMany(); await db.crashCase.deleteMany(); await db.crashOrder.deleteMany(); await db.setting.deleteMany({ where: { key: ce.SETTINGS_KEY } }); };
  beforeAll(async () => { tmp = await mkdtemp(path.join(os.tmpdir(), "crashpacks-")); (config as { storageDir: string }).storageDir = tmp; });
  beforeEach(async () => { await clean(); told.length = 0; process.env.CRASH_FILES_KEY = key; });
  afterAll(async () => {
    await clean();
    (config as { storageDir: string }).storageDir = prevStorage;
    if (prevKey === undefined) delete process.env.CRASH_FILES_KEY; else process.env.CRASH_FILES_KEY = prevKey;
    await rm(tmp, { recursive: true, force: true });
    await db.$disconnect();
  });

  const tokenOf = (addUrl: string | null) => addUrl!.split("/add/")[1];

  it("a 3-case pack with one case now: 3 credits, 1 used, a private add link, valid 6 months; Jarne told without the facts", async () => {
    const now = new Date("2026-12-15T10:00:00Z");
    const r = await ce.createOrder({ ...base, package: "pack3", caseSummary: summary(1), filesLink: link(1) }, notify, now);
    expect(r).toMatchObject({ ok: true, package: "pack3", credits: 3, casesSent: 1 });
    if (!r.ok) return;
    expect(r.addUrl).toMatch(/\/crash-explainer\/add\/[A-Za-z0-9_-]{30,}$/);
    const o = await db.crashOrder.findUniqueOrThrow({ where: { id: r.id }, include: { cases: true } });
    expect(o).toMatchObject({ package: "pack3", credits: 3, country: "US", confirmAuthorised: true, confirmMinimised: true, confirmTerms: true, termsVersion: ce.TERMS_VERSION });
    expect(o.creditsExpireAt?.toISOString()).toBe("2027-06-15T10:00:00.000Z");
    expect(o.cases.map((c) => [c.n, c.summary, c.filesLink, c.status])).toEqual([[1, summary(1), link(1), "new"]]);
    expect(told).toHaveLength(1);
    expect(told[0]).not.toContain("Elm St");
    const single = await ce.createOrder({ ...base, caseSummary: summary(9), filesLink: link(9) }, notify, now);
    expect(single.ok && single.addUrl).toBeNull();
  });

  it("the add link adds cases up to the credits and no further", async () => {
    const r = await ce.createOrder({ ...base, package: "pack3", caseSummary: summary(1), filesLink: link(1) }, notify);
    const t = tokenOf(r.ok ? r.addUrl : null);
    expect(await ce.addCases(t, { caseSummary: summary(2), filesLink: link(2), ...confirmed }, notify)).toEqual({ ok: true, added: 1, left: 1 });
    const two = await ce.addCases(t, { caseSummary: [summary(3), summary(4)], filesLink: [link(3), link(4)], ...confirmed }, notify);
    expect(two.ok ? "" : two.error).toMatch(/covers 1 case|one case/);
    expect(await ce.addCases(t, { caseSummary: summary(3), filesLink: link(3), ...confirmed }, notify)).toEqual({ ok: true, added: 1, left: 0 });
    const full = await ce.addCases(t, { caseSummary: summary(5), filesLink: link(5), ...confirmed }, notify);
    expect(full.ok ? "" : full.error).toMatch(/All cases/);
    const cases = await db.crashCase.findMany({ where: { orderId: r.ok ? r.id : "" }, orderBy: { n: "asc" } });
    expect(cases.map((c) => c.n)).toEqual([1, 2, 3]);
    // a cancelled case gives its credit back
    await ce.setCaseStatus(cases[1].id, "cancelled");
    expect(await ce.addCases(t, { caseSummary: summary(6), filesLink: link(6), ...confirmed }, notify)).toMatchObject({ ok: true, left: 0 });
    expect((await db.crashCase.findMany({ where: { orderId: cases[0].orderId } })).map((c) => c.n).sort()).toEqual([1, 2, 3, 4]);
  });

  it("the add link refuses: unknown token, missing confirmations, a country no longer served, after 6 months, a cancelled order", async () => {
    const now = new Date("2026-12-15T10:00:00Z");
    const r = await ce.createOrder({ ...base, package: "pack5", caseSummary: summary(1), filesLink: link(1) }, notify, now);
    const t = tokenOf(r.ok ? r.addUrl : null);
    const one = { caseSummary: summary(2), filesLink: link(2) };
    expect(await ce.addCases("x".repeat(32), { ...one, ...confirmed }, notify)).toMatchObject({ ok: false, status: 404 });
    for (const k of ["confirmAuthorised", "confirmMinimised", "confirmTerms"]) {
      const b: Record<string, unknown> = { ...one, ...confirmed };
      delete b[k];
      expect((await ce.addCases(t, b, notify, now)).ok, k).toBe(false);
    }
    expect((await ce.addCases(t, { ...one, ...confirmed, website: "spam" }, notify, now)).ok).toBe(false);
    const after = await ce.addCases(t, { ...one, ...confirmed }, notify, new Date(now.getTime() + 183 * DAY));
    expect(after.ok ? "" : after.error).toMatch(/could be sent until 2027-06-15/);
    await db.crashOrder.update({ where: { id: r.ok ? r.id : "" }, data: { country: "DE" } });
    const closed = await ce.addCases(t, { ...one, ...confirmed }, notify, now);
    expect(closed.ok ? "" : closed.error).toMatch(/don't serve firms in Germany/);
    await db.crashOrder.update({ where: { id: r.ok ? r.id : "" }, data: { country: "US" } });
    await ce.setOrderStatus(r.ok ? r.id : "", "cancelled", now);
    const cancelled = await ce.addCases(t, { ...one, ...confirmed }, notify, now);
    expect(cancelled.ok ? "" : cancelled.error).toMatch(/cancelled/);
    expect(await db.crashCase.count()).toBe(1);
  });

  it("the routes: the multi-case form, the add page and its form", async () => {
    const express = (await import("express")).default;
    const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");
    const app = express();
    app.use(express.json());
    crashExplainerRoutes(app, (_q, _r, next) => next(), { ordersPerHour: 1000, addsPerHour: 1000 });
    const srv = app.listen(0);
    const root = `http://127.0.0.1:${(srv.address() as { port: number }).port}`;
    const post = (p: string, body: URLSearchParams) => fetch(root + p, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: body.toString() });
    try {
      const page = await (await fetch(`${root}/crash-explainer?package=pack5`)).text();
      expect(page).toContain('value="pack5" data-cases="5" checked');
      const f = new URLSearchParams({ ...base, package: "pack3" });
      for (const n of [1, 2]) { f.append("caseSummary", summary(n)); f.append("filesLink", link(n)); }
      let r = await post("/crash-explainer/order", f);
      expect(r.status).toBe(200);
      const thanks = await r.text();
      expect(thanks).toMatch(/1 more case to send/);
      const addPath = thanks.match(/href="[^"]*?(\/crash-explainer\/add\/[A-Za-z0-9_-]+)"/)![1];
      expect(r.headers.get("referrer-policy")).toBe("no-referrer");
      const order = await db.crashOrder.findFirstOrThrow({ include: { cases: true } });
      expect(order.cases).toHaveLength(2);
      const add = await fetch(root + addPath);
      expect(add.headers.get("x-robots-tag")).toBe("noindex");
      const addHtml = await add.text();
      expect(addHtml).toContain("2 of 3 cases sent, 1 left");
      for (const n of ["confirmAuthorised", "confirmMinimised", "confirmTerms"]) expect(addHtml).toContain(`name="${n}" required`);
      r = await post(addPath, new URLSearchParams({ caseSummary: summary(3), filesLink: link(3) }));
      expect(r.status).toBe(400);
      r = await post(addPath, new URLSearchParams({ caseSummary: summary(3), filesLink: link(3), ...confirmed }));
      expect(r.status).toBe(200);
      expect(await r.text()).toMatch(/All cases of your pack are now sent/);
      expect(await (await fetch(root + addPath)).text()).toContain("All cases of this pack have been sent");
      expect((await fetch(`${root}/crash-explainer/add/not-a-real-token-at-all-xx`)).status).toBe(404);
      // too many cases for the package: refused, nothing stored
      const g = new URLSearchParams({ ...base, package: "single" });
      for (const n of [7, 8]) { g.append("caseSummary", summary(n)); g.append("filesLink", link(n)); }
      expect((await post("/crash-explainer/order", g)).status).toBe(400);
      expect(await db.crashOrder.count()).toBe(1);
    } finally { srv.close(); }
  });

  it("purges per case: a case delivered 30 days ago goes, its open sister case stays", async () => {
    const r = await ce.createOrder({ ...base, package: "pack3", caseSummary: [summary(1), summary(2)], filesLink: [link(1), link(2)] }, notify);
    const [a, b] = await db.crashCase.findMany({ where: { orderId: r.ok ? r.id : "" }, orderBy: { n: "asc" } });
    for (const c of [a, b]) await cf.storeCaseFile({ caseId: c.id, name: "r.pdf", data: Buffer.from(`facts ${c.n}`), who: "t" });
    const delivered = new Date("2026-11-01T12:00:00Z");
    await ce.setCaseStatus(a.id, "accepted", new Date("2026-10-30T12:00:00Z"));
    expect(ce.caseDueAt((await db.crashCase.findUniqueOrThrow({ where: { id: a.id } })))?.toISOString()).toBe("2026-11-02T12:00:00.000Z");
    await ce.setCaseStatus(a.id, "delivered", delivered);
    expect(await cf.purgeDueCases(new Date(delivered.getTime() + 29 * DAY))).toEqual({ purged: 0 });
    expect(await cf.purgeDueCases(new Date(delivered.getTime() + 31 * DAY))).toEqual({ purged: 1 });
    const [pa, pb] = await Promise.all([a, b].map((c) => db.crashCase.findUniqueOrThrow({ where: { id: c.id } })));
    expect(pa).toMatchObject({ filesStatus: "purged", summary: cf.PURGED_SUMMARY, filesLink: "" });
    expect(pb).toMatchObject({ filesStatus: "encrypted", summary: summary(2), filesLink: link(2) });
    expect(await cf.listCaseFiles(b.id)).toEqual(["r.pdf"]);
    expect(await cf.listCaseFiles(a.id)).toEqual([]);
    const v = await ce.crashView();
    const row = v.orders.find((o) => o.id === a.orderId)!;
    expect(row.creditsInfo).toMatchObject({ total: 3, used: 2, left: 1 });
    expect(row.cases.map((c) => c.files.status)).toEqual(["purged", "encrypted"]);
    expect(row.addUrl).toMatch(/\/crash-explainer\/add\//);
    expect((row as { addToken?: unknown }).addToken).toBeUndefined();
  });

  it("the migration turns an order from before packages into one case with the same id; its stored files still open", async () => {
    // An order as the old code stored it: no case row, facts on the order, a file encrypted under the order's id.
    const old = await db.crashOrder.create({ data: { firmName: "Old Firm", email: "info@old.test", caseSummary: summary(1), filesLink: link(1), status: "delivered", note: "Country: US",
      closedAt: new Date("2026-12-01T00:00:00Z"), filesStatus: "encrypted", createdAt: new Date("2026-11-20T00:00:00Z") } });
    const dir = path.join(tmp, "crash-explainer", "orders", old.id, "files");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "police.pdf.enc"), cf.encryptBuffer(Buffer.from("old facts"), cf.parseFilesKey(key)!, `${old.id}/police.pdf`));
    const sql = await readFile("prisma/migrations/20261216010000_crash_packages/migration.sql", "utf8");
    const backfill = sql.slice(sql.indexOf("-- BACKFILL")).split(";").map((x) => x.trim()).filter((x) => /^(--[^\n]*\n)*\s*(INSERT|UPDATE)/.test(x));
    expect(backfill).toHaveLength(3);
    for (let run = 0; run < 2; run++) for (const q of backfill) await db.$executeRawUnsafe(q);   // safe to re-run
    const o = await db.crashOrder.findUniqueOrThrow({ where: { id: old.id }, include: { cases: true } });
    expect(o).toMatchObject({ package: "single", credits: 1, country: "US", firmName: "Old Firm" });
    expect(o.creditsExpireAt?.toISOString()).toBe("2027-05-20T00:00:00.000Z");
    expect(o.cases).toHaveLength(1);
    expect(o.cases[0]).toMatchObject({ id: old.id, n: 1, summary: summary(1), filesLink: link(1), status: "delivered", filesStatus: "encrypted" });
    expect(o.cases[0].closedAt?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    const file = await cf.readCaseFile({ caseId: old.id, name: "police.pdf", who: "t" });
    expect(file.ok && file.data.toString()).toBe("old facts");
    // and its purge clock still runs, wiping the order's old copy of the facts too
    expect(await cf.purgeDueCases(new Date("2027-01-15T00:00:00Z"))).toEqual({ purged: 1 });
    expect(await db.crashOrder.findUniqueOrThrow({ where: { id: old.id } })).toMatchObject({ caseSummary: cf.PURGED_SUMMARY, filesLink: "" });
  });

  it("Jarne's to-do follows the real state: files key, address, one payment link per package", async () => {
    delete process.env.CRASH_FILES_KEY;
    let ids = (await ce.jarneTodo()).map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining(["crash-files-key", "crash-address", "crash-pay-single", "crash-pay-pack3", "crash-pay-pack5"]));
    process.env.CRASH_FILES_KEY = key;
    await ce.saveSettings({ postalAddress: "1 Main St, Austin, TX", paymentLink: "https://buy.stripe.com/one", paymentLinkPack5: "https://buy.stripe.com/five" });
    ids = (await ce.jarneTodo()).map((t) => t.id);
    expect(ids).not.toContain("crash-files-key");
    expect(ids).not.toContain("crash-address");
    expect(ids).not.toContain("crash-pay-single");
    expect(ids).not.toContain("crash-pay-pack5");
    expect(ids).toContain("crash-pay-pack3");
    // 21 Dec: Jarne checked the live $390 link (a normal "crash explainer" checkout); the Stripe line goes once confirmed
    expect(ids).toContain("crash-stripe-active");
    await ce.saveSettings({ stripeCheckedAt: "2026-12-21T19:30:00.000Z" });
    expect((await ce.jarneTodo()).map((t) => t.id)).not.toContain("crash-stripe-active");
    await ce.saveSettings({ paymentLinkSingle: "" });
    expect((await ce.loadSettings()).paymentLink).toBe("");
    expect((await ce.jarneTodo()).every((t) => t.section === "crash" && t.doc === (t.id === "crash-stripe-active" ? "jarne-week" : "crash-steps"))).toBe(true);
  });

  // 15 Dec: without an activated Stripe account a firm cannot pay, or the money never reaches Jarne.
  it("asks Jarne to check the Stripe activation until the first order is marked paid", async () => {
    expect((await ce.jarneTodo()).map((t) => t.id)).toContain("crash-stripe-active");
    // 21 Dec: first in the list, with the week's steps document (which Stripe account, what Stripe asks).
    expect((await ce.jarneTodo())[0]).toMatchObject({ id: "crash-stripe-active", doc: "jarne-week", link: "https://dashboard.stripe.com/account/onboarding" });
    const o = await db.crashOrder.create({ data: { firmName: "A Law", email: "info@a-law.test", caseSummary: "x", filesLink: "", paidAt: new Date() } as never });
    expect((await ce.jarneTodo()).map((t) => t.id)).not.toContain("crash-stripe-active");
    await db.crashOrder.delete({ where: { id: o.id } });
  });
});
