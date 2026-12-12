// Safety check per coin (Jarne, 12 Dec, idea 1): before the learning trader judges an on-chain buy, the coin is checked
// with free sources and no keys: GoPlus token security for EVM chains, RugCheck's full report for Solana. What is found
// is stored as features at entry (no look-ahead), so the model and the lessons can learn from it, and clear red flags
// are hard "never enter" rules. Pure: no database, no network (src/integrations/tokenSafety.ts does the calls).

export interface SafetyReport {
  /** goplus | rugcheck */
  source: string;
  honeypot: boolean | null;
  /** EVM: the owner can mint more; Solana: the mint authority is still set */
  mintable: boolean | null;
  /** Solana: the freeze authority is still set */
  freezable: boolean | null;
  /** EVM: the owner can change balances, or the owner is hidden */
  ownerCanChange: boolean | null;
  /** Fractions: 0.05 = 5% */
  buyTax: number | null;
  sellTax: number | null;
  holders: number | null;
  /** Share of the supply held by the 10 biggest holders (pools left out), 0-1 */
  top10: number | null;
  /** Share of the liquidity that is locked or burned, 0-1 */
  lpLocked: number | null;
  /** The danger flags of the source itself (RugCheck) */
  dangers: string[];
}

const num = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const flag = (v: unknown): boolean | null => (v === "1" || v === 1 || v === true ? true : v === "0" || v === 0 || v === false ? false : null);
const DEAD = new Set(["0x000000000000000000000000000000000000dead", "0x0000000000000000000000000000000000000000"]);

/** GoPlus token_security: { code: 1, result: { "<address lower>": { is_honeypot, is_mintable, buy_tax, … } } }. */
export function parseGoPlus(raw: unknown, address: string): SafetyReport | null {
  const result = (raw as { result?: Record<string, unknown> } | null)?.result;
  if (!result || typeof result !== "object") return null;
  const o = (result[address.toLowerCase()] ?? Object.values(result)[0]) as Record<string, unknown> | undefined;
  if (!o || typeof o !== "object") return null;
  const pools = new Set(((o.dex as { pair?: string }[] | undefined) ?? []).map((d) => String(d.pair ?? "").toLowerCase()));
  const holders = ((o.holders as { address?: string; percent?: unknown }[] | undefined) ?? [])
    .filter((x) => !pools.has(String(x.address ?? "").toLowerCase()) && !DEAD.has(String(x.address ?? "").toLowerCase()));
  const top = holders.slice(0, 10).map((x) => num(x.percent) ?? 0);
  const lp = (o.lp_holders as { address?: string; percent?: unknown; is_locked?: unknown }[] | undefined) ?? [];
  const locked = lp.filter((x) => flag(x.is_locked) || DEAD.has(String(x.address ?? "").toLowerCase())).reduce((a, x) => a + (num(x.percent) ?? 0), 0);
  const owner = [flag(o.owner_change_balance), flag(o.hidden_owner)];
  const honeypot = [flag(o.is_honeypot), flag(o.cannot_sell_all)];
  return {
    source: "goplus",
    honeypot: honeypot.includes(true) ? true : honeypot.includes(false) ? false : null,
    mintable: flag(o.is_mintable),
    freezable: null,
    ownerCanChange: owner.includes(true) ? true : owner.includes(false) ? false : null,
    buyTax: num(o.buy_tax), sellTax: num(o.sell_tax),
    holders: num(o.holder_count),
    top10: holders.length ? Math.min(1, top.reduce((a, b) => a + b, 0)) : null,
    lpLocked: lp.length ? Math.min(1, locked) : null,
    dangers: [],
  };
}

/**
 * RugCheck's full report (/v1/tokens/<mint>/report): mintAuthority, freezeAuthority, topHolders (pct in percent),
 * markets[].lp.lpLockedPct, knownAccounts (AMM pools are left out of the top holders), risks, totalHolders.
 */
