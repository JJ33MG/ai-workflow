// Crash Explainer case files against a real PostgreSQL (skipped without TEST_DATABASE_URL): stored only encrypted in a
// per-case folder (packages, 15 Dec: the rules apply per case), refused (and logged) without CRASH_FILES_KEY, every access logged, and purged 30 days after delivery
// or at once on "delete now", with the case facts wiped from the order too.
import { randomBytes } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const key = randomBytes(32).toString("base64");
const DAY = 24 * 3600_000;

describe.skipIf(!url)("crash files (DB)", async () => {
  const { db } = await import("../src/db.js");
  const { config } = await import("../src/config.js");
  const cf = await import("../src/lib/crashFiles.js");
  const ce = await import("../src/lib/crashExplainer.js");
  let tmp = "";
  const prevStorage = config.storageDir;
  const prevKey = process.env.CRASH_FILES_KEY;

  // An order with one case; `o.id` below is the CASE id (files live per case), `o.orderId` its order.
  const newOrder = async () => {
    const order = await db.crashOrder.create({ data: { firmName: "Smith Law", email: "intake@smithlaw.com", caseSummary: "", filesLink: "",
      cases: { create: [{ n: 1, summary: "Rear-end at Elm St, client stopped at red.", filesLink: "https://www.dropbox.com/s/abc/r.pdf?dl=0" }] } }, include: { cases: true } });
    return order.cases[0];
  };

  beforeAll(async () => {
    tmp = await mkdtemp(path.join(os.tmpdir(), "crashfiles-"));
    (config as { storageDir: string }).storageDir = tmp;
  });
  beforeEach(async () => {
    await db.crashFileAccess.deleteMany(); await db.crashOrder.deleteMany();
    process.env.CRASH_FILES_KEY = key;
  });
  afterAll(async () => {
    await db.crashFileAccess.deleteMany(); await db.crashOrder.deleteMany();
    (config as { storageDir: string }).storageDir = prevStorage;
    if (prevKey === undefined) delete process.env.CRASH_FILES_KEY; else process.env.CRASH_FILES_KEY = prevKey;
    await rm(tmp, { recursive: true, force: true });
    await db.$disconnect();
  });

  it("refuses to store anything without CRASH_FILES_KEY, writes nothing and logs the refusal", async () => {
    delete process.env.CRASH_FILES_KEY;
    const o = await newOrder();
    const r = await cf.storeCaseFile({ caseId: o.id, name: "report.pdf", data: Buffer.from("secret facts"), who: "test" });
    expect(r).toMatchObject({ ok: false });
    expect(r.ok ? "" : r.error).toMatch(/CRASH_FILES_KEY/);
    await expect(readdir(cf.caseDir(o.id))).rejects.toThrow();
    expect((await db.crashCase.findUniqueOrThrow({ where: { id: o.id } })).filesStatus).toBe("none");
    expect((await db.crashFileAccess.findMany()).map((a) => [a.action, a.orderId, a.caseId])).toEqual([["refused", o.orderId, o.id]]);
  });

  it("stores only ciphertext in the order's own folder, reads it back, and logs who/when/what", async () => {
    const o = await newOrder();
    const plain = Buffer.from("Police report: unit 2 failed to yield.");
    expect(await cf.storeCaseFile({ caseId: o.id, name: "../Police Report.pdf", data: plain, who: "Jarne (dashboard)" })).toMatchObject({ ok: true, name: "Police_Report.pdf" });
    const files = await readdir(path.join(cf.caseDir(o.id), "files"));
    expect(files).toEqual(["Police_Report.pdf.enc"]);
    const raw = await readFile(path.join(cf.caseDir(o.id), "files", files[0]));
    expect(raw.includes(plain)).toBe(false);
    expect(cf.caseDir(o.id).startsWith(path.resolve(tmp))).toBe(true);
    const back = await cf.readCaseFile({ caseId: o.id, name: "Police_Report.pdf", who: "Jarne (dashboard)" });
    expect(back.ok && back.data.equals(plain)).toBe(true);
    const ord = await db.crashCase.findUniqueOrThrow({ where: { id: o.id } });
    expect(ord.filesStatus).toBe("encrypted");
    expect(ord.filesStoredAt).toBeInstanceOf(Date);
    const log = await db.crashFileAccess.findMany({ where: { caseId: o.id }, orderBy: { at: "asc" } });
    expect(log.map((a) => [a.action, a.who, a.detail])).toEqual([["stored", "Jarne (dashboard)", "Police_Report.pdf"], ["read", "Jarne (dashboard)", "Police_Report.pdf"]]);
    expect(await cf.listCaseFiles(o.id)).toEqual(["Police_Report.pdf"]);
  });

  it("an unknown order id or a path trick never reaches the disk", async () => {
    expect(() => cf.caseDir("../../etc")).toThrow();
    expect(await cf.storeCaseFile({ caseId: "nope-not-there-123", name: "a.pdf", data: Buffer.from("x"), who: "t" })).toMatchObject({ ok: false });
  });

  it("purges 30 days after delivery, not a day earlier, and wipes the case facts from the order", async () => {
    const o = await newOrder();
    await cf.storeCaseFile({ caseId: o.id, name: "r.pdf", data: Buffer.from("x"), who: "t" });
    const delivered = new Date("2026-11-01T12:00:00Z");
    await ce.setOrderStatus(o.orderId, "delivered", delivered);
    expect((await db.crashCase.findUniqueOrThrow({ where: { id: o.id } })).closedAt?.toISOString()).toBe(delivered.toISOString());

    expect(await cf.purgeDueCases(new Date(delivered.getTime() + 30 * DAY - 60_000))).toEqual({ purged: 0 });
    expect((await readdir(path.join(cf.caseDir(o.id), "files"))).length).toBe(1);

    expect(await cf.purgeDueCases(new Date(delivered.getTime() + 30 * DAY + 60_000))).toEqual({ purged: 1 });
    await expect(readdir(cf.caseDir(o.id))).rejects.toThrow();
    const after = await db.crashCase.findUniqueOrThrow({ where: { id: o.id } });
    expect(after).toMatchObject({ filesStatus: "purged", filesLink: "", summary: "[deleted after delivery]" });
    expect(after.filesPurgedAt).toBeInstanceOf(Date);
    expect((await db.crashOrder.findUniqueOrThrow({ where: { id: o.orderId } })).firmName).toBe("Smith Law");   // the business record stays
    const log = await db.crashFileAccess.findMany({ where: { caseId: o.id, action: "purged" } });
    expect(log).toHaveLength(1);
    expect(log[0].who).toBe("purge job");
    // safe to re-run
    expect(await cf.purgeDueCases(new Date(delivered.getTime() + 60 * DAY))).toEqual({ purged: 0 });
  });

  it("keeps an open order's files, and 'delete now' purges at once", async () => {
    const o = await newOrder();
    await cf.storeCaseFile({ caseId: o.id, name: "r.pdf", data: Buffer.from("x"), who: "t" });
    expect(await cf.purgeDueCases(new Date(Date.now() + 365 * DAY))).toEqual({ purged: 0 });
    await cf.purgeOrderFiles(o.orderId, "Jarne (dashboard)", "delete now");
    await expect(readdir(cf.caseDir(o.id))).rejects.toThrow();
    expect((await db.crashCase.findUniqueOrThrow({ where: { id: o.id } })).filesStatus).toBe("purged");
    const r = await cf.readCaseFile({ caseId: o.id, name: "r.pdf", who: "t" });
    expect(r.ok).toBe(false);
  });

  it("fetches a Dropbox link into encrypted storage, refuses a web page, and refuses without the key before fetching", async () => {
    const o = await newOrder();
    const calls: string[] = [];
    const fetchBin = async (u: string) => { calls.push(u); return { ok: true, status: 200, contentType: "application/pdf", fileName: "report.pdf", data: Buffer.from("%PDF facts") }; };
    expect(await cf.fetchCaseFiles(o.id, { who: "t", fetchBin })).toMatchObject({ ok: true, name: "report.pdf" });
    expect(calls).toEqual(["https://www.dropbox.com/s/abc/r.pdf?dl=1"]);
    const page = async () => ({ ok: true, status: 200, contentType: "text/html", fileName: "", data: Buffer.from("<html>") });
    expect(await cf.fetchCaseFiles(o.id, { who: "t", fetchBin: page })).toMatchObject({ ok: false });
    delete process.env.CRASH_FILES_KEY;
    calls.length = 0;
    expect(await cf.fetchCaseFiles(o.id, { who: "t", fetchBin })).toMatchObject({ ok: false });
    expect(calls).toEqual([]);
  });

  it("serves the three documents and the order form's confirmations; file routes refuse without the key", async () => {
    const express = (await import("express")).default;
    const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");
    const app = express();
    app.use(express.json());
    crashExplainerRoutes(app, (_q, _r, next) => next(), { ordersPerHour: 1000, addsPerHour: 1000 });
    const srv = app.listen(0);
    const base = `http://127.0.0.1:${(srv.address() as { port: number }).port}`;
    try {
      for (const doc of ["terms", "confidentiality", "privacy"]) {
        const html = await (await fetch(`${base}/crash-explainer/${doc}`)).text();
        expect(html).not.toContain("Draft — to be checked by a lawyer"); // Jarne, 15 Dec: no lawyer review, final documents
        expect(html).toContain(ce.TERMS_VERSION);
        expect(html).not.toContain("{{");
      }
      const offer = await (await fetch(`${base}/crash-explainer`)).text();
      for (const n of ["confirmAuthorised", "confirmMinimised", "confirmTerms", "/crash-explainer/confidentiality", "/crash-explainer/privacy", "medical records"]) expect(offer).toContain(n);
      expect(offer).not.toContain('name="consent"');
      const o = await newOrder();
      delete process.env.CRASH_FILES_KEY;
      const r = await fetch(`${base}/api/crash-explainer/cases/${o.id}/fetch-files`, { method: "POST" });
      expect(r.status).toBe(409);
      expect((await r.json()).error).toMatch(/CRASH_FILES_KEY/);
      const up = await fetch(`${base}/api/crash-explainer/cases/${o.id}/files`, { method: "POST", headers: { "content-type": "application/octet-stream", "x-file-name": "r.pdf" }, body: "facts" });
      expect(up.status).toBe(409);
      process.env.CRASH_FILES_KEY = key;
      const up2 = await fetch(`${base}/api/crash-explainer/cases/${o.id}/files`, { method: "POST", headers: { "content-type": "application/octet-stream", "x-file-name": "r.pdf" }, body: "facts" });
      expect(up2.status).toBe(200);
      expect(await (await fetch(`${base}/api/crash-explainer/cases/${o.id}/files/r.pdf`)).text()).toBe("facts");
      expect((await fetch(`${base}/api/crash-explainer/orders/${o.orderId}/purge`, { method: "POST" })).status).toBe(200);
      expect((await db.crashCase.findUniqueOrThrow({ where: { id: o.id } })).filesStatus).toBe("purged");
    } finally { srv.close(); }
  });

  it("shows per case on the dashboard: file status", async () => {
    const o = await newOrder();
    await cf.storeCaseFile({ caseId: o.id, name: "r.pdf", data: Buffer.from("x"), who: "t" });
    const v = await ce.crashView();
    const row = v.orders.find((x) => x.id === o.orderId)!;
    expect(row.cases[0].files).toMatchObject({ status: "encrypted", names: ["r.pdf"], purgeDueAt: null });
    expect(v.filesKey.ok).toBe(true);
    delete process.env.CRASH_FILES_KEY;
    expect((await ce.crashView()).filesKey).toMatchObject({ ok: false });
  });
});
