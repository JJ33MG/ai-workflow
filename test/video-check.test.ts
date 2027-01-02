// The second agent (Jarne, 12 Dec): a video may go online without his Approve only after this check passed. Real files,
// made here with ffmpeg: a good vertical one, a silent one, a too-quiet one, one with a 385 Hz beep, a wrong shape.
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
vi.mock("../src/db.js", () => ({
  db: {},
  getSetting: async (k: string) => structuredClone(settings.get(k)) ?? null,
  setSetting: async (k: string, v: unknown) => { settings.set(k, structuredClone(v)); },
  updateSetting: async (k: string, fn: (c: unknown) => unknown) => { const v = await fn(structuredClone(settings.get(k) ?? null)); settings.set(k, structuredClone(v)); return v; },
}));
const askJson = vi.fn(async (_o: unknown): Promise<unknown> => { throw new Error("no real Claude in tests"); });
vi.mock("../src/lib/claude.js", () => ({ askJson, askResearch: vi.fn() }));
// The rules of the channel need the database, which is empty here.
vi.mock("../src/lib/breinData.js", () => ({ breinText: async () => ({ stable: "", moment: "", text: "" }) }));
const run = promisify(execFile);
const dir = await mkdtemp(path.join(tmpdir(), "vcheck-"));
process.env.STORAGE_DIR = dir;
const vc = await import("../src/lib/videoCheck.js");
const { keepVideo, setUploadKit } = await import("../src/lib/videoPosts.js");

const ff = (args: string[]) => run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { maxBuffer: 1 << 24 });
const pink = "anoisesrc=color=pink:sample_rate=48000:amplitude=0.5:seed=5:d=8";
const vids = path.join(dir, "videos");
const f = (n: string) => path.join(vids, n);

beforeAll(async () => {
  await run("mkdir", ["-p", vids]);
  const vert = ["-f", "lavfi", "-i", "color=c=navy:s=1080x1920:r=10:d=8"];
  const enc = ["-c:v", "libx264", "-preset", "ultrafast", "-c:a", "aac", "-shortest"];
  await ff([...vert, "-f", "lavfi", "-i", pink, "-af", "loudnorm=I=-14:TP=-4", ...enc, f("good.mp4")]);
  await ff([...vert, "-c:v", "libx264", "-preset", "ultrafast", f("silent.mp4")]);
  await ff([...vert, "-f", "lavfi", "-i", pink, "-af", "loudnorm=I=-30:TP=-2", ...enc, f("quiet.mp4")]);
  await ff([...vert, "-f", "lavfi", "-i", pink, "-f", "lavfi", "-i", "aevalsrc='0.3*sin(2*PI*385*t)*lt(mod(t,3),1)':s=48000:d=8",
    "-filter_complex", "[1:a]volume=0.3[n];[n][2:a]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-4[a]", "-map", "0:v", "-map", "[a]", ...enc, f("beep.mp4")]);
  await ff(["-f", "lavfi", "-i", "color=c=navy:s=1280x720:r=10:d=8", "-f", "lavfi", "-i", pink, "-af", "loudnorm=I=-14:TP=-4", ...enc, f("wide.mp4")]);
}, 120_000);

