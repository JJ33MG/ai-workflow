// Frames and sound of a video Jarne sent to the lab (22 Dec): ffmpeg (in the Docker image) takes ~12 evenly spread PNG
// frames at 640 px wide for the model to look at, and tells whether there is an audio track to transcribe.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { FRAME_COUNT, frameTimes } from "./ideaInbox.js";

const run = promisify(execFile);

/** Length in seconds and whether the file has sound; throws when ffprobe cannot read it (not a video). */
export async function probeVideo(file: string): Promise<{ duration: number; audio: boolean; video: boolean }> {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", file], { timeout: 30_000 });
  const j = JSON.parse(stdout) as { format?: { duration?: string }; streams?: { codec_type?: string }[] };
  const types = (j.streams ?? []).map((s) => s.codec_type);
  return { duration: Number(j.format?.duration) || 0, audio: types.includes("audio"), video: types.includes("video") };
}

/** About `n` PNG frames spread over the video (fewer for a very short one). */
export async function extractFrames(file: string, n = FRAME_COUNT): Promise<{ frames: Buffer[]; duration: number; audio: boolean }> {
  const p = await probeVideo(file);
  if (!p.video) throw new Error("geen beeld in dit bestand");
  const frames: Buffer[] = [];
  for (const t of frameTimes(p.duration, n)) {
    const { stdout } = await run("ffmpeg", ["-v", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-vf", "scale=640:-2", "-f", "image2pipe", "-vcodec", "png", "-"],
      { encoding: "buffer", maxBuffer: 16 * 1024 * 1024, timeout: 60_000 });
    const buf = stdout as unknown as Buffer;
    if (buf.length) frames.push(buf);
  }
  if (!frames.length) throw new Error("geen beelden uit de video te halen");
  return { frames, duration: p.duration, audio: p.audio };
}
