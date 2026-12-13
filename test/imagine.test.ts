// AI pictures and video shots (12 Dec): the request shape, the daily cap, the recorded cost and keeping the result,
// with xAI's API mocked. The database part is skipped without TEST_DATABASE_URL.
import { beforeEach, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
// imported after DATABASE_URL is set (a static import would load the database client first)
const { imageBody, ticksToCents, videoBody } = await import("../src/lib/imagine.js");

describe("request shapes (docs.grok.com, 12 Dec)", () => {
  it("asks the cheapest image model for base64 pictures, at most 4 per call", () => {
    const r = imageBody({ prompt: "an airliner", aspectRatio: "9:16", n: 9 });
    expect(r.path).toBe("/images/generations");
    expect(r.body).toEqual({ model: "grok-imagine-image", prompt: "an airliner", n: 4, response_format: "b64_json", aspect_ratio: "9:16" });
    expect(r.estimateCents).toBe(8);
  });

  it("edits from a reference picture through /images/edits", () => {
    const r = imageBody({ prompt: "same pilot, in the cockpit", imageUrl: "https://x.test/p.jpg" });
    expect(r.path).toBe("/images/edits");
    expect(r.body.image).toEqual({ url: "https://x.test/p.jpg", type: "image_url" });
    expect(r.estimateCents).toBeCloseTo(2.2);
  });

  it("accepts a business for the cost (also the library's names) and refuses an unknown one", () => {
    expect(imageBody({ prompt: "x", businessId: "black-box-files" }).businessId).toBe("black-box-files");
    expect(imageBody({ prompt: "x", businessId: "the-sticks" }).businessId).toBe("cartoon-content");
    expect(imageBody({ prompt: "x" }).businessId).toBeNull();
    expect(() => imageBody({ prompt: "x", businessId: "nope" })).toThrow(/businessId/);
    expect(videoBody({ prompt: "x", businessId: "whatif" }).businessId).toBe("whatif");
    expect(() => videoBody({ prompt: "x", businessId: "nope" })).toThrow(/businessId/);
  });

  it("refuses an empty prompt and an unknown aspect ratio", () => {
    expect(() => imageBody({ prompt: " " })).toThrow(/prompt/);
    expect(() => imageBody({ prompt: "x", aspectRatio: "7:5" })).toThrow(/aspectRatio/);
  });

  it("starts a short lite video at 480p by default and prices it per second", () => {
    const r = videoBody({ prompt: "water", imageUrl: "https://x.test/a.jpg", duration: 5 });
    expect(r.body).toEqual({ model: "grok-imagine-video-1.5-lite", duration: 5, resolution: "480p", prompt: "water", image: { url: "https://x.test/a.jpg" } });
    expect(r.estimateCents).toBe(5 * 2 + 1);
    expect(videoBody({ prompt: "w", duration: 4, resolution: "720p" }).estimateCents).toBe(12);
    expect(() => videoBody({ prompt: "w", duration: 12 })).toThrow(/duration/);
    expect(() => videoBody({ prompt: "w", resolution: "1080p" })).toThrow(/resolution/);
  });

  it("turns xAI's ticks (10^-10 USD) into US cents", () => {
    expect(ticksToCents(200_000_000)).toBe(2);
  });
});

describe.skipIf(!url)("generation against the database", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { generateImages, startVideo, videoStatus, spentTodayCents, CAP_KEY } = await import("../src/lib/imagine.js");
  const now = new Date();
  const calls: { url: string; init?: RequestInit }[] = [];
  const saved: string[] = [];
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  let videoState: Record<string, unknown> = { status: "pending", progress: 40 };
  const fakeFetch = (async (u: string | URL | Request, init?: RequestInit) => {
    const s = String(u);
    calls.push({ url: s, init });
    if (s.endsWith("/images/generations")) return reply({ data: [{ b64_json: Buffer.from("JPEG").toString("base64"), mime_type: "image/jpeg" }], usage: { cost_in_usd_ticks: 200_000_000 } });
    if (s.endsWith("/videos/generations")) return reply({ request_id: "req-1" });
    if (s.endsWith("/videos/req-1")) return reply(videoState);
    if (s.startsWith("https://vidgen.x.ai/")) return new Response(new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70]));
    return reply({ error: "?" }, 404);
  }) as typeof fetch;
  const deps = {
    fetch: fakeFetch, apiKey: "test-key", now: () => now,
    saveImage: async (b: Buffer, ext: string) => { saved.push(`img:${b.toString()}`); return { name: `a.${ext}`, url: `https://brain.test/files/videos/a.${ext}` }; },
    saveVideo: async () => { saved.push("video"); return { name: "v.mp4", url: "https://brain.test/files/videos/v.mp4" }; },
  };

  beforeEach(async () => {
    calls.length = 0; saved.length = 0; videoState = { status: "pending", progress: 40 };
    await db.agent.upsert({ where: { id: "marketing" }, create: { id: "marketing", name: "Marketing", phase: 1 }, update: {} });
    await db.cost.deleteMany({ where: { category: "grok_imagine" } });
    await db.setting.deleteMany({ where: { key: { in: [CAP_KEY, "imagine.jobs"] } } });
  });

  it("makes a picture with the key on the server, keeps it and records xAI's cost", async () => {
    const r = await generateImages({ prompt: "an Airbus A320 over a river", aspectRatio: "9:16" }, deps);
    expect(r.urls).toEqual(["https://brain.test/files/videos/a.jpg"]);
    expect(saved).toEqual(["img:JPEG"]);
    expect((calls[0].init?.headers as Record<string, string>).authorization).toBe("Bearer test-key");
    expect(JSON.parse(String(calls[0].init?.body)).model).toBe("grok-imagine-image");
    const costs = await db.cost.findMany({ where: { category: "grok_imagine" } });
    expect(costs.map((c) => [c.amountCents, c.currency])).toEqual([[2, "USD"]]);
  });

  it("records the business a picture or video shot was made for, also on the price correction", async () => {
    await generateImages({ prompt: "a Boeing 747", businessId: "black-box-files" }, deps);
    await generateImages({ prompt: "no business" }, deps);
    await startVideo({ prompt: "geese", duration: 5, businessId: "black-box-files" }, deps);
    videoState = { status: "done", video: { url: "https://vidgen.x.ai/b/v.mp4" }, usage: { cost_in_usd_ticks: 1_100_000_000 } };
    await videoStatus("req-1", deps);
    const costs = await db.cost.findMany({ where: { category: "grok_imagine" } });
    const rows = costs.map((c) => `${c.amountCents} ${c.businessId}`).sort();
    expect(rows).toEqual(["1 black-box-files", "10 black-box-files", "2 black-box-files", "2 null"]);
  });

  it("refuses above the daily cap without calling xAI", async () => {
    await setSetting(CAP_KEY, 3);
    await generateImages({ prompt: "one" }, deps);
    await expect(generateImages({ prompt: "two" }, deps)).rejects.toThrow(/daglimiet/);
    expect(calls.length).toBe(1);
    expect(await spentTodayCents(now)).toBe(2);
  });

  it("starts a video, counts it at once, and keeps it once when done with a correction to xAI's price", async () => {
    const s = await startVideo({ prompt: "geese", duration: 5 }, deps);
    expect(s).toEqual({ requestId: "req-1", estimateCents: 10 });
    expect(await spentTodayCents(now)).toBe(10);
    expect(await videoStatus("req-1", deps)).toEqual({ status: "pending", progress: 40 });
    videoState = { status: "done", video: { url: "https://vidgen.x.ai/b/v.mp4" }, usage: { cost_in_usd_ticks: 1_100_000_000 } };
    expect(await videoStatus("req-1", deps)).toEqual({ status: "done", url: "https://brain.test/files/videos/v.mp4", costCents: 11 });
    expect(await spentTodayCents(now)).toBeCloseTo(11);
    const n = calls.length;
    expect((await videoStatus("req-1", deps)).url).toBe("https://brain.test/files/videos/v.mp4");
    expect(calls.length).toBe(n); // no second download
    expect(saved).toEqual(["video"]);
  });

  it("does not start a video that would go over the cap", async () => {
    await setSetting(CAP_KEY, 12);
    await startVideo({ prompt: "a", duration: 5 }, deps);
    await expect(startVideo({ prompt: "b", duration: 5 }, deps)).rejects.toThrow(/daglimiet/);
  });
});
