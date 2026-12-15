// Copy-trade with real money (Jarne, 29 Nov: "start with €10 next week and see how it works").
// It follows the pattern strategy's paper trades (30 Nov; before: the smart formula): when that strategy buys on Solana,
// that is a trade in a confirmed winning pattern, the live wallet buys €2 of the same
// coin; when the paper trade closes, the live one sells. Hard limits in lib/copytrade.ts (LIVE, liveGate).
// Live mode only starts after Jarne's Approve on Telegram, and /stoptrading turns it off at once.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { fetchPrices } from "../integrations/fomo.js";
import { Keypair } from "@solana/web3.js";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import bs58 from "bs58";
import * as sol from "../integrations/solana.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { LIVE, dayLossLimit, liveGate, liveStake } from "../lib/copytrade.js";
import { urgent } from "../lib/notify.js";

const LIVE_KEY = "copytrade.live";
const DAY_KEY = "copytrade.liveDay";
export const LIVE_KIND = "copytrade_live";

export interface LiveExec {
  address: string;
  walletEur: () => Promise<number>;
  buy: (mint: string, eur: number) => Promise<{ tx: string; solIn: string; tokens: string }>;
  sell: (mint: string, slippageBps?: number) => Promise<{ tx: string; solOut: string }>;
  solToEur: (lamports: string) => number;
}

type Paper = { id: string; strategy: string; handle: string; token: string; tokenAddress: string; chain: string };

export async function isLive(): Promise<boolean> {
  return Boolean((await getSetting<{ on?: boolean }>(LIVE_KEY))?.on);
}

async function lossToday(exec: LiveExec): Promise<number> {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  const closed = await db.copyLiveTrade.findMany({ where: { status: "closed", closedAt: { gte: day } } });
  const net = closed.reduce((s, t) => s + exec.solToEur(t.solOut ?? "0") - exec.solToEur(t.solIn), 0);
  return net < 0 ? -net : 0;
}

/** Buys €2 of the coin the pattern strategy just bought on paper, if every limit allows it. Returns what happened. */
export async function liveOpen(p: Paper, exec: LiveExec, dryRun = config.dryRun): Promise<string> {
  if (dryRun) return "DRY_RUN"; // the freeze switch stops real buys too, whatever the live setting says
  const open = await db.copyLiveTrade.count({ where: { status: "open" } });
  const on = await isLive();
  if (!on) return "live staat uit";
  const equityEur = await exec.walletEur(); // first: it also refreshes the SOL rate the loss check uses
  // The day's limit follows what the wallet held at its first check that day (so a bigger deposit scales it).
  const today = new Date().toISOString().slice(0, 10);
  let dayStart = await getSetting<{ day: string; equityEur: number }>(DAY_KEY);
  if (dayStart?.day !== today) {
    dayStart = { day: today, equityEur };
    await setSetting(DAY_KEY, dayStart);
  }
  const stake = liveStake(equityEur);
  const why = liveGate({ on, chain: p.chain, open, dayLossEur: await lossToday(exec), equityEur, dayLimitEur: dayLossLimit(dayStart.equityEur), stakeEur: stake });
  if (why) return why;
  try {
    const r = await exec.buy(p.tokenAddress, stake);
    await db.copyLiveTrade.create({
      data: { paperPositionId: p.id, handle: p.handle, token: p.token, mint: p.tokenAddress, stakeEur: stake, solIn: r.solIn, tokens: r.tokens, txIn: r.tx },
    });
    await urgent(`💸 Echt geld: €${stake.toFixed(2)} ${p.token} gekocht (na ${p.handle}).\nhttps://solscan.io/tx/${r.tx}`, { kind: "live_trade" }).catch(() => undefined);
    return `gekocht: €${stake.toFixed(2)} ${p.token}`;
  } catch (err) {
    const msg = (err as Error).message;
    await db.copyLiveTrade.create({
      data: { paperPositionId: p.id, handle: p.handle, token: p.token, mint: p.tokenAddress, stakeEur: 0, solIn: "0", tokens: "0", txIn: "", status: "failed", note: msg.slice(0, 300) },
    });
    return `kopen mislukt: ${msg}`;
  }
}

/** A sell that fails is tried again at once with more room for the price to move (30 Nov): a stop-loss must get out. */
export const SELL_SLIPPAGE_BPS = [300, 600, 1200];

