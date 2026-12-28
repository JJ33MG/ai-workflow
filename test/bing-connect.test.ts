// 28 Dec: the Brain adds and proves its own sites in Bing Webmaster Tools; Jarne does nothing.
import express from "express";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { bingAuthFile, bingAuthKey, connectBingSite } from "../src/lib/bingConnect.js";

const KEY = "sekret-key", CODE = "258CAD36B9EEE22F1CFDEB4C239D26BB";
function bing(o: { sites?: object[]; verify?: boolean; fail?: string } = {}) {
  const sites = [...(o.sites ?? [])] as { Url: string; IsVerified: boolean; AuthenticationCode: string }[];
  const calls: { m: string; body: Record<string, string> | null }[] = [];
  const fn = (async (input: string, init?: RequestInit) => {
    const u = new URL(input), m = u.pathname.split("/").pop()!;
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    calls.push({ m, body });
    if (o.fail === m) return new Response(`no ${u.searchParams.get("apikey")}`, { status: 400 });
    if (m === "AddSite") sites.push({ Url: body.siteUrl, IsVerified: false, AuthenticationCode: CODE });
    return new Response(JSON.stringify({ d: m === "GetUserSites" ? sites : m === "VerifySite" ? o.verify ?? true : null }));
  }) as unknown as typeof fetch;
  return { fn, calls };
}

describe("connectBingSite", () => {
  it("adds a new site, stores the code before asking Bing to verify, then hands over the sitemap", async () => {
    const b = bing(), saved: [string, string, number][] = [];
    const r = await connectBingSite("plotflight.com", KEY, { fetchFn: b.fn, save: async (k, c) => { saved.push([k, c, b.calls.length]); } });
    expect(r).toMatchObject({ added: true, verified: true, sitemap: true });
    expect(b.calls.map((c) => c.m)).toEqual(["GetUserSites", "AddSite", "GetUserSites", "VerifySite", "SubmitFeed"]);
    expect(saved).toEqual([[bingAuthKey("plotflight.com"), CODE, 3]]);
    expect(b.calls[4].body).toEqual({ siteUrl: "https://plotflight.com/", feedUrl: "https://plotflight.com/sitemap.xml" });
  });
  it("never adds or verifies a site that is already proven (www counts as the same site)", async () => {
    const b = bing({ sites: [{ Url: "https://www.plotflight.com/", IsVerified: true, AuthenticationCode: CODE }] });
    expect(await connectBingSite("plotflight.com", KEY, { fetchFn: b.fn, save: async () => undefined })).toMatchObject({ added: false, verified: true });
    expect(b.calls.map((c) => c.m)).toEqual(["GetUserSites", "SubmitFeed"]);
  });
  it("says so when Bing cannot verify yet and submits nothing", async () => {
    const b = bing({ verify: false });
    expect(await connectBingSite("plotflight.com", KEY, { fetchFn: b.fn, save: async () => undefined })).toMatchObject({ verified: false, sitemap: false });
    expect(b.calls.at(-1)!.m).toBe("VerifySite");
  });
  it("never shows the key in an error", async () => {
    const e = await connectBingSite("plotflight.com", KEY, { fetchFn: bing({ fail: "AddSite" }).fn, save: async () => undefined }).catch((x: Error) => x);
    expect(String(e)).toMatch(/AddSite: HTTP 400/);
    expect(String(e)).not.toContain(KEY);
  });
});

it("serves BingSiteAuth.xml only on our own hosts and only with a stored code", async () => {
  const app = express();
  app.use(bingAuthFile(["plotflight.com", "crashexplainer.com"], async (k) => (k === bingAuthKey("plotflight.com") ? CODE : null)));
  app.use((_q, r) => { r.status(404).send("no"); });
  const srv = app.listen(0);
  const get = (host: string, p = "/BingSiteAuth.xml") => fetch(`http://127.0.0.1:${(srv.address() as AddressInfo).port}${p}`, { headers: { "x-forwarded-host": host } });
  try {
    const ok = await get("plotflight.com");
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toContain("xml");
    expect(await ok.text()).toContain(`<user>${CODE}</user>`);
    expect((await get("crashexplainer.com")).status).toBe(404);
    expect((await get("brain.example")).status).toBe(404);
    expect((await get("plotflight.com", "/other.xml")).status).toBe(404);
  } finally { srv.close(); }
});
