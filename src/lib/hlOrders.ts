// Hyperliquid order maths and limits (30 Nov). Pure: no network.
import { LIVE } from "./copytrade.js";

/** Hyperliquid refuses orders worth less than $10. */
export const HL_MIN_USD = 10;
/** How far through the mid an IOC order may fill: 1%. */
export const HL_SLIPPAGE = 0.01;

/** A perp price: at most 5 significant figures and at most 6 - szDecimals decimals (whole numbers always allowed). */
export function roundPx(px: number, szDecimals: number): string {
  if (px >= 1e5) return String(Math.round(px));
  const sig = Number(px.toPrecision(5));
  const dec = Math.max(0, 6 - szDecimals);
  return String(Number(sig.toFixed(dec)));
}

export const iocPrice = (mid: number, isBuy: boolean, szDecimals: number) => roundPx(mid * (isBuy ? 1 + HL_SLIPPAGE : 1 - HL_SLIPPAGE), szDecimals);

/** The size in coins for `usd`, rounded down to the coin's decimals; throws below the $10 minimum. */
export function orderSize(usd: number, mid: number, szDecimals: number): string {
  const f = 10 ** szDecimals;
  const sz = Math.floor((usd / mid) * f) / f;
  if (sz * mid < HL_MIN_USD) throw new Error(`te klein: Hyperliquid wil minstens $${HL_MIN_USD} per order`);
  return sz.toFixed(szDecimals);
}

/** Why a live Hyperliquid trade may not open now, or null. Same limits as on Solana. */
export function hlGate(s: { on: boolean; open: number; dayLossEur: number; dayLimitEur: number; equityEur: number; stakeEur: number }): string | null {
  if (!s.on) return "live staat uit";
  if (s.open >= LIVE.maxOpen) return `al ${LIVE.maxOpen} open trades`;
  if (s.dayLossEur >= s.dayLimitEur) return `daglimiet van €${s.dayLimitEur} verlies bereikt`;
  if (s.equityEur < LIVE.floorEur + s.stakeEur) return `account onder €${(LIVE.floorEur + s.stakeEur).toFixed(2)} (minimum €${LIVE.floorEur} plus deze trade)`;
  return null;
}
