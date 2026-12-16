// Review (16 Dec): the clips Instagram callback checks an OAuth state, like the Meta callback (integrations/meta.ts):
// only a login the Brain itself started (from the dashboard, admin only) can link an account.
import { beforeEach, describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
vi.mock("../src/db.js", () => ({ getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); }, updateSetting: async (k: string, fn: (c: unknown) => unknown) => { const v = await fn(structuredClone(settings.get(k) ?? null)); settings.set(k, v); return v; } }));
process.env.CLIPS_META_APP_ID = "app1";
process.env.CLIPS_META_APP_SECRET = "s1";
const ig = await import("../src/integrations/instagramClips.js");

describe("clips Instagram OAuth state", () => {
  beforeEach(() => settings.clear());

  it("the login link carries a fresh state that is remembered", async () => {
    const url = new URL(await ig.buildClipsAuthUrl());
    const state = url.searchParams.get("state");
    expect(state).toMatch(/^[0-9a-f]{32}$/);
    expect(url.searchParams.get("redirect_uri")).toBe(ig.clipsRedirectUri());
    expect(settings.get("instagram.clips.oauthState")).toEqual([expect.objectContaining({ state })]);
  });

  it("refuses a callback with a wrong or missing state before calling Meta", async () => {
    await ig.buildClipsAuthUrl();
    const real = globalThis.fetch;
    let called = 0;
    globalThis.fetch = (async () => { called++; return new Response("{}"); }) as typeof fetch;
    try {
      await expect(ig.finishClipsLink("code", "forged")).rejects.toThrow(/state/i);
      await expect(ig.finishClipsLink("code", "")).rejects.toThrow(/state/i);
    } finally {
      globalThis.fetch = real;
    }
    expect(called).toBe(0);
    expect(settings.get("instagram.clips")).toBeUndefined();
  });

  it("accepts its own state once", async () => {
    const state = new URL(await ig.buildClipsAuthUrl()).searchParams.get("state")!;
    const real = globalThis.fetch;
    globalThis.fetch = (async (u: string) => new Response(JSON.stringify(String(u).includes("/oauth/access_token") ? { access_token: "tok" } : { data: [{ id: "17", username: "clipssz83" }] }))) as typeof fetch;
    try {
      const link = await ig.finishClipsLink("code", state);
      expect(link).toMatchObject({ token: "tok", igId: "17" });
      await expect(ig.finishClipsLink("code", state)).rejects.toThrow(/state/i);
    } finally {
      globalThis.fetch = real;
    }
  });
});
