// Fetching a URL that came from outside (review, 16 Dec: firm websites from OpenStreetMap, the case-file link a firm
// sends) without reaching the Brain's own network: https only; redirects followed by hand, at most 3, each hop checked
// again; the host resolved first and refused when any address is private, loopback, link-local, CGNAT, multicast or a
// cloud metadata address; the body streamed with a byte cap instead of read whole.
import { lookup as dnsLookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24],
  ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [
  ["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["64:ff9b::", 96], ["2001:db8::", 32], ["100::", 64],
] as const) blocked.addSubnet(net, bits, "ipv6");

/** True for any address the Brain must never fetch from (also IPv4 written as IPv6, e.g. ::ffff:127.0.0.1). */
export function isPrivateAddress(ip: string): boolean {
  const v = isIP(ip);
  if (!v) return true;
  if (v === 6) {
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1];
    if (mapped) return isPrivateAddress(mapped);
    return blocked.check(ip, "ipv6");
  }
  return blocked.check(ip, "ipv4");
}

export interface SafeFetchOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  /** The most bytes read from the body. */
  maxBytes: number;
  /** Past maxBytes: keep the first maxBytes (true) or refuse the response (default). */
  truncate?: boolean;
  maxRedirects?: number;
  lookup?: (host: string) => Promise<string[]>;
  fetchImpl?: typeof fetch;
}
export interface SafeResponse { ok: boolean; status: number; url: string; headers: Headers; body: Buffer; truncated: boolean }

export class SafeFetchError extends Error {
  constructor(message: string, readonly code: "scheme" | "private" | "redirects" | "too_large") { super(message); }
}

const realLookup = async (host: string) => (await dnsLookup(host, { all: true, verbatim: true })).map((a) => a.address);

async function checkUrl(raw: string, lookup: (host: string) => Promise<string[]>): Promise<URL> {
  const u = new URL(raw);
  if (u.protocol !== "https:") throw new SafeFetchError(`Alleen https: ${u.protocol}//${u.hostname}`, "scheme");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const addrs = isIP(host) ? [host] : await lookup(host);
  if (!addrs.length || addrs.some(isPrivateAddress)) throw new SafeFetchError(`Intern of privé adres geweigerd: ${host}`, "private");
  return u;
}

async function readCapped(res: Response, max: number, truncate: boolean): Promise<{ body: Buffer; truncated: boolean }> {
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (!truncate && declared > max) {
    await res.body?.cancel().catch(() => undefined);
    throw new SafeFetchError(`Antwoord te groot (${declared} bytes, max ${max})`, "too_large");
  }
  if (!res.body) return { body: Buffer.alloc(0), truncated: false };
  const reader = res.body.getReader();
  const parts: Buffer[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = Buffer.from(value);
    if (size + chunk.length > max) {
      await reader.cancel().catch(() => undefined);
      if (!truncate) throw new SafeFetchError(`Antwoord te groot (meer dan ${max} bytes)`, "too_large");
      parts.push(chunk.subarray(0, max - size));
      return { body: Buffer.concat(parts), truncated: true };
    }
    parts.push(chunk);
    size += chunk.length;
  }
  return { body: Buffer.concat(parts), truncated: false };
}

export async function safeFetch(url: string, o: SafeFetchOptions): Promise<SafeResponse> {
  const lookup = o.lookup ?? realLookup;
  const doFetch = o.fetchImpl ?? fetch;
  const maxRedirects = o.maxRedirects ?? 3;
  const signal = AbortSignal.timeout(o.timeoutMs ?? 20_000);
  let current = url;
  let method = o.method ?? "GET";
  let body = o.body;
  for (let hop = 0; ; hop++) {
    const u = await checkUrl(current, lookup);
    const res = await doFetch(u.toString(), { method, headers: o.headers, body, redirect: "manual", signal });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      await res.body?.cancel().catch(() => undefined);
      if (hop >= maxRedirects) throw new SafeFetchError(`Te veel redirects (meer dan ${maxRedirects})`, "redirects");
      current = new URL(location, u).toString();
      if (res.status === 303 || ((res.status === 301 || res.status === 302) && method === "POST")) { method = "GET"; body = undefined; }
      continue;
    }
    const { body: data, truncated } = res.ok ? await readCapped(res, o.maxBytes, Boolean(o.truncate)) : (await res.body?.cancel().catch(() => undefined), { body: Buffer.alloc(0), truncated: false });
    return { ok: res.ok, status: res.status, url: u.toString(), headers: res.headers, body: data, truncated };
  }
}
