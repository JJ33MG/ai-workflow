// DELETE /api/videos/upload/:name (25 Dec): files from POST /api/videos/upload stayed public forever, also a video that
// showed a private address. One file by its exact name, never one that something still uses, and the log says what went.
import { mkdtemp, mkdir, readdir, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
process.env.ADMIN_TOKEN = "test-admin-token";

const { deleteUploadedVideo, filesNaming, isUploadName } = await import("../src/lib/uploadedVideos.js");
const NAME = "00aa11bb22cc33dd.mp4";
const temp = async (...files: string[]) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "upl-"));
  for (const f of files) await writeFile(path.join(dir, f), "0123456789");
  return dir;
};

describe("the name", () => {
  it("is exactly what the upload hands out: 16 hex characters and .mp4", () => {
    expect(isUploadName(NAME)).toBe(true);
    for (const n of ["", "../00aa11bb22cc33dd.mp4", "/etc/passwd", "00aa11bb22cc33dd.mp4/", "00aa11bb22cc33dd.mp4\n", "00AA11BB22CC33DD.mp4", "00aa11bb22cc33dd.jpg", "00aa11bb22cc33dd", "0aa11bb22cc33dd.mp4", "00aa11bb22cc33dd.mp4.mp4", "%2e%2e%2f00aa11bb22cc33dd.mp4", "%.mp4", undefined, [NAME]]) {
      expect(isUploadName(n), String(n)).toBe(false);
    }
  });
});

describe("filesNaming: the built sites", () => {
  it("finds a page that shows the file, in subfolders too, and nothing else", async () => {
    const dir = await temp();
    await mkdir(path.join(dir, "example"));
    await writeFile(path.join(dir, "example/index.html"), `<video src="https://x/files/videos/${NAME}">`);
    await writeFile(path.join(dir, "index.html"), "nothing");
    expect(await filesNaming(NAME, [dir, path.join(dir, "missing")])).toEqual([path.join(dir, "example/index.html")]);
    expect(await filesNaming("ffffffffffffffff.mp4", [dir])).toEqual([]);
  });

  it("knows a video that is on plotflight.com now", async () => {
    expect((await filesNaming("78f043800f0ad3ee.mp4")).some((f) => f.includes("plotflight_site/site"))).toBe(true);
  });
});

describe("deleteUploadedVideo", () => {
  const none = async () => [] as string[];

  it("removes only that file and logs its name, size and date", async () => {
    const dir = await temp(NAME, "ffffffffffffffff.mp4");
    const lines: { message: string; data: unknown }[] = [];
    const out = await deleteUploadedVideo(NAME, { dir, references: none, log: async (message, data) => { lines.push({ message, data }); } });
    expect(out).toMatchObject({ status: 200, body: { deleted: NAME, bytes: 10 } });
    expect(await readdir(dir)).toEqual(["ffffffffffffffff.mp4"]);
    expect(lines).toHaveLength(1);
    expect(lines[0].message).toContain(NAME);
    expect(lines[0].data).toMatchObject({ name: NAME, bytes: 10 });
  });

  it("refuses a file that is still used, says where, and keeps it", async () => {
    const dir = await temp(NAME);
    const out = await deleteUploadedVideo(NAME, { dir, references: async () => ["instelling video.library"], log: async () => { throw new Error("no log"); } });
    expect(out.status).toBe(409);
    expect(JSON.stringify(out.body)).toContain("video.library");
    expect(await readdir(dir)).toEqual([NAME]);
  });

  it("keeps the file when the check itself fails", async () => {
    const dir = await temp(NAME);
    await expect(deleteUploadedVideo(NAME, { dir, references: async () => { throw new Error("db weg"); }, log: async () => {} })).rejects.toThrow("db weg");
    expect(await readdir(dir)).toEqual([NAME]);
  });

  it("answers 400 for a bad name, 404 for a missing file, and never follows a link or removes a folder", async () => {
    const dir = await temp("other.txt");
    const o = { dir, references: none, log: async () => {} };
    expect((await deleteUploadedVideo("../other.txt", o)).status).toBe(400);
    expect((await deleteUploadedVideo(NAME, o)).status).toBe(404);
    await symlink(path.join(dir, "other.txt"), path.join(dir, NAME));
    expect((await deleteUploadedVideo(NAME, o)).status).toBe(404);
    await mkdir(path.join(dir, "1111111111111111.mp4"));
    expect((await deleteUploadedVideo("1111111111111111.mp4", o)).status).toBe(404);
    expect(await readdir(dir)).toHaveLength(3);
  });
});

describe.skipIf(!url)("what still uses a file (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { databaseNaming } = await import("../src/lib/uploadedVideos.js");
  const link = (n: string) => `https://x/files/videos/${n}`;
  const agent = () => db.agent.upsert({ where: { id: "upl-test" }, update: {}, create: { id: "upl-test", name: "Upload test", phase: 1 } as never });

  it("finds the library, orders, scheduled and sent posts; not a log line, a rejected request or a dismissed task", async () => {
    await agent();
    const [lib, order, plan, sent, free] = ["a1", "a2", "a3", "a4", "a5"].map((p) => `${p}aa11bb22cc33dd.mp4`);
    await setSetting("test.upl.library", [{ videoUrl: link(lib) }]);
    await setSetting("test.upl.orders", [{ files: [{ url: link(order) }] }]);
    const t = await db.task.create({ data: { agentId: "upl-test", type: "video_publish", payload: { videoUrl: link(plan) }, status: "pending", runAfter: new Date(Date.now() + 9e8) } });
    const a = await db.approval.create({ data: { agentId: "upl-test", kind: "video_post", title: "t", details: "d", payload: { videoUrl: link(sent) }, status: "executed" } });
    await db.approval.create({ data: { agentId: "upl-test", kind: "video_post", title: "t", details: "d", payload: { videoUrl: link(free) }, status: "rejected" } });
    await db.task.create({ data: { agentId: "upl-test", type: "x", payload: { videoUrl: link(free) }, status: "dismissed" } });
    await db.log.create({ data: { agentId: "upl-test", level: "info", message: `uploaded ${free}` } });
    try {
      expect(await databaseNaming(lib)).toEqual(["instelling test.upl.library"]);
      expect(await databaseNaming(order)).toEqual(["instelling test.upl.orders"]);
      expect(await databaseNaming(plan)).toEqual([`Task ${t.id}`]);
      expect(await databaseNaming(sent)).toEqual([`Approval ${a.id}`]);
      expect(await databaseNaming(free)).toEqual([]);
    } finally {
      await db.setting.deleteMany({ where: { key: { startsWith: "test.upl." } } });
      await db.approval.deleteMany({ where: { agentId: "upl-test" } });
      await db.task.deleteMany({ where: { agentId: "upl-test" } });
      await db.log.deleteMany({ where: { agentId: "upl-test" } });
      await db.agent.delete({ where: { id: "upl-test" } });
    }
  });
});
