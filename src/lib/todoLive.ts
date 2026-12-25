// Live proof for Jarne's to-do (Jarne, 22 Dec: an item is only "done" when the live state proves it). Free public checks,
// no keys: the Resend sending domain's DNS (MX + SPF on send.roamgem.com, via Google's DNS-over-HTTPS), the legal pages'
// operator details (the built RoamGem bundle still holding "[Company name]" and the other placeholders) and the IndexNow
// key file on roamgem.com, (25 Dec) whether those pages show an IČO yet, and (22 Dec) the Meta Pixel id built into the live bundle. Each check fails softly (null = could not check, the item then keeps its manual state). The
// result is kept in the setting below and refreshed in the background at most once an hour when the dashboard loads.
import { getSetting, setSetting } from "../db.js";

export const TODO_LIVE_KEY = "todo.live";
export const SEND_DOMAIN = "send.roamgem.com";
export const SITE = "https://roamgem.com";
export const INDEXNOW_KEY = "1b14c814ddd288512dff0b75892c0899";
export const LEGAL_PLACEHOLDERS = /\[(Company name|Registered address|Contact email|Country of registration)\]/;

export interface TodoLive {
  /** send.roamgem.com has an MX record and an SPF TXT record (what Resend asks for). */
  resendDns: boolean | null;
  /** The RoamGem legal pages hold no placeholder any more. */
  legalFilled: boolean | null;
  /** The RoamGem legal pages show an IČO (25 Dec: until then they give only "Prague, Czech Republic", no street, no number). */
  legalIco: boolean | null;
  /** https://roamgem.com/<key>.txt answers 200 with the key. */
  indexNow: boolean | null;
  /** The live bundle holds a Meta Pixel id (VITE_META_PIXEL_ID was set at build time). */
  metaPixel: boolean | null;
  checkedAt: string | null;
}
export type TodoLiveKey = Exclude<keyof TodoLive, "checkedAt">;

const TIMEOUT_MS = 10_000;
async function get(fetchFn: typeof fetch, url: string, headers: Record<string, string> = {}) {
  return fetchFn(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; brain-todo-check)", ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
}

