// Trading 212 Public API v0, DEMO ONLY (Jarne, 22 Dec: the robo-investor runs on paper, then on the Trading 212 demo;
// real money stays his decision). Official reference: https://docs.trading212.com/api (Public API v0).
//
// - Base URL: https://demo.trading212.com/api/v0 (Practice account). The live host is refused in code (assertDemo).
// - Auth: HTTP Basic, the API key as user name and the API secret as password ("Basic base64(KEY:SECRET)"). A key only
//   works in the environment it was made in: a key made while the app is switched to Practice is a demo key.
// - Variables (Railway): T212_DEMO_API_KEY and T212_DEMO_API_SECRET. Never logged, never in an error message.
// - Market orders by quantity (fractions allowed): POST /equity/orders/market { ticker, quantity }; a SELL is a
//   NEGATIVE quantity. Orders only in the account's main currency (we only buy euro lines).
// - The beta API is NOT idempotent: sending the same order twice makes two orders. We therefore store every order under
//   our own key before sending (RoboOrder), send it once, and never resend: an order whose fate is unknown halts the
//   robo until the positions are read back and match (agents/robo.ts).
import { Buffer } from "node:buffer";

export const T212_DEMO_BASE = "https://demo.trading212.com/api/v0";

export function assertDemo(base: string): void {
  if (new URL(base).host !== new URL(T212_DEMO_BASE).host) throw new Error("Trading 212: alleen de demo-omgeving is toegestaan (echt geld = Jarnes beslissing)");
}

export interface T212Creds { key: string; secret: string }

/** Reads the demo key from the environment; null when it is not set (then the robo stays on paper). */
export function demoCreds(env: NodeJS.ProcessEnv = process.env): T212Creds | null {
  const key = env.T212_DEMO_API_KEY?.trim();
  const secret = env.T212_DEMO_API_SECRET?.trim();
  return key && secret ? { key, secret } : null;
}

export interface T212Instrument { ticker: string; isin: string; currencyCode: string; name: string; type?: string }
export interface T212Position { ticker: string; quantity: number; averagePrice: number; currentPrice: number }
export interface T212Cash { free: number; total: number; invested?: number }
export interface T212Order { id: number | string; ticker: string; quantity: number; status: string; filledQuantity?: number; filledValue?: number }

export interface Broker {
  instruments(): Promise<T212Instrument[]>;
  positions(): Promise<T212Position[]>;
  cash(): Promise<T212Cash>;
  /** quantity > 0 buys, < 0 sells. */
  marketOrder(ticker: string, quantity: number): Promise<T212Order>;
}

export class T212Error extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** The demo client. `fetchImpl` is injectable for tests; nothing calls it without a key. */
export function t212Demo(creds: T212Creds, fetchImpl: typeof fetch = fetch, base = T212_DEMO_BASE): Broker {
  assertDemo(base);
  const auth = `Basic ${Buffer.from(`${creds.key}:${creds.secret}`).toString("base64")}`;
  const scrub = (t: string) => t.split(creds.key).join("***").split(creds.secret).join("***");
  const call = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const res = await fetchImpl(`${base}${path}`, {
      ...init,
      headers: { authorization: auth, "content-type": "application/json", accept: "application/json" },
      signal: AbortSignal.timeout(30_000),
    });
    const text = await res.text();
    if (!res.ok) throw new T212Error(res.status, scrub(`Trading 212 demo ${init.method ?? "GET"} ${path}: HTTP ${res.status} ${text.slice(0, 160)}`));
    return (text ? JSON.parse(text) : null) as T;
  };
  return {
    instruments: () => call<T212Instrument[]>("/equity/metadata/instruments"),
    positions: () => call<T212Position[]>("/equity/portfolio"),
    cash: () => call<T212Cash>("/equity/account/cash"),
    marketOrder: (ticker, quantity) => call<T212Order>("/equity/orders/market", { method: "POST", body: JSON.stringify({ ticker, quantity }) }),
  };
}

/** Finds our ETF at Trading 212 by ISIN, in euro (no FX fee). */
export function tickerFor(instruments: T212Instrument[], isin: string): string | null {
  return instruments.find((i) => i.isin === isin && i.currencyCode === "EUR")?.ticker ?? null;
}