export function parseRugFull(raw: unknown): SafetyReport | null {
  const o = raw as Record<string, unknown> | null;
  if (!o || typeof o !== "object" || !("mint" in o || "topHolders" in o || "risks" in o)) return null;
  const known = (o.knownAccounts ?? {}) as Record<string, { type?: string }>;
  const amm = new Set(Object.entries(known).filter(([, v]) => v?.type === "AMM").map(([k]) => k));
  const holders = ((o.topHolders as { address?: string; owner?: string; pct?: unknown }[] | undefined) ?? [])
    .filter((h) => !amm.has(String(h.address ?? "")) && !amm.has(String(h.owner ?? "")));
  const markets = (o.markets as { lp?: { lpLockedPct?: unknown } }[] | undefined) ?? [];
  const lps = markets.map((m) => num(m.lp?.lpLockedPct)).filter((x): x is number => x != null);
  const risks = (o.risks as { name?: unknown; level?: unknown }[] | undefined) ?? [];
  const fee = num((o.transferFee as { pct?: unknown } | undefined)?.pct);
  return {
    source: "rugcheck",
    honeypot: null,
    mintable: "mintAuthority" in o ? o.mintAuthority != null && o.mintAuthority !== "" : null,
    freezable: "freezeAuthority" in o ? o.freezeAuthority != null && o.freezeAuthority !== "" : null,
    ownerCanChange: null,
    buyTax: fee != null ? fee / 100 : null, sellTax: fee != null ? fee / 100 : null,
    holders: num(o.totalHolders),
    top10: holders.length ? Math.min(1, holders.slice(0, 10).reduce((a, h) => a + (num(h.pct) ?? 0), 0) / 100) : null,
    lpLocked: lps.length ? Math.min(1, Math.max(...lps) / 100) : null,
    dangers: risks.filter((r) => r.level === "danger").map((r) => String(r.name ?? "risico")),
  };
}

/** Hard limits (Jarne, 12 Dec): a coin with one of these is never entered, whatever the score. */
export const NEVER = { sellTax: 0.1, top10: 0.8 };

/** The reason a coin may never be entered, or null. Unknown values never block (a missing check is not a red flag). */
export function neverEnter(r: SafetyReport | null | undefined, chain: string): string | null {
  if (!r) return null;
  const why: string[] = [];
  if (r.honeypot) why.push("honeypot (verkopen kan niet)");
  if (r.sellTax != null && r.sellTax > NEVER.sellTax) why.push(`verkooptaks ${Math.round(r.sellTax * 100)}%`);
  if (chain === "solana" && r.mintable) why.push("mint-autoriteit staat nog aan");
  if (r.ownerCanChange) why.push("eigenaar kan saldi wijzigen");
  if (r.top10 != null && r.top10 > NEVER.top10) why.push(`top-10 houders hebben ${Math.round(r.top10 * 100)}%`);
  return why.length ? why.join(", ") : null;
}

/** The safety check as features known at entry (only what was found; nothing for an unreachable source). */
export function safetyFeatures(r: SafetyReport | null | undefined, chain: string): Record<string, string> {
  if (!r) return {};
  const f: Record<string, string> = {};
  const warn = Boolean(r.dangers.length || r.freezable || r.mintable || (r.buyTax ?? 0) > 0.01 || (r.sellTax ?? 0) > 0.01);
  f.veilig = neverEnter(r, chain) ? "gevaar" : warn ? "let_op" : "schoon";
  if (r.top10 != null) f.top10 = r.top10 < 0.3 ? "<30%" : r.top10 < 0.6 ? "30-60%" : r.top10 <= 0.8 ? "60-80%" : "80%+";
  if (r.lpLocked != null) f.lp = r.lpLocked >= 0.9 ? "vast" : r.lpLocked >= 0.3 ? "deels" : "los";
  if (r.holders != null) f.houders = r.holders < 100 ? "<100" : r.holders < 1000 ? "100-1000" : "1000+";
  const tax = Math.max(r.buyTax ?? 0, r.sellTax ?? 0);
  if (r.buyTax != null || r.sellTax != null) f.taks = tax < 0.01 ? "geen" : tax <= 0.1 ? "laag" : "hoog";
  return f;
}

