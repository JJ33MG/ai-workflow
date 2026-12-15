// Crash Explainer site v2 (Jarne approved the 3D page on 15 Dec): the files behind /crash-explainer. The page itself is
// the template src/crashExplainer/offer.html (filled by renderOfferPage); its scripts, styles, fonts, posters, loops and
// the vendored three/GSAP/Lenis live in productions/crash-explainer/site-v2 and are served from here under
// /crash-explainer/assets/<version>/..., where <version> is a hash of the files, so they can be cached for a year.
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants as zlib, gzipSync } from "node:zlib";
import express, { type NextFunction, type Request, type Response } from "express";

export const SITE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "productions", "crash-explainer", "site-v2");
export const ASSETS_PATH = "/crash-explainer/assets";
/** Only these folders are public; tools/ and the prototype's index.html are not. */
const PUBLIC_DIRS = ["css", "fonts", "js", "media", "vendor"];
const TYPES: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2",
  ".webp": "image/webp", ".mp4": "video/mp4", ".txt": "text/plain; charset=utf-8",
};
const YEAR = "public, max-age=31536000, immutable";

let version: Promise<string> | null = null;
/** A short hash of every public file: changes whenever one of them does (one deploy = one version). */
export function assetVersion(): Promise<string> {
  version ??= (async () => {
    const h = createHash("sha256");
    for (const dir of PUBLIC_DIRS) {
      const names = (await readdir(path.join(SITE_DIR, dir)).catch(() => [] as string[])).sort();
      for (const n of names) { h.update(`${dir}/${n}\0`); h.update(await readFile(path.join(SITE_DIR, dir, n))); }
    }
    return h.digest("hex").slice(0, 12);
  })();
  return version;
}
export const assetsBase = async () => `${ASSETS_PATH}/${await assetVersion()}`;

/** script-src hashes for the page's inline scripts (the experience picker and the import map). */
export function inlineScriptHashes(html: string): string[] {
  const out: string[] = [];
  // Data blocks (structured data for search engines) are never executed, so they need no hash.
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)) {
    out.push(`'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
  }
  return out;
}

/** The page's Content-Security-Policy: own files only, plus exactly its inline scripts; demo videos from https.
 *  `formTargets`: origins the order form may be redirected to (the Stripe payment links; browsers apply form-action to
 *  the redirect after a form post too). */
export function siteCsp(html: string, formTargets: string[] = []): string {
  return [
    "default-src 'self'", `script-src 'self' ${inlineScriptHashes(html).join(" ")}`, "media-src 'self' https:",
    "img-src 'self' data:", "style-src 'self' 'unsafe-inline'", "font-src 'self'", "connect-src 'self'",
    `form-action ${["'self'", ...formTargets].join(" ")}`, "frame-ancestors 'none'", "base-uri 'none'", "object-src 'none'",
  ].join("; ");
}

/** Text files (scripts, styles) are compressed once and kept in memory: the server has no compression middleware and
 *  three.js is 545 KB raw, about 140 KB gzipped. */
const COMPRESS = new Set([".js", ".css", ".txt"]);
interface Packed { raw: Buffer; br: Buffer; gz: Buffer; etag: string }
const packed = new Map<string, Promise<Packed>>();
function pack(rel: string): Promise<Packed> {
  let p = packed.get(rel);
  if (!p) {
    p = readFile(path.join(SITE_DIR, rel)).then((raw) => ({
      raw,
      br: brotliCompressSync(raw, { params: { [zlib.BROTLI_PARAM_QUALITY]: 11, [zlib.BROTLI_PARAM_SIZE_HINT]: raw.length } }),
      gz: gzipSync(raw, { level: 9 }),
      etag: `"${createHash("sha1").update(raw).digest("base64url").slice(0, 20)}"`,
    }));
    p.catch(() => packed.delete(rel));
    packed.set(rel, p);
  }
  return p;
}

/**
 * GET /crash-explainer/assets/:version/<dir>/<file>. The current version is cached for a year (immutable); an older
 * version (a page cached before a deploy) still gets today's files, cached for five minutes. Range requests (the
 * loops in Safari) come from express.static.
 */
export function siteAssets() {
  const files = express.static(SITE_DIR, {
    index: false, dotfiles: "deny", fallthrough: false, redirect: false, cacheControl: false, etag: true, lastModified: true,
    setHeaders: (res, file) => {
      const type = TYPES[path.extname(file).toLowerCase()];
      if (type) res.setHeader("content-type", type);
    },
  });
  return async (req: Request, res: Response, next: NextFunction) => {
    const m = /^\/([0-9a-f]{6,64})(\/([a-z]+)\/[A-Za-z0-9_-][A-Za-z0-9._-]*)$/.exec(req.path);
    if (!m || !PUBLIC_DIRS.includes(m[3]) || !TYPES[path.extname(m[2]).toLowerCase()]) { res.status(404).type("text").send("Not found"); return; }
    res.setHeader("cache-control", m[1] === (await assetVersion()) ? YEAR : "public, max-age=300");
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("cross-origin-resource-policy", "same-origin");
    const ext = path.extname(m[2]).toLowerCase();
    if (COMPRESS.has(ext)) {
      const f = await pack(m[2].slice(1)).catch(() => null);
      if (!f) { res.status(404).type("text").send("Not found"); return; }
      const accept = String(req.headers["accept-encoding"] ?? "");
      const enc = /\bbr\b/.test(accept) ? "br" : /\bgzip\b/.test(accept) ? "gzip" : null;
      const etag = enc ? `${f.etag.slice(0, -1)}-${enc}"` : f.etag;
      res.setHeader("content-type", TYPES[ext]);
      res.setHeader("vary", "Accept-Encoding");
      res.setHeader("etag", etag);
      if (req.headers["if-none-match"] === etag) { res.status(304).end(); return; }
      if (enc) res.setHeader("content-encoding", enc);
      const body = enc === "br" ? f.br : enc === "gzip" ? f.gz : f.raw;
      res.setHeader("content-length", String(body.length));
      if (req.method === "HEAD") { res.end(); return; }
      res.end(body);
      return;
    }
    req.url = m[2];
    files(req, res, next);
  };
}
