// Review (16 Dec): fetching a URL that came from outside (a firm's website from OpenStreetMap, a case-file link) must not
// reach the Brain's own network: https only, at most 3 redirects each checked again, no private, loopback, link-local
// or cloud metadata address, and the body streamed with a byte cap instead of read whole.
import { describe, expect, it } from "vitest";
import { isPrivateAddress, safeFetch } from "../src/lib/safeFetch.js";

const publicDns = async () => ["93.184.216.34"];

function fakeFetch(routes: Record<string, () => Response>) {
  const seen: { url: string; redirect?: string }[] = [];
  const impl = (async (u: string, init?: RequestInit) => {
    seen.push({ url: String(u), redirect: init?.redirect });
    const r = routes[String(u)];
    if (!r) throw new Error(`unexpected ${u}`);
    return r();
  }) as typeof fetch;
  return { impl, seen };
}
const redirect = (to: string, status = 302) => () => new Response(null, { status, headers: { location: to } });

describe("isPrivateAddress", () => {
  it("refuses loopback, private, link-local, CGNAT, metadata and their IPv6 forms", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0",
      "::1", "::", "fe80::1", "fc00::1", "fd00:ec2::254", "::ffff:127.0.0.1", "::ffff:169.254.169.254", "224.0.0.1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
  });
  it("allows public addresses", () => {
    for (const ip of ["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700::1111"]) expect(isPrivateAddress(ip), ip).toBe(false);
  });
});

describe("safeFetch", () => {
  it("refuses plain http", async () => {
    const f = fakeFetch({});
    await expect(safeFetch("http://example.com/", { maxBytes: 100, lookup: publicDns, fetchImpl: f.impl })).rejects.toThrow(/https/);
    expect(f.seen).toHaveLength(0);
  });
  it("refuses a host that resolves to a private or metadata address", async () => {
    const f = fakeFetch({});
    await expect(safeFetch("https://evil.example/", { maxBytes: 100, lookup: async () => ["169.254.169.254"], fetchImpl: f.impl })).rejects.toThrow(/intern|private/i);
    await expect(safeFetch("https://evil.example/", { maxBytes: 100, lookup: async () => ["93.184.216.34", "10.0.0.1"], fetchImpl: f.impl })).rejects.toThrow(/intern|private/i);
    expect(f.seen).toHaveLength(0);
  });
  it("follows redirects by hand, checking each hop, and refuses a redirect to an internal address", async () => {
    const f = fakeFetch({ "https://a.example/": redirect("https://internal.example/x") });
    const lookup = async (host: string) => (host === "internal.example" ? ["127.0.0.1"] : ["93.184.216.34"]);
    await expect(safeFetch("https://a.example/", { maxBytes: 100, lookup, fetchImpl: f.impl })).rejects.toThrow(/intern|private/i);
    expect(f.seen).toEqual([{ url: "https://a.example/", redirect: "manual" }]);
  });
  it("refuses a redirect to http and more than 3 hops", async () => {
    const f = fakeFetch({ "https://a.example/": redirect("http://a.example/") });
    await expect(safeFetch("https://a.example/", { maxBytes: 100, lookup: publicDns, fetchImpl: f.impl })).rejects.toThrow(/https/);
    const g = fakeFetch({
      "https://a.example/1": redirect("/2"), "https://a.example/2": redirect("/3"), "https://a.example/3": redirect("/4"), "https://a.example/4": redirect("/5"),
    });
    await expect(safeFetch("https://a.example/1", { maxBytes: 100, lookup: publicDns, fetchImpl: g.impl })).rejects.toThrow(/redirect/i);
    const h = fakeFetch({ "https://a.example/1": redirect("/2"), "https://a.example/2": redirect("/3"), "https://a.example/3": redirect("/4"), "https://a.example/4": () => new Response("ok") });
    const r = await safeFetch("https://a.example/1", { maxBytes: 100, lookup: publicDns, fetchImpl: h.impl });
    expect(r).toMatchObject({ ok: true, status: 200, url: "https://a.example/4" });
    expect(r.body.toString()).toBe("ok");
  });
  it("streams with a byte cap: truncates, or refuses when asked", async () => {
    const big = () => new Response(new ReadableStream({ pull(c) { c.enqueue(new Uint8Array(1000).fill(65)); } }));
    const f = fakeFetch({ "https://a.example/": big });
    const r = await safeFetch("https://a.example/", { maxBytes: 2500, truncate: true, lookup: publicDns, fetchImpl: f.impl });
    expect(r.body.length).toBe(2500);
    expect(r.truncated).toBe(true);
    await expect(safeFetch("https://a.example/", { maxBytes: 2500, lookup: publicDns, fetchImpl: f.impl })).rejects.toThrow(/te groot|too large/i);
  });
});

describe("the outside fetches go through it", () => {
  it("lead gathering and the case-file download refuse internal addresses without connecting", async () => {
    const { realLeadDeps } = await import("../src/lib/crashExplainer.js");
    const { realFetchBin } = await import("../src/lib/crashFiles.js");
    await expect(realLeadDeps.fetchText("https://127.0.0.1/robots.txt")).rejects.toThrow(/intern|privé/i);
    await expect(realLeadDeps.fetchText("http://example.com/")).rejects.toThrow(/https/);
    await expect(realFetchBin("https://169.254.169.254/latest/meta-data/")).rejects.toThrow(/intern|privé/i);
  });
});
