// Adding our own sites to Bing Webmaster Tools without Jarne (28 Dec: "en dan ook waarschijnlijk Bing in te stellen";
// CLAUDE.md: he only does login, card and identity). The key he already set (lib/bingWebmaster.ts) may do it all:
// AddSite, GetUserSites (gives the site's AuthenticationCode), VerifySite (Bing reads https://<host>/BingSiteAuth.xml,
// which the Brain serves on the hosts it runs itself), SubmitFeed (the sitemap). Safe to run again at any moment.
// The key is only sent to Bing and never returned; the authentication code is public by nature.
import type { RequestHandler } from "express";
import { BING_BASE, BingError } from "./bingWebmaster.js";

export const bingAuthKey = (host: string) => `seo.bingAuth.${host}`;
const bare = (h: string) => h.split(",")[0].trim().toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
const hostOfUrl = (u: string) => { try { return bare(new URL(u).hostname); } catch { return ""; } };

export const bingAuthXml = (code: string) => `<?xml version="1.0"?>\n<users>\n\t<user>${code}</user>\n</users>\n`;

/** /BingSiteAuth.xml on our own hosts; every other host, path or missing code falls through. */
export function bingAuthFile(hosts: string[], read: (key: string) => Promise<string | null>): RequestHandler {
  const set = new Set(hosts);
  return (req, res, next) => {
    if (req.path !== "/BingSiteAuth.xml" || req.method !== "GET") return next();
    const host = bare((req.headers["x-forwarded-host"] as string | undefined) ?? req.headers.host ?? "");
    if (!set.has(host)) return next();
    read(bingAuthKey(host)).then((code) => (code ? res.type("application/xml").send(bingAuthXml(code)) : next()), next);
  };
}

interface Site { Url?: string; IsVerified?: boolean; AuthenticationCode?: string }
export interface BingConnect { host: string; added: boolean; verified: boolean; sitemap: boolean; note: string }

export async function connectBingSite(host: string, key: string, o: { save: (key: string, code: string) => Promise<unknown>; fetchFn?: typeof fetch }): Promise<BingConnect> {
  const f = o.fetchFn ?? fetch;
  const clean = (s: string) => s.split(key).join("***").split(encodeURIComponent(key)).join("***");
  const call = async (method: string, body?: Record<string, string>): Promise<unknown> => {
    let res: Response;
    try {
      res = await f(`${BING_BASE}/${method}?${new URLSearchParams({ apikey: key })}`, {
        method: body ? "POST" : "GET", signal: AbortSignal.timeout(30_000),
        headers: { accept: "application/json", ...(body ? { "content-type": "application/json; charset=utf-8" } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    } catch (err) { throw new BingError(clean(`${method}: ${(err as Error).message}`)); }
    const text = await res.text();
    if (!res.ok) throw new BingError(clean(`${method}: HTTP ${res.status} ${text.slice(0, 200)}`));
    try { return (JSON.parse(text) as { d?: unknown }).d; } catch { throw new BingError(clean(`${method}: geen JSON (${text.slice(0, 80)})`)); }
  };
  const find = async () => ((await call("GetUserSites")) as Site[] | null ?? []).find((s) => hostOfUrl(String(s.Url ?? "")) === host);

  let site = await find(), added = false;
  if (!site) {
    await call("AddSite", { siteUrl: `https://${host}/` });
    added = true;
    site = await find();
  }
  if (!site?.Url) return { host, added, verified: false, sitemap: false, note: "toegevoegd, maar Bing toont de site nog niet in de lijst; probeer het straks opnieuw" };
  const siteUrl = site.Url;
  let verified = site.IsVerified === true;
  if (!verified) {
    const code = String(site.AuthenticationCode ?? "");
    if (!/^[A-Za-z0-9]{8,64}$/.test(code)) return { host, added, verified, sitemap: false, note: "Bing gaf geen bruikbare verificatiecode" };
    await o.save(bingAuthKey(host), code);
    verified = (await call("VerifySite", { siteUrl })) === true;
  }
  if (!verified) return { host, added, verified, sitemap: false, note: "Bing kon het bewijsbestand nog niet lezen; probeer het straks opnieuw" };
  await call("SubmitFeed", { siteUrl, feedUrl: `https://${host}/sitemap.xml` });
  return { host, added, verified, sitemap: true, note: "aangemeld, bewezen en sitemap doorgegeven" };
}