interface DnsAnswer { Status?: number; Answer?: { type: number; data: string }[] }
async function dns(fetchFn: typeof fetch, name: string, type: "MX" | "TXT" | "CNAME"): Promise<DnsAnswer | null> {
  const res = await get(fetchFn, `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, { accept: "application/dns-json" });
  if (!res.ok) return null;
  return (await res.json()) as DnsAnswer;
}

/** A CNAME to Resend Forge (*.rmta.net), or MX (type 15) and a TXT (type 16) starting with v=spf1 on the sending subdomain. */
export async function checkResendDns(fetchFn: typeof fetch = fetch, name = SEND_DOMAIN): Promise<boolean | null> {
  try {
    // Resend Forge (Dec 2026): the sending subdomain is a CNAME to *.rmta.net instead of MX + SPF records.
    const cname = await dns(fetchFn, name, "CNAME").catch(() => null);
    if ((cname?.Answer ?? []).some((a) => a.type === 5 && /\.rmta\.net\.?$/i.test(a.data.trim()))) return true;
    const [mx, txt] = await Promise.all([dns(fetchFn, name, "MX"), dns(fetchFn, name, "TXT")]);
    if (!mx || !txt) return null;
    const hasMx = (mx.Answer ?? []).some((a) => a.type === 15 && a.data.trim().length > 0);
    const hasSpf = (txt.Answer ?? []).some((a) => a.type === 16 && /v=spf1/i.test(a.data));
    return hasMx && hasSpf;
  } catch {
    return null;
  }
}

/** Every script of the legal pages: the shell's bundles and the lazy legal chunks they name. Null when not found. */
async function legalTexts(fetchFn: typeof fetch, site: string): Promise<{ all: string[]; found: boolean } | null> {
  const shell = await get(fetchFn, `${site}/terms`);
  if (!shell.ok) return null;
  const scripts = [...(await shell.text()).matchAll(/<script[^>]+src="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
  if (!scripts.length) return null;
  const texts: string[] = [];
  for (const s of scripts) {
    const r = await get(fetchFn, `${site}${s}`);
    if (r.ok) texts.push(await r.text());
  }
  const chunks = [...new Set(texts.flatMap((t) => [...t.matchAll(/assets\/((?:LegalLayout|TermsPage|PrivacyPage)-[\w-]+\.js)/g)].map((m) => m[1])))];
  const legal: string[] = [];
  for (const c of chunks) {
    const r = await get(fetchFn, `${site}/assets/${c}`);
    if (r.ok) legal.push(await r.text());
  }
  // Without the legal text itself there is no proof either way.
  return { all: [...texts, ...legal], found: legal.length > 0 || texts.some((t) => /Terms of use|Privacy policy/i.test(t)) };
}

/**
 * The legal pages are a single-page app: /terms serves the shell, the text lives in the JS bundle and its lazy chunks.
 * Reads the shell, then the main bundle, then every legal chunk it names (LegalLayout, TermsPage, PrivacyPage). True when
 * the legal chunk was found and no chunk holds a placeholder; null when the bundle or the legal chunk cannot be found.
 */
export async function checkLegalFilled(fetchFn: typeof fetch = fetch, site = SITE): Promise<boolean | null> {
  try {
    const t = await legalTexts(fetchFn, site);
    if (!t) return null;
    if (t.all.some((x) => LEGAL_PLACEHOLDERS.test(x))) return false;
    return t.found ? true : null;
  } catch {
    return null;
  }
}

/** An IČO as the Czech register writes it: the letters (also as a \\u010C escape in a bundle), then 8 digits (spaces allowed). */
export const ICO_SHOWN = /I(?:Č|\\u010[Cc])O?[^0-9]{0,12}\d(?:\s?\d){7}(?!\d)/;

/**
 * "No placeholders" is not the whole job (25 Dec): the operator's street address and IČO follow after the živnost. True
 * once a legal chunk shows an IČO, false while the legal text is found without one, null when it cannot be read.
 */
export async function checkLegalIco(fetchFn: typeof fetch = fetch, site = SITE): Promise<boolean | null> {
  try {
    const t = await legalTexts(fetchFn, site);
    if (!t?.found) return null;
    return t.all.some((x) => ICO_SHOWN.test(x));
  } catch {
    return null;
  }
}

export async function checkIndexNow(fetchFn: typeof fetch = fetch, site = SITE, key = INDEXNOW_KEY): Promise<boolean | null> {
  try {
    const r = await get(fetchFn, `${site}/${key}.txt`);
    if (r.status === 404) return false;
    if (!r.ok) return null;
    return (await r.text()).trim() === key;
  } catch {
    return null;
  }
}

/**
 * The Meta Pixel id in the live bundle (22 Dec, RoamGem ads test). Vite writes VITE_META_PIXEL_ID into the main bundle as
 * a string literal next to the pixel loader (frontend/src/lib/pixel.ts); without it the loader reads `void 0`. True when
 * a 12-20 digit literal sits within 3,000 characters before "fbevents.js" (and equals `expected` when that is given);
 * false when the loader is there without an id; null when the bundle or the loader cannot be found.
 */
export async function checkMetaPixel(fetchFn: typeof fetch = fetch, site = SITE, expected: string | null = null): Promise<boolean | null> {
  try {
    const shell = await get(fetchFn, `${site}/`);
    if (!shell.ok) return null;
    const scripts = [...(await shell.text()).matchAll(/<script[^>]+src="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
    for (const s of scripts) {
      const r = await get(fetchFn, `${site}${s}`);
      if (!r.ok) continue;
      const t = await r.text();
      const at = t.indexOf("fbevents.js");
      if (at < 0) continue;
      const ids = [...t.slice(Math.max(0, at - 3000), at).matchAll(/"(\d{12,20})"/g)].map((m) => m[1]);
      return expected ? ids.includes(expected) : ids.length > 0;
    }
    return null;
  } catch {
    return null;
  }
}

export async function runTodoLiveChecks(fetchFn: typeof fetch = fetch, now = new Date()): Promise<TodoLive> {
  const [resendDns, legalFilled, legalIco, indexNow, metaPixel] = await Promise.all([checkResendDns(fetchFn), checkLegalFilled(fetchFn), checkLegalIco(fetchFn), checkIndexNow(fetchFn), checkMetaPixel(fetchFn)]);
  return { resendDns, legalFilled, legalIco, indexNow, metaPixel, checkedAt: now.toISOString() };
}

/** Keep the last known answer of a check that could not run this time (a network hiccup does not reopen an item). */
export function mergeLive(prev: TodoLive | null, next: TodoLive): TodoLive {
  const keep = (k: TodoLiveKey) => (next[k] === null ? prev?.[k] ?? null : next[k]);
  return { resendDns: keep("resendDns"), legalFilled: keep("legalFilled"), legalIco: keep("legalIco"), indexNow: keep("indexNow"), metaPixel: keep("metaPixel"), checkedAt: next.checkedAt };
}

export const LIVE_MAX_AGE_MS = 60 * 60_000;
let refreshing: Promise<TodoLive> | null = null;

export async function refreshTodoLive(fetchFn: typeof fetch = fetch, now = new Date()): Promise<TodoLive> {
  const prev = await getSetting<TodoLive>(TODO_LIVE_KEY);
  const next = mergeLive(prev, await runTodoLiveChecks(fetchFn, now));
  await setSetting(TODO_LIVE_KEY, next);
  return next;
}

/** The last stored answer; starts one background refresh when it is older than an hour (never waits on the network). */
export async function todoLive(now = Date.now(), fetchFn: typeof fetch = fetch): Promise<TodoLive | null> {
  const cur = await getSetting<TodoLive>(TODO_LIVE_KEY);
  const age = cur?.checkedAt ? now - Date.parse(cur.checkedAt) : Infinity;
  if (age > LIVE_MAX_AGE_MS && !refreshing) {
    refreshing = refreshTodoLive(fetchFn, new Date(now))
      .catch(() => cur ?? { resendDns: null, legalFilled: null, legalIco: null, indexNow: null, metaPixel: null, checkedAt: null })
      .finally(() => { refreshing = null; });
  }
  return cur;
}
