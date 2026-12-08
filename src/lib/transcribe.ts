// Speech to text on the server (Jarne, 8 Dec: clips from podcasts). Whisper (base, English) through transformers.js:
// free, no API key; the model (~80 MB) is downloaded once into the storage folder. Long files go in 10-minute blocks.
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { Segment } from "./clipping.js";

const run = promisify(execFile);
const BLOCK = 600;  // seconds of audio per pass: 10 minutes of 16 kHz float audio is about 38 MB
type Asr = (audio: Float32Array, opts: Record<string, unknown>) => Promise<{ text: string; chunks?: { timestamp: [number, number | null]; text: string }[] }>;
let asr: Promise<Asr> | null = null;

async function model(cacheDir: string): Promise<Asr> {
  if (!asr) {
    asr = (async () => {
      const t = await import("@huggingface/transformers");
      t.env.cacheDir = cacheDir;
      return (await t.pipeline("automatic-speech-recognition", "onnx-community/whisper-base.en", { dtype: "q8" })) as unknown as Asr;
    })();
    asr.catch(() => { asr = null; });  // a failed download is tried again next time
  }
  return asr;
}

async function duration(file: string): Promise<number> {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return Number(stdout.trim()) || 0;
}

/** 16 kHz mono float samples of one block of the file. */
async function pcm(file: string, from: number, len: number): Promise<Float32Array> {
  const { stdout } = await run("ffmpeg", ["-v", "error", "-ss", String(from), "-t", String(len), "-i", file, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
    { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
  const buf = stdout as unknown as Buffer;
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
}

/** What is said in the file, as timed segments (seconds from the start of the file). At most `maxSec` of it. */
export async function transcribe(file: string, storageDir: string, maxSec = 3600): Promise<Segment[]> {
  const pipe = await model(path.join(storageDir, "models"));
  const total = Math.min(await duration(file), maxSec);
  const out: Segment[] = [];
  for (let from = 0; from < total; from += BLOCK) {
    const r = await pipe(await pcm(file, from, Math.min(BLOCK, total - from)), { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true });
    for (const c of r.chunks ?? []) {
      const text = c.text.trim();
      if (!text) continue;
      const start = from + c.timestamp[0];
      out.push({ start, end: from + (c.timestamp[1] ?? c.timestamp[0] + 3), text });
    }
  }
  return out;
}
