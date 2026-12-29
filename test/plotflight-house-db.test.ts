// The house film's photo routes against a throwaway database (TEST_DATABASE_URL): the whole customer path, and everything
// a stranger could try: no secret, someone else's secret, wrong files, a picture bomb, too many, path tricks.
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import express from "express";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { MailParts } from "../src/lib/plotflight.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const dir = mkdtempSync(path.join(tmpdir(), "pf-photos-"));
process.env.STORAGE_DIR = dir;
process.env.CRASH_FILES_KEY = randomBytes(32).toString("base64");
const { mails } = vi.hoisted(() => ({ mails: [] as { to: string; m: MailParts }[] }));
vi.mock("../src/lib/notify.js", async (orig) => ({ ...(await orig<object>()), urgent: async () => undefined }));
vi.mock("../src/plotflightHost.js", async (orig) => ({ ...(await orig<object>()), sendCustomerMail: async (to: string, m: MailParts) => { mails.push({ to, m }); return { sent: true, id: `re_${mails.length}` }; } }));

const GB = 1024 ** 3;
let jpg: Buffer, png: Buffer, webp: Buffer;

describe.skipIf(!url)("house film photos (DB)", () => {
  const clean = async () => { await (await import("../src/db.js")).db.setting.deleteMany({ where: { key: { in: ["plotflight.orders", "plotflight.settings"] } } }); };
  beforeAll(async () => {
    const pic = sharp({ create: { width: 3200, height: 2400, channels: 3, background: "#a98" } });
    jpg = await pic.clone().withExif({ IFD0: { Copyright: "SECRETOWNER" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "30/1 5/1 0/1" } }).jpeg().toBuffer();
    png = await sharp({ create: { width: 800, height: 600, channels: 4, background: "#a988" } }).png().toBuffer();
    webp = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#a98" } }).webp().toBuffer();
  });
  beforeEach(async () => { mails.length = 0; await clean(); });
  afterAll(async () => { rmSync(dir, { recursive: true, force: true }); if (url) { await clean(); await (await import("../src/db.js")).db.$disconnect(); } });

  type Reply = { status: number; j: Record<string, any>; res: Response };
  type Site = {
    order: (o?: object, ip?: string) => Promise<{ id: string; upload: string | null } & Record<string, any>>;
    call: (method: string, p: string, token?: string, body?: Buffer | object, headers?: Record<string, string>) => Promise<Reply>;
    send: (o: { id: string; upload: string | null }, data: Buffer, q?: string, headers?: Record<string, string>) => Promise<Reply>;
  };
  async function site(run: (s: Site) => Promise<void>, opts: object = {}) {
    const { plotflightRoutes } = await import("../src/plotflightHost.js"), { plotflightPhotoRoutes } = await import("../src/plotflightPhotoRoutes.js");
    const app = express();
    const admin: express.RequestHandler = (q, r, n) => { if (q.header("authorization") === "Bearer boss") n(); else r.status(401).json({ error: "unauthorized" }); };
    const o = { houseLive: true, free: async () => 50 * GB, ...opts };
    plotflightRoutes(app, admin, o); plotflightPhotoRoutes(app, admin, o);
    const srv = app.listen(0), at = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/plotflight/orders`;
    const call: Site["call"] = async (method, p, token, body, headers = {}) => {
      const raw = Buffer.isBuffer(body);
      const res = await fetch(`${at}${p}`, { method, headers: { ...(token ? { "x-upload-token": token } : {}), ...(body ? { "content-type": raw ? "image/jpeg" : "application/json" } : {}), ...headers }, body: raw ? new Uint8Array(body) : body ? JSON.stringify(body) : undefined });
      return { status: res.status, j: await res.clone().json().catch(() => ({})), res };
    };
    let n = 0;
    try {
      await run({
        call, send: (x, data, q = "kind=room&room=Kitchen", h) => call("POST", `/${x.id}/photos?${q}`, x.upload ?? undefined, data, h),
        order: async (x = {}, ip = `198.51.100.${++n}`) => (await call("POST", "", undefined, { name: "Ann Lee", email: "ann@land.test", role: "agent", country: "United States", address: "1 Test Rd", package: "home_inside", consent: true, photoRights: true, ...x }, { "x-real-ip": ip })).j as never,
      });
    } finally { srv.close(); srv.closeAllConnections(); }
  }
  const stored = async (id: string) => (await (await import("../src/plotflightHost.js")).plotflightOrders()).find((o) => o.id === id)!;
  const onDisk = (id: string) => { try { return readdirSync(path.join(dir, "plotflight", "orders", id)); } catch { return []; } };

  it("goes from the order to the payment link: photos, confirmation, check, own link only", async () => {
    await site(async ({ order, send, call }) => {
      const o = await order();
      expect(o).toMatchObject({ ok: true, id: expect.stringMatching(/^pf_/), upload: expect.any(String) });
      expect(mails, "no mail before we can say what came in").toHaveLength(0);
      expect((await send(o, jpg)).status).toBe(200);
      expect((await send(o, png, "kind=room&room=Bath")).j.missing).toEqual(["outside"]);
      expect((await call("POST", `/${o.id}/photos/done`, o.upload!, {})).j).toMatchObject({ ok: true, done: false, missing: ["outside"] });
      await vi.waitFor(() => expect(mails).toHaveLength(1));
      expect(mails[0].m.text).toContain("Still missing: photos of the house outside");
      const link = mails[0].m.text.match(/send-photos#(pf_[a-z0-9]+)\.(\S+?)[\s.]*\n/)!;
      expect(link[1]).toBe(o.id);
      const refused = await call("POST", `/${o.id}/confirm`, undefined, {}, { authorization: "Bearer boss" });
      expect(refused).toMatchObject({ status: 409, j: { error: expect.stringMatching(/buitenkant ontbreken/) } });
      // "Send the rest", days later, with the secret from the mail.
      expect((await call("GET", `/${o.id}/photos`, link[2])).j.files).toHaveLength(2);
      expect((await send({ id: o.id, upload: link[2] }, webp, "kind=outside")).j.missing).toEqual([]);
      expect((await send(o, Buffer.from("%PDF-1.7 a plan of the house"), "kind=plan")).status).toBe(200);
      expect((await call("POST", `/${o.id}/photos/done`, o.upload!, {})).j).toMatchObject({ done: true });
      await vi.waitFor(() => expect(mails).toHaveLength(2));
      expect(mails[1].m.subject).toContain("everything is in");
      await call("POST", `/${o.id}/photos/done`, o.upload!, {});
      expect(mails, "pressing again sends nothing").toHaveLength(2);
      // No own payment link yet: refuse, never the cheaper home link.
      const boss = { authorization: "Bearer boss" };
      await call("POST", "/../settings", undefined, { payLinks: { home: "https://buy.stripe.com/cheap" } }, boss);
      const none = await call("POST", `/${o.id}/confirm`, undefined, {}, boss);
      expect(none).toMatchObject({ status: 409, j: { error: expect.stringMatching(/woningfilm.*nooit een goedkopere/) } });
      await call("POST", "/../settings", undefined, { payLinks: { home_inside: "https://buy.stripe.com/house" } }, boss);
      expect((await call("POST", `/${o.id}/confirm`, undefined, {}, boss)).j.payUrl).toMatch(/^https:\/\/buy\.stripe\.com\/house\?client_reference_id=pf_/);
      expect((await call("POST", `/${o.id}/deliver`, undefined, { files: [{ label: "Film", url: "https://x.test/a.mp4" }] }, boss)), "the version without our name is part of the sale").toMatchObject({ status: 400, j: { error: expect.stringMatching(/mlsUrl/) } });
    });
  });

  it("keeps the photos private, encrypted, small and without the phone's data", async () => {
    await site(async ({ order, send, call }) => {
      const o = await order(), fid = (await send(o, jpg)).j.file as string;
      expect(onDisk(o.id)).toEqual([`${fid}.enc`]);
      const blob = readFileSync(path.join(dir, "plotflight", "orders", o.id, `${fid}.enc`));
      expect(blob.subarray(0, 3)).not.toEqual(jpg.subarray(0, 3));
      expect((await call("GET", `/${o.id}/photo-files/${fid}`, o.upload!)).status, "not even with the customer's own secret").toBe(401);
      const got = await call("GET", `/${o.id}/photo-files/${fid}`, undefined, undefined, { authorization: "Bearer boss" }), back = Buffer.from(await got.res.arrayBuffer());
      expect(got.res.headers.get("cache-control")).toBe("private, no-store");
      const meta = await sharp(back).metadata();
      expect([meta.format, meta.width, meta.exif]).toEqual(["jpeg", 3000, undefined]);
      expect(jpg.includes("SECRETOWNER")).toBe(true); expect(back.includes("SECRETOWNER")).toBe(false);
      const list = (await call("GET", "", undefined, undefined, { authorization: "Bearer boss" })).j.orders[0];
      expect(list.house.nonce).toBeUndefined(); expect(list.missing).toEqual(["outside"]);
      expect(JSON.stringify(list)).not.toContain(o.upload!);
    });
  });

  it("opens nothing without the secret, with another order's, or by path tricks", async () => {
    await site(async ({ order, send, call }) => {
      const a = await order(), b = await order(), fid = (await send(a, jpg)).j.file as string;
      expect((await send({ id: a.id, upload: null }, jpg)).status).toBe(403);
      expect((await send({ id: a.id, upload: b.upload }, jpg)).status).toBe(403);
      expect((await call("GET", `/${a.id}/photos`, b.upload!)).status).toBe(403);
      expect((await call("DELETE", `/${a.id}/photos/${fid}`, b.upload!)).status).toBe(403);
      expect((await call("DELETE", `/${b.id}/photos/${fid}`, b.upload!)).status, "another order's photo through your own").toBe(404);
      expect((await call("GET", "/pf_unknown1/photos", a.upload!)).j).toEqual((await call("GET", `/${a.id}/photos`, "x")).j);
      for (const p of [`/${a.id}/photo-files/..%2F..%2F..%2Fetc%2Fpasswd`, `/..%2F${a.id}/photo-files/${fid}`, `/${a.id}/photo-files/f_00`]) expect((await call("GET", p, undefined, undefined, { authorization: "Bearer boss" })).status, p).toBe(404);
      expect((await call("DELETE", `/${a.id}/photos/..%2F${fid}`, a.upload!)).status).toBe(404);
      expect(onDisk(a.id)).toHaveLength(1);
      const named = await send(b, jpg, `kind=room&room=${encodeURIComponent("../../x<script>")}`);
      expect(named.j.files[0].room).toBe("../../x script");
      expect(onDisk(b.id)[0]).toMatch(/^f_[a-f0-9]{16}\.enc$/);
    });
  });

  it("refuses what is no photo, each with a plain reason, and stores nothing of it", async () => {
    const heic = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic"), randomBytes(200)]);
    const bomb = await sharp({ create: { width: 12_000, height: 8000, channels: 3, background: "#fff" } }).png({ compressionLevel: 9 }).toBuffer();
    expect(bomb.length).toBeLessThan(1_000_000);
    await site(async ({ order, send }) => {
      const o = await order(), bad: [string, Buffer, string, number][] = [
        ["heic", heic, "kind=room", 415], ["type", Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script/></svg>"), "kind=room", 415], ["type", Buffer.from("<html><script>1</script></html>"), "kind=outside", 415],
        ["pdf", Buffer.from("%PDF-1.7 not a photo"), "kind=room", 415], ["huge", bomb, "kind=room", 400], ["broken", jpg.subarray(0, 900), "kind=room", 400],
        ["small", await sharp({ create: { width: 40, height: 40, channels: 3, background: "#fff" } }).jpeg().toBuffer(), "kind=room", 400],
        ["kind", jpg, "kind=../../x", 400], ["large", Buffer.alloc(12 * 1024 * 1024 + 1, 1), "kind=room", 413],
      ];
      for (const [code, data, q, status] of bad) { const r = await send(o, data, q); expect([r.j.code, r.status], code).toEqual([code, status]); expect(r.j.error).toMatch(/^[A-Z].*\.$/); }
      expect(onDisk(o.id)).toEqual([]);
      const nl = await order({ site: "nl", country: "Belgium" });
      expect((await send(nl, heic)).j.error).toMatch(/Instellingen, Camera/);
    });
  });

  it("holds the limits, also for files sent side by side, and stops on a full disk", async () => {
    const { LIMITS } = await import("../src/lib/plotHouse.js"), { updateSetting } = await import("../src/db.js");
    await site(async ({ order, send }) => {
      const o = await order();
      const fake = Array.from({ length: LIMITS.orderFiles - 2 }, (_, i) => ({ id: `f_${String(i).padStart(16, "0")}`, kind: "room", type: "jpg", bytes: 10, at: new Date().toISOString() }));
      await updateSetting<any[]>("plotflight.orders", (cur) => cur!.map((x) => (x.id === o.id ? { ...x, house: { ...x.house, files: fake } } : x)));
      const five = await Promise.all([1, 2, 3, 4, 5].map((n) => sharp({ create: { width: 400 + n, height: 300, channels: 3, background: "#777" } }).jpeg().toBuffer()));
      const r = await Promise.all(five.map((x) => send(o, x)));
      expect(r.filter((x) => x.status === 200)).toHaveLength(2);
      expect((await stored(o.id)).house!.files).toHaveLength(LIMITS.orderFiles);
      expect(onDisk(o.id)).toHaveLength(2);
    });
    await site(async ({ order, send }) => { const o = await order(); expect((await send(o, webp)).j.code).toBe("disk"); expect(onDisk(o.id)).toEqual([]); }, { free: async () => 5 * GB });
    await site(async ({ order, send }) => { const o = await order(); expect([(await send(o, webp)).status, (await send(o, webp)).status, (await send(o, webp)).status]).toEqual([200, 200, 429]); }, { visitorPerHour: 2 });
  });

  it("stores a photo once when it is sent again after a dropped line, also side by side", async () => {
    await site(async ({ order, send, call }) => {
      const o = await order(), first = (await send(o, webp)).j.file;
      expect((await send(o, webp)).j.file).toBe(first);
      const both = await Promise.all([send(o, webp, "kind=outside"), send(o, webp, "kind=outside")]);
      expect(both[0].j.file).toBe(both[1].j.file);
      expect((await stored(o.id)).house!.files).toHaveLength(2); expect(onDisk(o.id)).toHaveLength(2);
      await call("DELETE", `/${o.id}/photos/${first}`, o.upload!);
      expect((await send(o, webp)).j.file).not.toBe(first);
    });
  });

  it("lets the customer sort and take back until we checked, not after", async () => {
    await site(async ({ order, send, call }) => {
      const o = await order(), a = (await send(o, webp)).j.file, b = (await send(o, webp, "kind=outside")).j.file;
      expect((await call("POST", `/${o.id}/photos/${a}`, o.upload!, { room: "Bedroom 2" })).j.files[0]).toEqual({ id: a, kind: "room", room: "Bedroom 2" });
      expect((await call("POST", `/${o.id}/photos/${a}`, o.upload!, { kind: "outside" })).j).toMatchObject({ missing: ["rooms"] });
      expect((await call("DELETE", `/${o.id}/photos/${a}`, o.upload!)).j.files).toHaveLength(1);
      expect(onDisk(o.id)).toEqual([`${b}.enc`]);
      await call("POST", `/${o.id}/status`, undefined, { status: "checked" }, { authorization: "Bearer boss" });
      expect((await call("DELETE", `/${o.id}/photos/${b}`, o.upload!)).j.code).toBe("locked");
      await call("POST", `/${o.id}/status`, undefined, { status: "refused" }, { authorization: "Bearer boss" });
      expect((await send(o, webp)).j.code).toBe("closed");
    });
  });

  it("takes a link instead of photos, and says so when the server has no key", async () => {
    await site(async ({ order, call }) => {
      const o = await order();
      expect((await call("POST", `/${o.id}/photos/done`, o.upload!, { listing: "javascript:alert(1)" })).j.missing).toHaveLength(2);
      expect((await call("POST", `/${o.id}/photos/done`, o.upload!, { listing: "https://photos.test/folder" })).j).toMatchObject({ done: true, missing: [] });
      expect((await stored(o.id)).listing).toBe("https://photos.test/folder");
    });
    const key = process.env.CRASH_FILES_KEY; delete process.env.CRASH_FILES_KEY;
    try { await site(async ({ order, send }) => { const o = await order(); expect(o).toMatchObject({ ok: true, upload: null }); expect((await send({ id: o.id, upload: "x" }, webp)).status).toBe(403); }); }
    finally { process.env.CRASH_FILES_KEY = key; }
  });

  it("confirms a closed page by itself, and deletes photos on time", async () => {
    const { housePhotosTick } = await import("../src/plotflightPhotoRoutes.js"), H = 3_600_000;
    await site(async ({ order, send }) => {
      const o = await order(); await send(o, webp);
      expect(await housePhotosTick()).toMatchObject({ mailed: 0, purged: 0 });
      expect(await housePhotosTick(Date.now() + H)).toMatchObject({ mailed: 1, purged: 0 });
      expect(await housePhotosTick(Date.now() + H)).toMatchObject({ mailed: 0 });
      expect(mails[0].m.text).toContain("1 photo of the inside (Kitchen 1)");
      const stray = path.join(dir, "plotflight", "orders", o.id, "f_ffffffffffffffff.enc");
      writeFileSync(stray, "x"); utimesSync(stray, new Date(Date.now() - 2 * H), new Date(Date.now() - 2 * H));
      expect(await housePhotosTick()).toMatchObject({ strays: 1 });
      expect(onDisk(o.id)).toHaveLength(1);
      expect(await housePhotosTick(Date.now() + 49 * H)).toMatchObject({ purged: 1 });
      expect(onDisk(o.id)).toEqual([]);
      expect((await stored(o.id)).house).toMatchObject({ files: [], deletedAt: expect.any(String) });
      expect((await send(o, webp)).status, "the link still works to start again").toBe(200);
    });
  });

  it("does nothing at all while the switch is off", async () => {
    await site(async ({ order, call }) => {
      expect(await order()).toMatchObject({ ok: false });
      expect((await call("GET", "/pf_abc1234/photos", "x")).status).toBe(404);
    }, { houseLive: false });
  });
});
