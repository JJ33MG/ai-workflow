import { describe, expect, it, vi } from "vitest";
import { Keypair, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import { loadWallet, quote, tokenBalance, SOL_MINT } from "../src/integrations/solana.js";

describe("live wallet on Solana", () => {
  it("loads the wallet from the Railway secret and refuses without one", () => {
    const kp = Keypair.generate();
    expect(loadWallet(bs58.encode(kp.secretKey)).publicKey.toBase58()).toBe(kp.publicKey.toBase58());
    expect(() => loadWallet("")).toThrow(/COPYTRADE_WALLET_KEY/);
  });

  it("asks Jupiter for a quote with the amount and slippage", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ inAmount: "100", outAmount: "5000" }), { status: 200 })) as unknown as typeof fetch;
    const q = await quote({ inputMint: SOL_MINT, outputMint: "Mint1", amount: 100n, slippageBps: 300 }, f);
    expect(q.outAmount).toBe("5000");
    const url = String((f as unknown as { mock: { calls: string[][] } }).mock.calls[0][0]);
    expect(url).toContain("inputMint=So11111111111111111111111111111111111111112");
    expect(url).toContain("amount=100");
    expect(url).toContain("slippageBps=300");
  });

  it("says plainly when Jupiter has no route", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ error: "No route" }), { status: 200 })) as unknown as typeof fetch;
    await expect(quote({ inputMint: SOL_MINT, outputMint: "M", amount: 1n, slippageBps: 300 }, f)).rejects.toThrow(/No route/);
  });

  it("adds up the token over both token programs, only for that mint", async () => {
    const acc = (mint: string, amount: string) => ({ account: { data: { parsed: { info: { mint, tokenAmount: { amount } } } } } });
    const conn = {
      getParsedTokenAccountsByOwner: vi.fn()
        .mockResolvedValueOnce({ value: [acc("Mint1", "300"), acc("Other", "9")] })
        .mockResolvedValueOnce({ value: [acc("Mint1", "50")] }),
    };
    expect(await tokenBalance(conn as never, new PublicKey(SOL_MINT), "Mint1")).toBe(350n);
  });
});

describe("Solana connection setting", () => {
  it("accepts the full Helius link, just the key, or nothing", async () => {
    const { rpcUrl } = await import("../src/integrations/solana.js");
    expect(rpcUrl("https://mainnet.helius-rpc.com/?api-key=abc")).toBe("https://mainnet.helius-rpc.com/?api-key=abc");
    expect(rpcUrl(" 1234abcd-5678-90ef-1234-567890abcdef ")).toBe("https://mainnet.helius-rpc.com/?api-key=1234abcd-5678-90ef-1234-567890abcdef");
    expect(rpcUrl("")).toBe("https://api.mainnet-beta.solana.com");
    expect(rpcUrl("mainnet.helius-rpc.com/?api-key=x")).toBe("https://mainnet.helius-rpc.com/?api-key=x");
    expect(rpcUrl("not a url")).toBe("https://api.mainnet-beta.solana.com");
  });
});

describe("reading other wallets politely (30 Nov)", () => {
  it("waits and tries again on 'too many requests', at most 3 times, and passes other errors on", async () => {
    const { paced } = await import("../src/integrations/solana.js");
    let n = 0;
    expect(await paced(async () => { if (++n < 3) throw new Error("429 Too Many Requests"); return "ok"; }, 1)).toBe("ok");
    expect(n).toBe(3);
    n = 0;
    await expect(paced(async () => { n++; throw new Error("429 Too Many Requests"); }, 1)).rejects.toThrow(/429/);
    expect(n).toBe(4);
    await expect(paced(async () => { throw new Error("Transaction version (1) is not supported"); }, 1)).rejects.toThrow(/version/);
  });
  it("skips a transaction it cannot read instead of failing the wallet", async () => {
    const { readWallet } = await import("../src/integrations/solana.js");
    const conn = { getParsedTransaction: async (sig: string) => { if (sig === "bad") throw new Error("Transaction version (1) is not supported"); return { sig }; } };
    const w = readWallet(conn as never, 0);
    expect(await w.parsed(["a", "bad", "b"])).toEqual([{ sig: "a" }, null, { sig: "b" }]);
  });
});
