// 24 Dec (Jarne, on the marketing chat: "deze kosten kloppen toch niet"): two fixes.
// 1. Meta ad spend is a RoamGem cost: one Cost row per day (category "meta_ads"), kept in step with the ads watcher.
// 2. The chat model gets money as euro text, never raw cents (it read 287 cents as "€287").

export const META_ADS_CATEGORY = "meta_ads";
export const adSpendNote = (day: string) => `Meta Ads RoamGem ${day}`;

/** The watcher's days → one cent amount per day that had spend. */
export function adSpendRows(days: { date: string; spendEur: number }[]): { day: string; cents: number }[] {
  return days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date) && d.spendEur > 0).map((d) => ({ day: d.date, cents: Math.round(d.spendEur * 100) }));
}

type CostDb = {
  cost: {
    findFirst(a: { where: { category: string; note: string } }): Promise<{ id: string } | null>;
    update(a: { where: { id: string }; data: Record<string, unknown> }): Promise<unknown>;
    create(a: { data: Record<string, unknown> }): Promise<unknown>;
  };
};

/** Upsert one row per day (safe to re-run every refresh). */
export async function syncAdSpendCosts(db: CostDb, days: { date: string; spendEur: number }[]): Promise<number> {
  let n = 0;
  for (const r of adSpendRows(days)) {
    const note = adSpendNote(r.day);
    const existing = await db.cost.findFirst({ where: { category: META_ADS_CATEGORY, note } });
    if (existing) await db.cost.update({ where: { id: existing.id }, data: { amountCents: r.cents, currency: "EUR", businessId: "roadgem" } });
    else await db.cost.create({ data: { agentId: "routify", businessId: "roadgem", category: META_ADS_CATEGORY, amountCents: r.cents, currency: "EUR", note, occurredAt: new Date(`${r.day}T12:00:00Z`) } });
    n++;
  }
  return n;
}

const MONEY_KEY = /^(revenue|costs?|profit|net|goal|overhead|apiSpent|apiCap|amount|price|spent|budget)(Today|Month|Week|Cents)?$|Cents$|^costsByCategory$/;
const euro = (cents: number) => `${cents < 0 ? "-" : ""}€${(Math.abs(cents) / 100).toFixed(2).replace(".", ",")}`;

/** A deep copy where every cent field (costsMonth, revenueToday, …Cents, costsByCategory values) is euro text. */
export function eurosForModel(v: unknown, inMoney = false): unknown {
  if (Array.isArray(v)) return v.map((x) => eurosForModel(x, inMoney));
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      const money = inMoney || MONEY_KEY.test(k);
      out[k] = typeof x === "number" && money ? euro(x) : eurosForModel(x, k === "costsByCategory");
    }
    return out;
  }
  return v;
}