describe("technical checks on the file", () => {
  it("passes a vertical 1080x1920 video with sound at about -14 LUFS and no beep", async () => {
    const r = await vc.technicalCheck(f("good.mp4"), { short: true });
    expect(r.reasons).toEqual([]);
    expect(r.passed.join(" ")).toMatch(/1080x1920/);
    expect(r.passed.join(" ")).toMatch(/geen piep/);
  });

  it("refuses a silent video, a too-quiet one, and one with a beep", async () => {
    expect((await vc.technicalCheck(f("silent.mp4"))).reasons.join(" ")).toMatch(/geen geluid/);
    expect((await vc.technicalCheck(f("quiet.mp4"))).reasons.join(" ")).toMatch(/te stil/);
    const beep = await vc.technicalCheck(f("beep.mp4"));
    expect(beep.reasons.join(" ")).toMatch(/piep.*(38\d|39\d) Hz/);
  });

  it("wants Shorts vertical 1080x1920 and long videos 16:9", async () => {
    expect((await vc.technicalCheck(f("wide.mp4"), { short: true })).reasons.join(" ")).toMatch(/staand 1080x1920/);
    expect((await vc.technicalCheck(f("good.mp4"), { short: false })).reasons.join(" ")).toMatch(/16:9/);
    expect(vc.shapeReasons({ width: 1920, height: 1080, duration: 540, hasAudio: true }, { short: false })).toEqual([]);
    expect(vc.shapeReasons({ width: 1080, height: 1920, duration: 240, hasAudio: true }, { short: true }).join(" ")).toMatch(/3 minuten/);
    expect(vc.shapeReasons({ width: 1080, height: 1920, duration: 2, hasAudio: true }, { short: true }).join(" ")).toMatch(/te kort/);
  });

  it("reports a missing file instead of crashing", async () => {
    expect((await vc.technicalCheck(f("nope.mp4"))).reasons.join(" ")).toMatch(/niet te lezen/);
  });

  it("flags a bare sine beep and not pink noise (the detector itself)", () => {
    const rate = 16000;
    const sine = new Float32Array(rate * 3).map((_, i) => (i > rate && i < 2 * rate ? 0.3 * Math.sin((2 * Math.PI * 385 * i) / rate) : 0));
    const t = vc.longestTone(sine, rate);
    expect(t.seconds).toBeGreaterThanOrEqual(1);
    expect(Math.abs(t.hz - 385)).toBeLessThan(8);
    let seed = 1;
    const noise = new Float32Array(rate * 3).map(() => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.4);
    expect(vc.longestTone(noise, rate).seconds).toBeLessThan(vc.LIMITS.beepSeconds);
  });

  // The 18 remade What If files (12 Dec sound fix) must pass; they live in the session's scratch space, not in git.
  const whatIf = existsSync("/tmp/claude-0") ? "/tmp/claude-0" : null;
  it.skipIf(!whatIf)("passes the 18 remade What If files", async () => {
    const files: string[] = [];
    for (const d of await readdir(whatIf!)) if (/^whatif\d*$/.test(d)) for (const n of await readdir(path.join(whatIf!, d))) if (/^whatif_.*\.mp4$/.test(n)) files.push(path.join(whatIf!, d, n));
    if (files.length < 18) return;
    for (const file of files) expect({ file, ...(await vc.technicalCheck(file, { short: true })) }).toMatchObject({ file, reasons: [] });
  }, 240_000);
});

