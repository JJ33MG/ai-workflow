// Coinbase, read-only (Jarne, 9 Dec): the Brain reads balances to advise; it never trades. A key that can trade or
// transfer is refused.
import { createVerify, generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { cleanPem, coinbaseJwt, holdingsFrom, readOnlyOrThrow } from "../src/integrations/coinbase.js";

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const pem = privateKey.export({ type: "sec1", format: "pem" }).toString();

describe("coinbase", () => {
  it("signs a short-lived ES256 token for one request", () => {
    const jwt = coinbaseJwt("organizations/o/apiKeys/k", pem, "GET", "/api/v3/brokerage/accounts", 1_700_000_000);
    const [h, p, s] = jwt.split(".");
    const head = JSON.parse(Buffer.from(h, "base64url").toString());
    const body = JSON.parse(Buffer.from(p, "base64url").toString());
    expect(head).toMatchObject({ alg: "ES256", kid: "organizations/o/apiKeys/k", typ: "JWT" });
    expect(body).toMatchObject({ sub: "organizations/o/apiKeys/k", iss: "cdp", nbf: 1_700_000_000, exp: 1_700_000_120, uri: "GET api.coinbase.com/api/v3/brokerage/accounts" });
    const ok = createVerify("SHA256").update(`${h}.${p}`).verify({ key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url"));
    expect(ok).toBe(true);
  });

  it("accepts a key pasted with \\n escapes or quotes", () => {
    expect(cleanPem(`"${pem.trim().replace(/\n/g, "\\n")}"`)).toBe(pem.trim());
  });

  it("refuses a key that can trade or move money", () => {
    expect(() => readOnlyOrThrow({ can_view: true, can_trade: true, can_transfer: false })).toThrow(/alleen View/);
    expect(() => readOnlyOrThrow({ can_view: true, can_trade: false, can_transfer: true })).toThrow(/alleen View/);
    expect(() => readOnlyOrThrow({ can_view: true, can_trade: false, can_transfer: false })).not.toThrow();
  });

  it("turns the portfolio breakdown into holdings, biggest first, without dust", () => {
    const breakdown = { breakdown: { spot_positions: [
      { asset: "ETH", total_balance_crypto: 0.5, total_balance_fiat: 1200.4, allocation: 0.3, cost_basis: { value: "900", currency: "EUR" } },
      { asset: "BTC", total_balance_crypto: 0.03, total_balance_fiat: 2700, allocation: 0.68, cost_basis: { value: "2000", currency: "EUR" } },
      { asset: "SHIB", total_balance_crypto: 10, total_balance_fiat: 0.004, allocation: 0 },
    ] } };
    expect(holdingsFrom(breakdown)).toEqual([
      { asset: "BTC", amount: 0.03, valueEur: 2700, share: 0.68, costEur: 2000 },
      { asset: "ETH", amount: 0.5, valueEur: 1200.4, share: 0.3, costEur: 900 },
    ]);
  });
});
