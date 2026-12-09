// Coinbase, read-only (Jarne, 9 Dec): the investment radar reads Jarne's balances to advise him. It never trades:
// a key that can trade or move money is refused, and no order or transfer endpoint is called anywhere.
// Auth: a CDP secret API key (ECDSA), one ES256 JWT per request, valid 120 s (docs.cdp.coinbase.com, 9 Dec 2026).
import { createSign, randomBytes } from "node:crypto";

const HOST = "api.coinbase.com";
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");

/** The private key as pasted in Railway: quotes and \n escapes are undone. */
export const cleanPem = (raw: string) => raw.trim().replace(/^["']|["']$/g, "").replace(/\\n/g, "\n").trim();

export function coinbaseJwt(keyName: string, pem: string, method: string, path: string, now = Math.floor(Date.now() / 1000)): string {
  const head = b64({ alg: "ES256", kid: keyName, typ: "JWT", nonce: randomBytes(16).toString("hex") });
  const body = b64({ sub: keyName, iss: "cdp", nbf: now, exp: now + 120, uri: `${method} ${HOST}${path.split("?")[0]}` });
  const sig = createSign("SHA256").update(`${head}.${body}`).sign({ key: cleanPem(pem), dsaEncoding: "ieee-p1363" }).toString("base64url");
  return `${head}.${body}.${sig}`;
}

export function readOnlyOrThrow(p: { can_view?: boolean; can_trade?: boolean; can_transfer?: boolean }) {
  if (p.can_trade || p.can_transfer || !p.can_view) throw new Error("Deze Coinbase-sleutel heeft meer rechten dan kijken: maak een sleutel met alleen View.");
}

export interface CryptoHolding { asset: string; amount: number; valueEur: number; share: number; costEur: number | null }

type Breakdown = { breakdown?: { spot_positions?: { asset: string; total_balance_crypto?: number; total_balance_fiat?: number; allocation?: number; cost_basis?: { value?: string } }[] } };

/** Holdings from Coinbase's portfolio breakdown, biggest first; dust under €1 left out. */
export function holdingsFrom(b: Breakdown): CryptoHolding[] {
  return (b.breakdown?.spot_positions ?? [])
    .map((p) => ({
      asset: p.asset,
      amount: Number(p.total_balance_crypto) || 0,
      valueEur: Number(p.total_balance_fiat) || 0,
      share: Number(p.allocation) || 0,
      costEur: p.cost_basis?.value != null && Number.isFinite(Number(p.cost_basis.value)) ? Number(p.cost_basis.value) : null,
    }))
    .filter((h) => h.valueEur >= 1)
    .sort((a, b) => b.valueEur - a.valueEur);
}

async function get<T>(keyName: string, pem: string, path: string, fetchImpl: typeof fetch): Promise<T> {
  const res = await fetchImpl(`https://${HOST}${path}`, { headers: { authorization: `Bearer ${coinbaseJwt(keyName, pem, "GET", path)}` } });
  if (!res.ok) throw new Error(`Coinbase ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

/** Jarne's crypto: checks the key is read-only, then reads the default portfolio's positions in euro. */
export async function coinbasePortfolio(keyName: string, pem: string, fetchImpl: typeof fetch = fetch): Promise<{ holdings: CryptoHolding[]; totalEur: number }> {
  readOnlyOrThrow(await get(keyName, pem, "/api/v3/brokerage/key_permissions", fetchImpl));
  const { portfolios = [] } = await get<{ portfolios?: { uuid: string; type?: string }[] }>(keyName, pem, "/api/v3/brokerage/portfolios", fetchImpl);
  const holdings: CryptoHolding[] = [];
  for (const p of portfolios) {
    const b = await get<Breakdown>(keyName, pem, `/api/v3/brokerage/portfolios/${encodeURIComponent(p.uuid)}?currency=EUR`, fetchImpl);
    holdings.push(...holdingsFrom(b));
  }
  holdings.sort((a, b) => b.valueEur - a.valueEur);
  const totalEur = Math.round(holdings.reduce((n, h) => n + h.valueEur, 0) * 100) / 100;
  // Shares over all portfolios together.
  for (const h of holdings) h.share = totalEur ? Math.round((h.valueEur / totalEur) * 1000) / 1000 : 0;
  return { holdings, totalEur };
}
