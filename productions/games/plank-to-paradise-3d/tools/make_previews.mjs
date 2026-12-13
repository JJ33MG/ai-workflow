// CrazyGames preview videos: store/preview_landscape_1920x1080.mp4 and store/preview_portrait_1080x1620.mp4.
// 19 s, 30 fps, H.264, no sound: the matching cover as the opening frame, then four real-play moments recorded at the
// target size by tools/record.mjs (one per chapter): the shark bites the raft, the storm, a hut going up on the island,
// the village. Serve build/ first: python3 -m http.server 8766 --directory build. Usage: node tools/make_previews.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const store = path.join(here, "../store");
const FPS = 30;
const CUTS = [["ch1", 9.8, 14.3], ["ch2", 16.4, 20.9], ["ch3", 10.2, 14.7], ["ch4", 16.7, 21.2]]; // [chapter, from, to] in record.mjs time
const SIZES = [["landscape", 1920, 1080, "cover_landscape_1920x1080.png"], ["portrait", 1080, 1620, "cover_portrait_800x1200.png"]];
const COVER = 1.0, FADE = 0.4; // seconds of still cover, crossfade into play
const tmp = mkdtempSync(path.join(os.tmpdir(), "p3d-prev-"));

for (const [shape, w, h, cover] of SIZES) {
  const parts = [];
  for (const [ch, from, to] of CUTS) {
    const out = path.join(tmp, `${shape}_${ch}.mp4`);
    execFileSync("node", [path.join(here, "record.mjs"), ...(ch === "ch1" ? [] : [ch]), out], {
      env: { ...process.env, W: String(w), H: String(h), FPS: String(FPS), FROM: String(from), TO: String(to) }, stdio: ["ignore", "ignore", "inherit"],
    });
    parts.push(out);
    console.log(shape, ch, "recorded");
  }
  // the cover (scaled to fill the frame), then the four cuts joined with short crossfades
  const inputs = ["-loop", "1", "-t", String(COVER + FADE), "-framerate", String(FPS), "-i", path.join(store, cover), ...parts.flatMap((f) => ["-i", f])];
  const durs = [COVER + FADE, ...CUTS.map(([, a, b]) => b - a)];
  let f = `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,fps=${FPS},format=yuv420p[v0];`;
  parts.forEach((_, i) => { f += `[${i + 1}:v]setsar=1,fps=${FPS},format=yuv420p[v${i + 1}];`; });
  let last = "v0", t = durs[0];
  for (let i = 1; i < durs.length; i++) {
    const fade = i === 1 ? FADE : 0.25, off = t - fade;
    f += `[${last}][v${i}]xfade=transition=fade:duration=${fade}:offset=${off.toFixed(3)}[x${i}];`;
    last = `x${i}`; t = off + durs[i];
  }
  const outFile = path.join(store, `preview_${shape}_${w}x${h}.mp4`);
  execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", f.replace(/;$/, ""), "-map", `[${last}]`, "-an",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "slow", "-movflags", "+faststart", "-r", String(FPS), outFile]);
  console.log("preview", outFile, `${t.toFixed(1)} s`, `${(statSync(outFile).size / 1024 / 1024).toFixed(1)} MB`);
}
rmSync(tmp, { recursive: true, force: true });
