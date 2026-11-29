// Copy-trade with real money (Jarne, 29 Nov: "start with €10 next week and see how it works").
// It follows the smart formula's paper trades: when that strategy buys on Solana, the live wallet buys €2 of the same
// coin; when the paper trade closes, the live one sells. Hard limits in lib/copytrade.ts (LIVE, liveGate).
// Live mode only starts after Jarne's Approve on Telegram, and /stoptrading turns it off at once.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { fetchPrices } from "../integrations/fomo.js";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import * as sol from "../integrations/solana.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { LIVE, dayLossLimit, liveGate, liveStake } from "../lib/copytrade.js";
import { notify } from "../lib/telegram.js";

const LIVE_KEY = "copytrade.live";
const DAY_KEY = "copytrade.liveDay";
export const LIVE_KIND = "copytrade_live";

export interface LiveExec {
  address: string;
  walletEur: () => Promise<number>;
  buy: (mint: string, eur: number) => Promise<{ tx: string; solIn: string; tokens: string }>;
  sell: (mint: string) => Promise<{ tx: string; solOut: string }>;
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

/** Buys €2 of the coin the smart strategy just bought on paper, if every limit allows it. Returns what happened. */
export async function liveOpen(p: Paper, exec: LiveExec): Promise<string> {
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
    await notify(`💸 Live gekocht: €${stake.toFixed(2)} ${p.token} (na ${p.handle}). https://solscan.io/tx/${r.tx}`).catch(() => undefined);
    return `gekocht: €${stake.toFixed(2)} ${p.token}`;
  } catch (err) {
    const msg = (err as Error).message;
    await db.copyLiveTrade.create({
      data: { paperPositionId: p.id, handle: p.handle, token: p.token, mint: p.tokenAddress, stakeEur: 0, solIn: "0", tokens: "0", txIn: "", status: "failed", note: msg.slice(0, 300) },
    });
    return `kopen mislukt: ${msg}`;
  }
}

/** Sells the live trades that belong to paper positions that just closed. */
export async function liveClose(paperIds: string[], exec: LiveExec): Promise<number> {
  if (!paperIds.length) return 0;
  const trades = await db.copyLiveTrade.findMany({ where: { status: "open", paperPositionId: { in: paperIds } } });
  let sold = 0;
  for (const t of trades) {
    try {
      const r = await exec.sell(t.mint);
      await db.copyLiveTrade.update({ where: { id: t.id }, data: { status: "closed", solOut: r.solOut, txOut: r.tx, closedAt: new Date() } });
      const eur = exec.solToEur(r.solOut) - exec.solToEur(t.solIn);
      await notify(`💸 Live verkocht: ${t.token} ${eur >= 0 ? "+" : "-"}€${Math.abs(eur).toFixed(2)}. https://solscan.io/tx/${r.tx}`).catch(() => undefined);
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
      `Volgt de slimme formule op Solana, helemaal zelf (geen akkoord per trade): ${LIVE.stakeShare * 100}% van de wallet per trade (minstens €${LIVE.stakeEur}, hoogstens €${LIVE.maxStakeEur}), ` +
      `maximaal ${LIVE.maxOpen} tegelijk, stopt voor de dag na ${LIVE.dayLossShare * 100}% verlies (minstens €${LIVE.dayLossEur}), en stopt helemaal onder €${LIVE.floorEur}. ` +
      `Winst nemen en verliezen beperken wordt elke 20 seconden gecontroleerd. Noodknop: /stoptrading. Let op: de papieren test heeft de afgesproken lat (100 trades, winst bij 5% kosten, beter dan SOL) nog niet gehaald.`,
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
async function walletSecret(create = false): Promise<string> {
  if (process.env.COPYTRADE_WALLET_KEY) return process.env.COPYTRADE_WALLET_KEY;
  const stored = await getSetting<string>(WALLET_KEY);
  if (stored || !create) return stored ?? "";
  const kp = Keypair.generate();
  const secret = bs58.encode(kp.secretKey);
  await setSetting(WALLET_KEY, secret);
  return secret;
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
    sell: async (mint) => {
      const amount = await sol.tokenBalance(conn, wallet.publicKey, mint);
      if (amount === 0n) throw new Error("geen tokens om te verkopen");
      const q = await sol.quote({ inputMint: mint, outputMint: sol.SOL_MINT, amount, slippageBps: LIVE.slippageBps });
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
