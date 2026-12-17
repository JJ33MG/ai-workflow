// 13 Dec: the exit study lost coins to "GeckoTerminal: te veel vragen (429)". A 429 now waits and tries again (twice),
// so a short burst does not drop a coin from the study.
import { describe, expect, it } from "vitest";
import { tokenCandles } from "../src/integrations/geckoterminal.js";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("GeckoTerminal", () => {
  it("waits and retries after a 429", async () => {
    const waits: number[] = [];
    let n = 0;
    const f = (async (url: string) => {
      n++;
      if (n === 1) return new Response("", { status: 429, headers: { "retry-after": "3" } });
      if (url.includes("/pools?")) return json({ data: [{ attributes: { address: "POOL" } }] });
      return json({ data: { attributes: { ohlcv_list: [[1_700_000_000, 1, 2, 0.5, 1.5, 10]] } } });
    }) as typeof fetch;
    const c = await tokenCandles("solana", "ADDR", new Date(1_699_990_000_000), new Date(1_700_010_000_000), f, (ms) => { waits.push(ms); return Promise.resolve(); });
    expect(c).toHaveLength(1);
    expect(waits).toEqual([3000]);
  });

  it("gives up with the 429 error after two retries", async () => {
    const f = (async () => new Response("", { status: 429 })) as typeof fetch;
    await expect(tokenCandles("solana", "ADDR", new Date(0), new Date(1), f, () => Promise.resolve())).rejects.toThrow(/429/);
  });

  // 17 Dec: the exit study timed out after 15 min; a wait that would run past the caller's deadline is not taken.
  it("does not wait on a 429 past the deadline it was given", async () => {
    const waits: number[] = [];
    const f = (async () => new Response("", { status: 429, headers: { "retry-after": "20" } })) as typeof fetch;
    await expect(tokenCandles("solana", "ADDR", new Date(0), new Date(1), f, (ms) => { waits.push(ms); return Promise.resolve(); }, Date.now() + 5_000)).rejects.toThrow(/429/);
    expect(waits).toEqual([]);
  });
});