describe("text checks", () => {
  const base = { business: "black-box-files", title: "Black Box Files 6: Qantas 32 (Short 1)", note: "Qantas 32, 2010, A380, engine 2 burst over Batam, 469 on board", target: "youtube" as const };
  it("needs exactly 3 hashtags, no placeholders, and a Black Box Short never gives the ending away", () => {
    const ok = { ...base, ytTitle: "A turbine disc burst. 469 people on board.", ytDescription: "Over Batam, an engine explodes.\n\n#aviation #aviationsafety #qantas", ytTags: "qantas" };
    expect(vc.textRules(ok)).toEqual([]);
    expect(vc.textRules({ ...ok, ytDescription: "Over Batam.\n\n#aviation #qantas" }).join(" ")).toMatch(/2 hashtags.*precies 3/);
    expect(vc.textRules({ ...ok, ytDescription: "TODO hook\n#a #b #c" }).join(" ")).toMatch(/placeholder/);
    expect(vc.textRules({ ...ok, ytDescription: "Everyone survived. #a #b #c" }).join(" ")).toMatch(/verraadt het einde/);
    expect(vc.textRules({ ...ok, title: "Black Box Files 6: Qantas 32", ytDescription: "All 469 survived.\n#a #b #c" })).toEqual([]);
    expect(vc.textRules({ ...ok, target: "social", caption: "" }).join(" ")).toMatch(/geen caption/);
  });

  it("asks the model only with sources; without a note or captions it goes to Jarne", async () => {
    const ask = vi.fn(async () => ["het getal 500 staat niet in de notitie"]);
    const kit = { ytTitle: "A turbine disc burst. 500 people on board.", ytDescription: "Over Batam.\n#aviation #aviationsafety #qantas", ytTags: "" };
    const r = await vc.textCheck({ ...base, ...kit }, ask);
    expect(r.reasons).toEqual(["tekst: het getal 500 staat niet in de notitie"]);
    const none = await vc.textCheck({ ...base, ...kit, note: "" }, ask);
    expect(none.reasons.join(" ")).toMatch(/niet te controleren/);
    expect(ask).toHaveBeenCalledTimes(1);
    const fine = await vc.textCheck({ ...base, ...kit }, async () => []);
    expect(fine.reasons).toEqual([]);
  });

  it("gives the checker RoamGem's standing product facts, so 'Plan yours free' and the price date are not called unsourced", () => {
    const facts = vc.standingFacts("roadgem");
    expect(facts).toMatch(/free plan/i);
    expect(facts).toMatch(/22 Nov 2026/);
    expect(facts).toMatch(/every day/i);
    expect(vc.standingFacts("black-box-files")).toBe("");
  });

  it("reads the spoken words from an .srt", () => {
    expect(vc.srtText("1\n00:00:00,000 --> 00:00:02,000\nBoth engines stopped.\n\n2\n00:00:02,000 --> 00:00:04,000\nOver New York.\n")).toBe("Both engines stopped. Over New York.");
  });
});