/** Sells the live trades that belong to paper positions that just closed. */
export async function liveClose(paperIds: string[], exec: LiveExec): Promise<number> {
  if (!paperIds.length) return 0;
  const trades = await db.copyLiveTrade.findMany({ where: { status: "open", paperPositionId: { in: paperIds } } });
  let sold = 0;
  for (const t of trades) {
    try {
      let r: { tx: string; solOut: string } | null = null;
      let last: Error | null = null;
      for (const bps of SELL_SLIPPAGE_BPS) {
        try {
          r = await exec.sell(t.mint, bps);
          break;
        } catch (err) {
          last = err as Error;
        }
      }
      if (!r) throw new Error(`ook met ${SELL_SLIPPAGE_BPS[SELL_SLIPPAGE_BPS.length - 1] / 100}% speling: ${last?.message ?? "onbekend"}`);
      await db.copyLiveTrade.update({ where: { id: t.id }, data: { status: "closed", solOut: r.solOut, txOut: r.tx, closedAt: new Date() } });
      const eur = exec.solToEur(r.solOut) - exec.solToEur(t.solIn);
      await urgent(`💸 Echt geld: ${t.token} verkocht, ${eur >= 0 ? "+" : "−"}€${Math.abs(eur).toFixed(2)}.\nhttps://solscan.io/tx/${r.tx}`, { kind: "live_trade" }).catch(() => undefined);
      sold++;
    } catch (err) {
      // Stays open: the next price round tries again.
      await db.copyLiveTrade.update({ where: { id: t.id }, data: { note: `verkopen mislukt: ${(err as Error).message}`.slice(0, 300) } });
    }
  }
  return sold;
}

export async function stopLive(): Promise<string> {
  await setSetting(LIVE_KEY, { on: false, stoppedAt: new Date().toISOString() });
  return "Live copy-trade gestopt: er wordt niets meer gekocht. Open trades worden nog verkocht wanneer hun papieren trade sluit.";
}

/** Asks Jarne on Telegram to start live trading, with the wallet, the balance and every limit. */
export async function requestLive(exec: LiveExec): Promise<{ asked: boolean }> {
  const pending = await db.approval.count({ where: { kind: LIVE_KIND, status: "pending" } });
  if (pending) return { asked: false };
  const eur = await exec.walletEur().catch(() => 0);
  await requestApproval({
    agentId: "copytrade",
    kind: LIVE_KIND,
    title: "Copy-trade live zetten met echt geld",
    details:
      `Wallet: ${exec.address} (nu ongeveer €${eur.toFixed(2)}).\n` +
      `Geldt voor Solana (deze wallet) en, zodra gekoppeld, Hyperliquid (1x, zonder hefboom; de API-wallet kan nooit geld opnemen).\n` +
      `Volgt alleen de trades in een bevestigd winstpatroon (strategie "Alleen bevestigde winstpatronen"), en koopt pas zodra die strategie zich op papier bewezen heeft (100 gesloten trades, winst ook bij 5% kosten). ` +
      `Daarna helemaal zelf, zonder akkoord per trade: ${LIVE.stakeShare * 100}% van de eerste €50 en 10% van wat erboven zit per trade (minstens €${LIVE.stakeEur}, hoogstens €${LIVE.maxStakeEur}), ` +
      `maximaal ${LIVE.maxOpen} tegelijk, stopt voor de dag na ${Math.round(LIVE.dayLossShare * 100)}% verlies (minstens €${LIVE.dayLossEur}), en stopt helemaal onder €${LIVE.floorEur}. ` +
      `Verkoopt wanneer de gevolgde trader verkoopt. Elke trade komt als melding op Telegram en in het avondrapport. Noodknop: /stoptrading.`,
  });
  return { asked: true };
}

registerApprovalExecutor(LIVE_KIND, async () => {
  if (config.dryRun) return "DRY_RUN: live blijft uit.";
  await setSetting(LIVE_KEY, { on: true, since: new Date().toISOString() });
  return `Live copy-trade staat aan: ${LIVE.stakeShare * 100}% van de wallet per trade, noodknop /stoptrading.`;
});

const SOL_USD = async () => (await fetchPrices("solana", [sol.SOL_MINT])).get(sol.SOL_MINT.toLowerCase())?.priceUsd ?? 0;

const WALLET_KEY = "copytrade.walletSecret";

/**
 * The wallet's secret key: COPYTRADE_WALLET_KEY in Railway if set, else the one the Brain made for itself
 * (stored in its own database on Railway, never shown anywhere). `create` makes one when there is none yet.
 */
// 30 Nov: the stored key is encrypted (AES-256-GCM) with a key that only lives in Railway (COPYTRADE_SECRET_KEY).
// Without that variable the Brain keeps working with the old, unencrypted key and says so; it never loses the wallet.
type Sealed = { v: 1; iv: string; tag: string; data: string };
const sealKey = () => (process.env.COPYTRADE_SECRET_KEY ? createHash("sha256").update(process.env.COPYTRADE_SECRET_KEY).digest() : null);
function seal(secret: string, key: Buffer): Sealed {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([c.update(secret, "utf8"), c.final()]);
  return { v: 1, iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") };
}
function unseal(s: Sealed, key: Buffer): string {
  const d = createDecipheriv("aes-256-gcm", key, Buffer.from(s.iv, "base64"));
  d.setAuthTag(Buffer.from(s.tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(s.data, "base64")), d.final()]).toString("utf8");
}

