// Trading on Hyperliquid with real money (Jarne, 30 Nov). Signs with an API wallet ("agent wallet") that Jarne makes
// in Hyperliquid: it may place orders for his account but can never withdraw. Its key and his account address live
// only in Railway variables (HL_API_PRIVATE_KEY, HL_ACCOUNT_ADDRESS). Always 1x isolated: no leverage.
import { ExchangeClient, HttpTransport, InfoClient } from "@nktkas/hyperliquid";
import { privateKeyToAccount } from "viem/accounts";
import { iocPrice, orderSize } from "../lib/hlOrders.js";

export interface HlExec {
  account: string;
  /** What the Hyperliquid account is worth now, in USD. */
  equityUsd: () => Promise<number>;
  /** Opens a position of about `usd` dollars at market (IOC, up to 1% through the mid). */
  open: (coin: string, side: "long" | "short", usd: number) => Promise<{ size: string; avgPx: number; oid: string }>;
  /** Closes `size` of a position at market (reduce-only). */
  close: (coin: string, side: "long" | "short", size: string) => Promise<{ avgPx: number; oid: string }>;
}

type Fill = { filled: { totalSz: string; avgPx: string; oid: number } } | { error: string } | unknown;
function filled(statuses: Fill[]): { totalSz: string; avgPx: number; oid: string } {
  const s = statuses[0] as { filled?: { totalSz: string; avgPx: string; oid: number }; error?: string } | string | undefined;
  if (s && typeof s === "object" && s.filled) return { totalSz: s.filled.totalSz, avgPx: Number(s.filled.avgPx), oid: String(s.filled.oid) };
  const why = s && typeof s === "object" && s.error ? s.error : JSON.stringify(s ?? "geen antwoord");
  throw new Error(`niet gevuld: ${why}`.slice(0, 200));
}

/** The live Hyperliquid executor, or null when the keys are not set in Railway. */
export function hlExecFromEnv(): HlExec | null {
  const key = process.env.HL_API_PRIVATE_KEY?.trim();
  const account = process.env.HL_ACCOUNT_ADDRESS?.trim();
  if (!key || !account || !/^0x[0-9a-fA-F]{64}$/.test(key) || !/^0x[0-9a-fA-F]{40}$/.test(account)) return null;
  const transport = new HttpTransport();
  const info = new InfoClient({ transport });
  const exchange = new ExchangeClient({ transport, wallet: privateKeyToAccount(key as `0x${string}`) });
  let meta: { index: Map<string, number>; szDecimals: Map<string, number> } | null = null;
  const assets = async () => {
    if (meta) return meta;
    const m = await info.meta();
    meta = { index: new Map(), szDecimals: new Map() };
    m.universe.forEach((u, i) => { meta!.index.set(u.name, i); meta!.szDecimals.set(u.name, u.szDecimals); });
    return meta;
  };
  const mid = async (coin: string) => {
    const px = Number((await info.allMids())[coin]);
    if (!(px > 0)) throw new Error(`geen prijs voor ${coin}`);
    return px;
  };
  return {
    account,
    equityUsd: async () => Number((await info.clearinghouseState({ user: account as `0x${string}` })).marginSummary.accountValue),
    open: async (coin, side, usd) => {
      const a = await assets();
      const asset = a.index.get(coin);
      if (asset == null) throw new Error(`onbekende coin ${coin}`);
      const dec = a.szDecimals.get(coin) ?? 0;
      await exchange.updateLeverage({ asset, isCross: false, leverage: 1 }); // never leverage
      const px = await mid(coin);
      const r = await exchange.order({
        orders: [{ a: asset, b: side === "long", p: iocPrice(px, side === "long", dec), s: orderSize(usd, px, dec), r: false, t: { limit: { tif: "Ioc" } } }],
        grouping: "na",
      });
      const f = filled(r.response.data.statuses);
      return { size: f.totalSz, avgPx: f.avgPx, oid: f.oid };
    },
    close: async (coin, side, size) => {
      const a = await assets();
      const asset = a.index.get(coin);
      if (asset == null) throw new Error(`onbekende coin ${coin}`);
      const px = await mid(coin);
      const r = await exchange.order({
        orders: [{ a: asset, b: side !== "long", p: iocPrice(px, side !== "long", a.szDecimals.get(coin) ?? 0), s: size, r: true, t: { limit: { tif: "Ioc" } } }],
        grouping: "na",
      });
      const f = filled(r.response.data.statuses);
      return { avgPx: f.avgPx, oid: f.oid };
    },
  };
}

/** EUR per USD from the ECB (Frankfurter, free, no key), cached for 6 hours. */
let rate: { at: number; v: number } | null = null;
export async function eurPerUsd(fetchImpl: typeof fetch = fetch): Promise<number> {
  if (rate && Date.now() - rate.at < 6 * 3600_000) return rate.v;
  const r = await fetchImpl("https://api.frankfurter.app/latest?from=USD&to=EUR", { signal: AbortSignal.timeout(10_000) });
  const v = Number(((await r.json()) as { rates?: { EUR?: number } }).rates?.EUR);
  if (!(v > 0.5 && v < 2)) throw new Error("geen EUR-koers");
  rate = { at: Date.now(), v };
  return v;
}
