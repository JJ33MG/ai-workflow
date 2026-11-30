// Jarne, 30 Nov: "everything I must approve must be visible on Telegram". An approval without its own photo or video
// is drawn as a picture card (title, amount and every line of the details) and sent before the buttons.
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { config } from "../config.js";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Breaks text into lines of at most `max` characters, on spaces where possible. */
export function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    if (!para.trim()) { out.push(""); continue; }
    let line = "";
    for (const word of para.split(/\s+/)) {
      if ((line + " " + word).trim().length > max) {
        if (line) out.push(line);
        line = word.length > max ? word.slice(0, max) : word;
      } else line = (line + " " + word).trim();
    }
    if (line) out.push(line);
  }
  return out;
}

const W = 1080;
const MAX_LINES = 30;

export function cardSvg(c: { title: string; details: string; amount?: string }): string {
  const title = wrap(c.title, 30).slice(0, 3);
  const lines = wrap(c.details, 52);
  const shown = lines.length > MAX_LINES ? [...lines.slice(0, MAX_LINES - 1), "… (de rest staat in het bericht hieronder)"] : lines;
  const top = 150 + title.length * 66 + (c.amount ? 70 : 0);
  // As tall as the content: a short question is a small card, a long one fills a phone screen.
  const H = Math.max(640, top + 62 + shown.length * 36 + 90);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#f6f3ea"/>
  <rect x="0" y="0" width="${W}" height="14" fill="#e0a83e"/>
  <text x="64" y="92" font-family="DejaVu Sans, sans-serif" font-size="30" font-weight="700" fill="#a8771c">JOUW AKKOORD NODIG</text>
  ${title.map((t, i) => `<text x="64" y="${160 + i * 66}" font-family="DejaVu Sans, sans-serif" font-size="54" font-weight="700" fill="#191526">${esc(t)}</text>`).join("\n  ")}
  ${c.amount ? `<text x="64" y="${160 + title.length * 66 + 36}" font-family="DejaVu Sans, sans-serif" font-size="44" font-weight="700" fill="#0b5753">${esc(c.amount)}</text>` : ""}
  <rect x="48" y="${top}" width="${W - 96}" height="${H - top - 60}" rx="28" fill="#ffffff" stroke="#e0dbcc" stroke-width="3"/>
  ${shown.map((l, i) => `<text x="84" y="${top + 62 + i * 36}" font-family="DejaVu Sans, sans-serif" font-size="27" fill="#2b2a22">${esc(l)}</text>`).join("\n  ")}
</svg>`;
}

export async function renderCard(c: { title: string; details: string; amount?: string }): Promise<Buffer> {
  return sharp(Buffer.from(cardSvg(c))).png().toBuffer();
}

export const cardsDir = () => path.resolve(config.storageDir, "cards");

/** Stores a card and returns its public address (Telegram fetches photos by URL). */
export async function saveCard(c: { title: string; details: string; amount?: string }): Promise<string> {
  const png = await renderCard(c);
  await mkdir(cardsDir(), { recursive: true });
  const name = `${randomBytes(8).toString("hex")}.png`;
  await writeFile(path.join(cardsDir(), name), png);
  return `${config.publicUrl.replace(/\/$/, "")}/files/cards/${name}`;
}
