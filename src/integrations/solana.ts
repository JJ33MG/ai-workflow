// Live copy-trade wallet on Solana: swaps through Jupiter (free API), signed by a key that only lives in Railway
// (COPYTRADE_WALLET_KEY). Holds only the small amount Jarne puts on it. Nothing here runs unless live mode is on.
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, VersionedTransaction } from "@solana/web3.js";
import bs58 from "bs58";
import { parseSwap, type Swap } from "../lib/copytradeSources.js";

export const SOL_MINT = "So11111111111111111111111111111111111111112";
const JUP = "https://lite-api.jup.ag/swap/v1";
const TOKEN_PROGRAM = new PublicKey("TokenkegQfeZyiNwAJbNbGkPFXFDQq3uDSZB7aXqvt8");
const TOKEN_2022 = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");

export function loadWallet(secret: string): Keypair {
  if (!secret) throw new Error("Geen wallet: COPYTRADE_WALLET_KEY ontbreekt in Railway.");
  return Keypair.fromSecretKey(bs58.decode(secret));
}

/** SOLANA_RPC_URL may be the full Helius link or just the Helius key; anything else falls back to the public RPC. */
export function rpcUrl(raw = process.env.SOLANA_RPC_URL ?? ""): string {
  const v = raw.trim().replace(/^["']|["']$/g, "");
  if (/^https?:\/\//.test(v)) return v;
  if (/^[\w.-]+\.[a-z]{2,}\//i.test(v)) return `https://${v}`; // a link pasted without https://
  if (/^[A-Za-z0-9-]{20,}$/.test(v)) return `https://mainnet.helius-rpc.com/?api-key=${v}`;
  return "https://api.mainnet-beta.solana.com";
}

export const connection = (url = rpcUrl()) => new Connection(url, "confirmed");

type Conn = Pick<Connection, "getBalance" | "getParsedTokenAccountsByOwner" | "sendRawTransaction" | "confirmTransaction" | "getLatestBlockhash">;

export async function solBalance(conn: Conn, owner: PublicKey): Promise<number> {
  return conn.getBalance(owner);
}

/** Raw token amount (smallest unit) the wallet holds of a mint, over both token programs. */
export async function tokenBalance(conn: Conn, owner: PublicKey, mint: string): Promise<bigint> {
  let total = 0n;
  for (const programId of [TOKEN_PROGRAM, TOKEN_2022]) {
    const res = await conn.getParsedTokenAccountsByOwner(owner, { programId });
    for (const a of res.value) {
      const info = (a.account.data as { parsed?: { info?: { mint?: string; tokenAmount?: { amount?: string } } } }).parsed?.info;
      if (info?.mint === mint) total += BigInt(info.tokenAmount?.amount ?? "0");
    }
  }
  return total;
}

export interface Quote { inAmount: string; outAmount: string; [k: string]: unknown }

export async function quote(o: { inputMint: string; outputMint: string; amount: bigint; slippageBps: number }, fetchImpl: typeof fetch = fetch): Promise<Quote> {
  const q = new URLSearchParams({ inputMint: o.inputMint, outputMint: o.outputMint, amount: o.amount.toString(), slippageBps: String(o.slippageBps) });
  const res = await fetchImpl(`${JUP}/quote?${q}`, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Jupiter gaf geen prijs (HTTP ${res.status}).`);
  const body = (await res.json()) as Quote & { error?: string };
  if (!body.outAmount) throw new Error(`Jupiter gaf geen route: ${body.error ?? "onbekend"}`);
  return body;
}

/** Signs and sends the swap Jupiter builds for this quote; returns the transaction signature once confirmed. */
export async function swap(conn: Conn, wallet: Keypair, q: Quote, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await fetchImpl(`${JUP}/swap`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ quoteResponse: q, userPublicKey: wallet.publicKey.toBase58(), wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true, prioritizationFeeLamports: "auto" }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Jupiter kon de swap niet bouwen (HTTP ${res.status}).`);
  const body = (await res.json()) as { swapTransaction?: string; lastValidBlockHeight?: number };
  if (!body.swapTransaction) throw new Error("Jupiter gaf geen transactie terug.");
  const tx = VersionedTransaction.deserialize(Buffer.from(body.swapTransaction, "base64"));
  tx.sign([wallet]);
  const signature = await conn.sendRawTransaction(tx.serialize(), { maxRetries: 3 });
  const confirmed = await conn.confirmTransaction(
    { signature, blockhash: tx.message.recentBlockhash, lastValidBlockHeight: body.lastValidBlockHeight ?? 0 },
    "confirmed",
  );
  if (confirmed.value.err) throw new Error(`Transactie mislukt op de blockchain: ${JSON.stringify(confirmed.value.err)}`);
  return signature;
}

/**
 * Closes the wallet's empty token accounts for a mint, so the deposit Solana keeps per token account (about 0.002 SOL,
 * a big share of a €2 trade) comes back after a sell.
 */
export async function closeEmptyAccounts(conn: Conn, wallet: Keypair, mint: string): Promise<number> {
  const ixs: TransactionInstruction[] = [];
  for (const programId of [TOKEN_PROGRAM, TOKEN_2022]) {
    const res = await conn.getParsedTokenAccountsByOwner(wallet.publicKey, { programId });
    for (const a of res.value) {
      const info = (a.account.data as { parsed?: { info?: { mint?: string; tokenAmount?: { amount?: string } } } }).parsed?.info;
      if (info?.mint !== mint || info.tokenAmount?.amount !== "0") continue;
      ixs.push(new TransactionInstruction({
        programId,
        keys: [
          { pubkey: a.pubkey, isSigner: false, isWritable: true },
          { pubkey: wallet.publicKey, isSigner: false, isWritable: true },
          { pubkey: wallet.publicKey, isSigner: true, isWritable: false },
        ],
        data: Buffer.from([9]), // CloseAccount
      }));
    }
  }
  if (!ixs.length) return 0;
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
  const tx = new Transaction({ feePayer: wallet.publicKey, blockhash, lastValidBlockHeight }).add(...ixs);
  tx.sign(wallet);
  const signature = await conn.sendRawTransaction(tx.serialize());
  await conn.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed");
  return ixs.length;
}

/** Sends all SOL except the network fee to `to` (Jarne's own address). Returns the signature. */
export async function sendAllSol(conn: Conn, wallet: Keypair, to: string): Promise<{ signature: string; lamports: number }> {
  const dest = new PublicKey(to); // throws on an invalid address
  const balance = await conn.getBalance(wallet.publicKey);
  const lamports = balance - 10_000; // fee for one signature is 5,000 lamports; keep a margin
  if (lamports <= 0) throw new Error("De wallet is leeg.");
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
  const tx = new Transaction({ feePayer: wallet.publicKey, blockhash, lastValidBlockHeight }).add(
    SystemProgram.transfer({ fromPubkey: wallet.publicKey, toPubkey: dest, lamports }),
  );
  tx.sign(wallet);
  const signature = await conn.sendRawTransaction(tx.serialize());
  await conn.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed");
  return { signature, lamports };
}

// ---------- reading other wallets (copy-trade sources, 30 Nov) ----------

/** Helius bills about 1 credit per signature list and 1 per parsed transaction (free plan: 1M a month). */
export interface ReadWallet { signatures: (address: string, o: { limit: number; until?: string }) => Promise<{ signature: string; err: unknown }[]>; parsed: (sigs: string[]) => Promise<unknown[]> }
/**
 * A connection for reading other wallets: no endless retry on "too many requests" (web3.js would wait and retry
 * forever) and a 20-second limit per request; the caller paces itself instead.
 */
const readConnection = () =>
  new Connection(rpcUrl(), {
    commitment: "confirmed",
    disableRetryOnRateLimit: true,
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(20_000) }),
  });
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** One call with its own short retry on "too many requests" (at most 3 waits), never the endless one. */
export async function paced<T>(call: () => Promise<T>, waitMs = 1500): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await call();
    } catch (err) {
      if (i >= 3 || !/429|Too Many Requests/i.test((err as Error).message)) throw err;
      await pause(waitMs * (i + 1));
    }
  }
}
export const readWallet = (conn: Connection = readConnection(), gapMs = 120): ReadWallet => ({
  signatures: async (address, o) =>
    (await paced(() => conn.getSignaturesForAddress(new PublicKey(address), { limit: o.limit, ...(o.until ? { until: o.until } : {}) }))).map((x) => ({ signature: x.signature, err: x.err })),
  // One transaction at a time (a batch counts as many requests at once on the free plan), and one that cannot be
  // read (a newer transaction version) is skipped instead of failing the whole wallet.
  parsed: async (sigs) => {
    const out: unknown[] = [];
    for (const sig of sigs) {
      out.push(await paced(() => conn.getParsedTransaction(sig, { maxSupportedTransactionVersion: 0 })).catch(() => null));
      await pause(gapMs);
    }
    return out;
  },
});

/** A wallet's recent swaps (newest signatures first from Solana; returned oldest first), and the credits it cost. */
export async function walletSwaps(w: ReadWallet, address: string, o: { limit: number; until?: string }): Promise<{ swaps: Swap[]; newest: string | null; credits: number }> {
  const sigs = (await w.signatures(address, o)).filter((s) => !s.err).map((s) => s.signature);
  let credits = 1;
  const swaps: Swap[] = [];
  for (let i = 0; i < sigs.length; i += 25) {
    const batch = sigs.slice(i, i + 25);
    const txs = await w.parsed(batch);
    credits += batch.length;
    for (const tx of txs) {
      const s = parseSwap(tx as Parameters<typeof parseSwap>[0], address);
      if (s) swaps.push(s);
    }
  }
  return { swaps: swaps.sort((a, b) => a.time.getTime() - b.time.getTime()), newest: sigs[0] ?? null, credits };
}