async function walletSecret(create = false): Promise<string> {
  if (process.env.COPYTRADE_WALLET_KEY) return process.env.COPYTRADE_WALLET_KEY;
  const stored = await getSetting<string | Sealed>(WALLET_KEY);
  const key = sealKey();
  if (stored && typeof stored === "object") {
    if (!key) throw new Error("COPYTRADE_SECRET_KEY ontbreekt in Railway: de versleutelde wallet kan niet geopend worden.");
    return unseal(stored, key);
  }
  if (typeof stored === "string" && stored) {
    if (key) await setSetting(WALLET_KEY, seal(stored, key)); // encrypt the old key in place: same wallet, same address
    return stored;
  }
  if (!create) return "";
  const secret = bs58.encode(Keypair.generate().secretKey);
  await setSetting(WALLET_KEY, key ? seal(secret, key) : secret);
  return secret;
}

/** How the wallet key is kept, for the dashboard and the report: "versleuteld", "geen wallet", or what is missing. */
export async function walletKeyStatus(): Promise<string> {
  if (process.env.COPYTRADE_WALLET_KEY) return "in Railway (COPYTRADE_WALLET_KEY)";
  const stored = await getSetting<string | Sealed>(WALLET_KEY);
  if (!stored) return "geen wallet";
  if (typeof stored === "object") return sealKey() ? "versleuteld" : "versleuteld, maar COPYTRADE_SECRET_KEY ontbreekt in Railway";
  return "niet versleuteld: zet COPYTRADE_SECRET_KEY in Railway (een lange willekeurige zin), dan versleutelt de Brain de sleutel zelf";
}

/** The real wallet; null when there is none yet (unless `create`). */
export async function realExec(create = false): Promise<LiveExec | null> {
  const secret = await walletSecret(create);
  if (!secret) return null;
  const wallet = sol.loadWallet(secret);
  const conn = sol.connection();
  let solEur = 0;
  const eurPerSol = async () => (solEur = (await SOL_USD()) * config.budget.usdToEur);
  return {
    address: wallet.publicKey.toBase58(),
    walletEur: async () => ((await sol.solBalance(conn, wallet.publicKey)) / 1e9) * (await eurPerSol()),
    buy: async (mint, eur) => {
      const rate = await eurPerSol();
      if (!(rate > 0)) throw new Error("geen SOL-koers");
      const lamports = BigInt(Math.floor((eur / rate) * 1e9));
      const q = await sol.quote({ inputMint: sol.SOL_MINT, outputMint: mint, amount: lamports, slippageBps: LIVE.slippageBps });
      const tx = await sol.swap(conn, wallet, q);
      return { tx, solIn: lamports.toString(), tokens: q.outAmount };
    },
    sell: async (mint, slippageBps = LIVE.slippageBps) => {
      const amount = await sol.tokenBalance(conn, wallet.publicKey, mint);
      if (amount === 0n) throw new Error("geen tokens om te verkopen");
      const q = await sol.quote({ inputMint: mint, outputMint: sol.SOL_MINT, amount, slippageBps });
      const tx = await sol.swap(conn, wallet, q);
      await sol.closeEmptyAccounts(conn, wallet, mint).catch(() => 0);
      return { tx, solOut: q.outAmount };
    },
    solToEur: (lamports) => (Number(lamports) / 1e9) * solEur,
  };
}

/** Paper positions that closed but whose live trade is still open (a sell that failed before): sell now. */
export async function liveCatchUp(exec: LiveExec): Promise<number> {
  const open = await db.copyLiveTrade.findMany({ where: { status: "open" }, select: { paperPositionId: true } });
  if (!open.length) return 0;
  const closed = await db.copyPosition.findMany({ where: { id: { in: open.map((o) => o.paperPositionId) }, closedAt: { not: null } }, select: { id: true } });
  return liveClose(closed.map((c) => c.id), exec);
}

export const WITHDRAW_KIND = "copytrade_withdraw";

/** Asks Jarne to confirm sending everything back to his own address (live stops first). */
export async function requestWithdraw(to: string): Promise<string> {
  try {
    new (await import("@solana/web3.js")).PublicKey(to);
  } catch {
    return "Dat is geen geldig Solana-adres. Gebruik: /terugstorten <jouw Solana-adres>";
  }
  await requestApproval({
    agentId: "copytrade",
    kind: WITHDRAW_KIND,
    title: "Alles terugstorten van de copy-trade-wallet",
    details: `Live stopt, en alle SOL gaat naar: ${to}\nKijk het adres goed na: een verkeerd adres is je geld kwijt. Tokens die nog open staan, verkoopt de Brain eerst als hun papieren trade sluit.`,
    payload: { to },
  });
  return "Gevraagd: keur het terugstorten goed in het bericht hierboven.";
}

registerApprovalExecutor(WITHDRAW_KIND, async (p) => {
  await stopLive();
  if (config.dryRun) return "DRY_RUN: niets verstuurd.";
  const secret = await walletSecret();
  if (!secret) return "Er is geen wallet.";
  const r = await sol.sendAllSol(sol.connection(), sol.loadWallet(secret), String(p.to));
  return `Teruggestort: ${(r.lamports / 1e9).toFixed(4)} SOL. https://solscan.io/tx/${r.signature}`;
});