/** Labels for the dashboard, the lessons and the model's reasons. */
export const SAFETY_DIMS: Record<string, string> = {
  veilig: "veiligheidscheck", top10: "aandeel top-10 houders", lp: "liquiditeit vast of verbrand", houders: "aantal houders", taks: "koop-/verkooptaks",
  voorloop: "koers in het uur vóór ons", voorloop6u: "koers in de 6 uur vóór ons", goedekopers: "goede wallets binnen 30 min",
};
export const SAFETY_VALUES: Record<string, string> = {
  "veilig=schoon": "veiligheidscheck schoon", "veilig=let_op": "veiligheidscheck met waarschuwingen", "veilig=gevaar": "veiligheidscheck: rode vlag",
  "top10=<30%": "top-10 houders onder 30%", "top10=30-60%": "top-10 houders 30–60%", "top10=60-80%": "top-10 houders 60–80%", "top10=80%+": "top-10 houders boven 80%",
  "lp=vast": "liquiditeit vast of verbrand", "lp=deels": "liquiditeit deels vast", "lp=los": "liquiditeit niet vast",
  "houders=<100": "minder dan 100 houders", "houders=100-1000": "100–1000 houders", "houders=1000+": "meer dan 1000 houders",
  "taks=geen": "geen taks", "taks=laag": "taks tot 10%", "taks=hoog": "taks boven 10%",
  "voorloop=gedaald": "koers daalde het uur vóór ons", "voorloop=<20%": "tot 20% gestegen het uur vóór ons", "voorloop=20-100%": "20–100% gestegen het uur vóór ons", "voorloop=100%+": "meer dan verdubbeld het uur vóór ons",
  "voorloop6u=gedaald": "koers daalde de 6 uur vóór ons", "voorloop6u=<50%": "tot 50% gestegen de 6 uur vóór ons", "voorloop6u=50-200%": "50–200% gestegen de 6 uur vóór ons", "voorloop6u=200%+": "meer dan verdrievoudigd de 6 uur vóór ons",
  "goedekopers=0": "geen goede wallet kocht binnen 30 min", "goedekopers=1": "1 goede wallet kocht binnen 30 min", "goedekopers=2+": "2 of meer goede wallets kochten binnen 30 min",
};

// ---------- late entry and confirmation (Jarne, 12 Dec, ideas 3 and 4) ----------

/** How far the price had already run before our entry (DexScreener's change over 1 and 6 hours, in percent). */
export function runUpFeatures(change1hPct: number | null | undefined, change6hPct: number | null | undefined): Record<string, string> {
  const f: Record<string, string> = {};
  if (change1hPct != null && Number.isFinite(change1hPct)) f.voorloop = change1hPct < 0 ? "gedaald" : change1hPct < 20 ? "<20%" : change1hPct < 100 ? "20-100%" : "100%+";
  if (change6hPct != null && Number.isFinite(change6hPct)) f.voorloop6u = change6hPct < 0 ? "gedaald" : change6hPct < 50 ? "<50%" : change6hPct < 200 ? "50-200%" : "200%+";
  return f;
}

export const CONFIRM_MIN = 30;

/** How many different good wallets bought the same coin in the 30 minutes up to now (this buy included when its trader is good). */
export function goodBuyers(buys: { userId: string; receivedAt: Date }[], me: { userId: string; at: Date }, good: Set<string>, minutes = CONFIRM_MIN): number {
  const from = me.at.getTime() - minutes * 60_000;
  const who = new Set(buys.filter((b) => good.has(b.userId) && b.receivedAt.getTime() >= from && b.receivedAt.getTime() <= me.at.getTime()).map((b) => b.userId));
  if (good.has(me.userId)) who.add(me.userId);
  return who.size;
}
export const confirmFeature = (n: number) => ({ goedekopers: n >= 2 ? "2+" : String(n) });
