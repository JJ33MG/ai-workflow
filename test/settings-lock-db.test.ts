// Settings rows used as tables (video.library, video.approved, calendar.entries, clipping.posted...) are written by the
// worker, HTTP routes and in-process feeds at the same time. updateSetting locks the row (SELECT ... FOR UPDATE) for the
// read-modify-write, so no write is lost. Needs TEST_DATABASE_URL.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("updateSetting (database)", async () => {
  const { db, getSetting, setSetting, updateSetting } = await import("../src/db.js");
  const KEY = "test.lock.list";

  const clean = async () => {
    await db.setting.deleteMany({ where: { key: { startsWith: "test.lock." } } });
    await db.setting.deleteMany({ where: { key: { in: ["video.library", "video.approved", "clipping.posted", "calendar.entries"] } } });
  };
  beforeEach(clean);
  afterAll(clean);

  it("keeps every one of 20 parallel appends on a missing key", async () => {
    await Promise.all(Array.from({ length: 20 }, (_, i) => updateSetting<number[]>(KEY, async (cur) => {
      await new Promise((r) => setTimeout(r, 5));  // widen the window a lost update would need
      return [...(cur ?? []), i];
    })));
    const list = (await getSetting<number[]>(KEY))!;
    expect(list).toHaveLength(20);
    expect([...list].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i));
  });

  it("keeps every one of 20 parallel appends on an existing key", async () => {
    await setSetting(KEY, ["start"]);
    await Promise.all(Array.from({ length: 20 }, (_, i) => updateSetting<string[]>(KEY, (cur) => [...(cur ?? []), `x${i}`])));
    expect((await getSetting<string[]>(KEY))!).toHaveLength(21);
  });

  it("returns the stored value and changes nothing when the update throws", async () => {
    expect(await updateSetting<{ n: number }>(KEY, (cur) => ({ n: (cur?.n ?? 0) + 1 }))).toEqual({ n: 1 });
    await expect(updateSetting(KEY, () => { throw new Error("nope"); })).rejects.toThrow("nope");
    expect(await getSetting(KEY)).toEqual({ n: 1 });
    await expect(updateSetting("test.lock.never", () => { throw new Error("nope"); })).rejects.toThrow("nope");
    expect(await db.setting.findUnique({ where: { key: "test.lock.never" } })).toBeNull();
  });

  it("the video library loses no postedUrl or upload kit when the worker and a route write at once", async () => {
    const { keepVideo, markPosted, setUploadKit, videoLibrary } = await import("../src/lib/videoPosts.js");
    const urls = Array.from({ length: 10 }, (_, i) => `https://brain.test/files/videos/v${i}.mp4`);
    await Promise.all(urls.map((videoUrl, i) => keepVideo({ business: "what-if", title: `V${i}`, videoUrl })));
    // Another test file may share this database and key: count only this test's videos.
    expect((await videoLibrary()).filter((k) => urls.includes(k.videoUrl))).toHaveLength(10);
    await Promise.all(urls.flatMap((videoUrl, i) => [
      markPosted(videoUrl, `https://youtu.be/id${i}`),
      setUploadKit(videoUrl, { ytTitle: `Title ${i}` }),
    ]));
    const lib = await videoLibrary();
    for (const [i, videoUrl] of urls.entries()) {
      const v = lib.find((k) => k.videoUrl === videoUrl)!;
      expect(v.postedUrl).toBe(`https://youtu.be/id${i}`);
      expect(v.ytTitle).toBe(`Title ${i}`);
    }
  });

  it("clips posted by the worker and ticked off by a route all survive", async () => {
    const { appendPosted, loadPosted, updatePosted, markSubmitted } = await import("../src/lib/clipping.js");
    await Promise.all(Array.from({ length: 10 }, (_, i) => appendPosted({ campaignId: "c", videoUrl: `https://brain.test/files/videos/c${i}.mp4`, postedUrl: null, at: new Date().toISOString(), title: `c${i}` })));
    await Promise.all([
      ...Array.from({ length: 5 }, (_, i) => updatePosted((p) => markSubmitted(p, `https://brain.test/files/videos/c${i}.mp4`, true))),
      ...Array.from({ length: 5 }, (_, i) => appendPosted({ campaignId: "c", videoUrl: `https://brain.test/files/videos/d${i}.mp4`, postedUrl: null, at: new Date().toISOString(), title: `d${i}` })),
    ]);
    const posted = (await loadPosted()).filter((p) => p.campaignId === "c" && p.videoUrl.startsWith("https://brain.test/"));
    expect(posted).toHaveLength(15);
    expect(posted.filter((p) => p.submittedAt)).toHaveLength(5);
  });
});