describe("checkVideo: one library video, cached", () => {
  const url = (n: string) => `https://brain.example/files/videos/${n}`;
  beforeEach(() => settings.clear());

  it("checks once, and again only when the kit changes", async () => {
    await keepVideo({ business: "whatif", title: "What If 1 (Short)", videoUrl: url("good.mp4"), note: "Throwing a ball on the Moon goes six times higher" });
    await setUploadKit(url("good.mp4"), { ytTitle: "What if you threw a ball on the Moon?", ytDescription: "Six times higher.\n#whatif #space #physics", ytTags: "moon" });
    const ask = vi.fn(async () => [] as string[]);
    const a = await vc.checkVideo(url("good.mp4"), {}, { ask });
    expect(a).toMatchObject({ ok: true, reasons: [] });
    const b = await vc.checkVideo(url("good.mp4"), {}, { ask });
    expect(b.at).toBe(a.at);
    expect(ask).toHaveBeenCalledTimes(1);
    await setUploadKit(url("good.mp4"), { ytDescription: "Six times higher.\n#whatif #space" });
    const c = await vc.checkVideo(url("good.mp4"), {}, { ask });
    expect(c.ok).toBe(false);
    expect(c.reasons.join(" ")).toMatch(/hashtags/);
    expect((await vc.cachedCheck(url("good.mp4")))?.sig).toBe(c.sig);
  });

  it("waits when the model gives no answer, and repeats a check whose model call failed (2 Jan: credit gone, five videos went to Jarne)", async () => {
    await keepVideo({ business: "whatif", title: "What If 1 (Short)", videoUrl: url("good.mp4"), note: "Throwing a ball on the Moon goes six times higher" });
    await setUploadKit(url("good.mp4"), { ytTitle: "What if you threw a ball on the Moon?", ytDescription: "Six times higher.\n#whatif #space #physics", ytTags: "moon" });
    const broke = async () => { throw new Error('400 {"type":"error","error":{"message":"Your credit balance is too low to access the Anthropic API."}}'); };
    await expect(vc.checkVideo(url("good.mp4"), {}, { ask: broke })).rejects.toBeInstanceOf(vc.CheckUnavailable);
    expect(await vc.cachedCheck(url("good.mp4"))).toBeNull();
    expect((await vc.checkVideo(url("good.mp4"), {}, { ask: async () => { throw new Error("no such field"); } })).reasons.join()).toMatch(/tekstcontrole mislukt/);
    expect((await vc.checkVideo(url("good.mp4"), {}, { ask: async () => [] })).ok).toBe(true);
  });

  it("does not spend a model call on a file that fails, and keeps the reasons", async () => {
    await keepVideo({ business: "whatif", title: "What If 2 (Short)", videoUrl: url("beep.mp4"), note: "x" });
    await setUploadKit(url("beep.mp4"), { ytTitle: "t", ytDescription: "d #a #b #c" });
    const ask = vi.fn(async () => [] as string[]);
    const r = await vc.checkVideo(url("beep.mp4"), {}, { ask });
    expect(r.ok).toBe(false);
    expect(r.reasons.join(" ")).toMatch(/piep/);
    expect(ask).not.toHaveBeenCalled();
  });

  it("checks a social caption separately from the YouTube kit", async () => {
    await keepVideo({ business: "routify", title: "RoamGem 20", videoUrl: url("good.mp4"), note: "Lake Bled in winter" });
    const r = await vc.checkVideo(url("good.mp4"), { target: "social", caption: "Lake Bled, frozen. Would you go? #roadtrip" }, { ask: async () => [] });
    expect(r).toMatchObject({ ok: true, target: "social" });
    expect(await vc.cachedCheck(url("good.mp4"), "social")).toMatchObject({ ok: true });
  });

  // 22 Dec (audit): a clipzss caption names the campaign's discount and game names; the brief is a source, so true campaign
  // facts are not flagged, and a new brief gives a new check.
  it("checks a clip caption with the campaign brief as a source", async () => {
    await keepVideo({ business: "clipping", title: "Plotsy: big win", videoUrl: url("good.mp4"), note: "Plotsy, f1 10-20 s" });
    const ask = vi.fn(async () => [] as string[]);
    const a = await vc.checkVideo(url("good.mp4"), { target: "clip", caption: "20% off with code PLOT", sources: "Plotsy: 20% off with code PLOT" }, { ask });
    expect(a.ok).toBe(true);
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ sources: "Plotsy: 20% off with code PLOT" }));
    const b = await vc.checkVideo(url("good.mp4"), { target: "clip", caption: "20% off with code PLOT", sources: "Plotsy: 25% off" }, { ask });
    expect(b.sig).not.toBe(a.sig);
    expect(ask).toHaveBeenCalledTimes(2);
  });

  // 22 Dec (Verbeterlijst check:repeat, 8x in 7 days): Dune: Awakening's brief requires "Now up to 50% off. Blood and Ice
  // expansion free." in every caption (contentrewards.com, "Caption must say ..."), yet the model called it a forbidden,
  // unsourced offer. The campaign's required text is taken out of what the model judges; the rest is still checked.
  it("never lets the model judge the campaign's required caption text", async () => {
    await keepVideo({ business: "clipping", title: "Dune: worm", videoUrl: url("good.mp4"), note: "Dune Awakening, f1 10-20 s" });
    const req = "@duneawakening Now up to 50% off. Blood and Ice expansion free.";
    const ask = vi.fn(async (t: { caption?: string }) => (/50% off|expansion free/i.test(t.caption ?? "") ? ["de aanbieding mag niet"] : []));
    const r = await vc.checkVideo(url("good.mp4"), { target: "clip", caption: `The worm came up under my base\n\n${req}\n#DuneAwakening`, sources: "Campaign Dune", required: [req] }, { ask });
    expect(r.ok).toBe(true);
    expect(ask.mock.calls[0][0].caption).toBe("The worm came up under my base\n\n#DuneAwakening");
    expect(r.passed.join(" ")).toMatch(/verplichte campagnetekst/);
    // a new required text is a new version (the failed check is not stuck on the old sig)
    const b = await vc.checkVideo(url("good.mp4"), { target: "clip", caption: `The worm came up under my base\n\n${req}\n#DuneAwakening`, sources: "Campaign Dune" }, { ask });
    expect(b.sig).not.toBe(r.sig);
    expect(b.ok).toBe(false);
  });

  // 27 Dec (Verbeterlijst check:repeat; 9 Dune reels held back in 2 days): the note of a clip only says "type Combat", so the
  // checker called true captions ("sparks", "a hangar", "this high") unsourced. It now sees the clip itself.
  it("shows the checker frames of the clip, and only for a clip", async () => {
    await keepVideo({ business: "clipping", title: "Dune: fight", videoUrl: url("good.mp4"), note: "Dune Awakening, f1 10-20 s, type Combat" });
    const ask = vi.fn(async (_t: { frames?: Buffer[] }) => [] as string[]);
    await vc.checkVideo(url("good.mp4"), { target: "clip", caption: "Sparks everywhere. Would you have run?" }, { ask });
    const frames = ask.mock.calls[0][0].frames!;
    expect(frames).toHaveLength(8);  // 4 missed a two-second laser fight (27 Dec)
    for (const b of frames) expect(b.subarray(1, 4).toString()).toBe("PNG");
    await vc.checkVideo(url("good.mp4"), { target: "social", caption: "Sparks everywhere." }, { ask });
    expect(ask.mock.calls[1][0].frames).toBeUndefined();
  });

  it("lowers sound whose peaks are too high, keeps the picture, and leaves good sound alone", async () => {
    // 96 kHz, as loudnorm left the reels: the first repair re-encoded at 96 kHz and made the peaks higher (-0.8 -> +2.7 dBTP)
    await ff(["-i", f("good.mp4"), "-c:v", "copy", "-af", "volume=6dB,alimiter=limit=0.99:level=false", "-ar", "96000", "-c:a", "aac", f("hot.mp4")]);
    const before = await vc.measureLoudness(f("hot.mp4"));
    expect(before.truePeak).toBeGreaterThan(-1);
    const picture = await vc.videoStreamHash(f("hot.mp4"));
    expect(await vc.tamePeaks(f("hot.mp4"))).toBe(true);
    expect((await vc.measureLoudness(f("hot.mp4"))).truePeak).toBeLessThanOrEqual(-1);
    expect(await vc.videoStreamHash(f("hot.mp4"))).toBe(picture);
    expect((await run("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=sample_rate", "-of", "csv=p=0", f("hot.mp4")])).stdout.trim()).toBe("48000");
    expect(await vc.tamePeaks(f("good.mp4"))).toBe(false);
  });

  // 27 Dec: "dit is consistent, dus geen probleem gevonden" stood in the list of problems and held a good reel back.
  it("counts only what the checker itself still calls a problem after its reasoning", async () => {
    askJson.mockResolvedValueOnce({ remarks: [
      { text: "De ontploffing is te zien, dus geen probleem", isProblem: false },
      { text: "Er is nergens een ornithopter te zien", isProblem: true },
    ] });
    expect(await vc.askTextCheck({ business: "clipping", title: "x", note: "n", target: "clip", caption: "c" })).toEqual(["Er is nergens een ornithopter te zien"]);
  });

  // 21 Dec: a RoamGem video's version B (Instagram/Facebook) is its own file; it is checked itself, against A's note.
  it("checks a video's own Instagram/Facebook file against the note of its library entry", async () => {
    await keepVideo({ business: "routify", title: "RoamGem 60", videoUrl: url("wide.mp4"), note: "Hallstatt; Gosausee 11 km away" });
    await setUploadKit(url("wide.mp4"), { social: { videoUrl: url("good.mp4"), caption: "Gosausee, 11 km from Hallstatt. #roadtrip", sound: "Mixkit 135" } });
    const ask = vi.fn(async () => [] as string[]);
    const r = await vc.checkVideo(url("good.mp4"), { target: "social", caption: "Gosausee, 11 km from Hallstatt. #roadtrip" }, { ask });
    expect(r).toMatchObject({ ok: true, target: "social" });
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ note: "Hallstatt; Gosausee 11 km away", business: "routify" }));
    const other = await vc.checkVideo(url("quiet.mp4"), { target: "social", caption: "x" }, { ask });
    expect(other.reasons).toContain("staat niet in de videobibliotheek");
  });
});
