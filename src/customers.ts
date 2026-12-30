// The database side of lib/customers.ts: reads the payments through RoamGem (it holds the Stripe key), marks orders paid,
// books the money as a sale and tells Jarne at once. Runs after every RoamGem sync (10 minutes) and right after a payment.
import { config } from "./config.js";
import { db, getSetting, setSetting, updateSetting } from "./db.js";
import { type RoutifyConfig, isRoutifyConfigured } from "./integrations/routify.js";
import { loadSettings, packageById, setOrderPaid } from "./lib/crashExplainer.js";
import { priceCentsOf } from "./lib/plotflight.js";
import { type CrashRow, type Payment, type PlotRow, PLOT_CURRENCIES, covers, customerList, customerNews } from "./lib/customers.js";
import { ORDERS_KEY, type StoredOrder } from "./plotflightHost.js";

const PAY_KEY = "customers.payments", TOLD_KEY = "customers.told";
export const CRASH_MAILS_KEY = "crash.orderMails";
interface Stored { at: string | null; payments: Payment[]; links: string[] | null; error: string | null }

async function rows() {
  const [stored, crash, plot, mails, prices] = await Promise.all([
    getSetting<Stored>(PAY_KEY), db.crashOrder.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { cases: { select: { status: true, deliveredAt: true } } } }),
    getSetting<StoredOrder[]>(ORDERS_KEY), getSetting<Record<string, { sent: boolean; reason?: string }>>(CRASH_MAILS_KEY), loadSettings(),
  ]);
  return { stored, input: { payments: stored?.payments ?? [], crash: crash.map((o): CrashRow => ({ ...o, mail: mails?.[o.id], priceCents: packageById(prices, o.package)?.priceUsdCents })), plot: (plot ?? []).map((o): PlotRow => ({ ...o, priceCents: priceCentsOf(o) })) } };
}

export async function syncCustomers(o: { send: (text: string) => Promise<void>; now?: Date; c?: RoutifyConfig; fetchImpl?: typeof fetch }) {
  const c = o.c ?? config.routify, now = o.now ?? new Date();
  if (!isRoutifyConfigured(c)) return { skipped: "RoamGem is niet ingesteld" };
  try {
    const res = await (o.fetchImpl ?? fetch)(`${c.url.replace(/\/+$/, "")}/api/stats/payments`, { headers: { "x-stats-token": c.statsToken }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const b = (await res.json()) as { at: string; payments: Payment[]; links: string[] | null };
    if (!Array.isArray(b.payments)) throw new Error("onverwacht antwoord");
    await setSetting(PAY_KEY, { at: b.at, payments: b.payments, links: b.links, error: null } satisfies Stored);
  } catch (err) {
    // The last good list stays, and the block says that it is old.
    const error = (err as Error).message.slice(0, 200);
    await updateSetting<Stored>(PAY_KEY, (cur) => ({ ...(cur ?? { at: null, payments: [], links: null }), error }));
  }
  const { stored, input } = await rows();
  for (const p of (stored?.payments ?? []).filter((x) => !x.internal)) {
    const crash = p.ref ? input.crash.find((x) => x.id === p.ref) : undefined, plot = p.ref ? input.plot.find((x) => x.id === p.ref) : undefined;
    if (crash && !crash.paidAt && covers(p, crash.priceCents)) await setOrderPaid(crash.id, true, new Date(p.at));
    if (plot && ["new", "checked"].includes(plot.status) && covers(p, plot.priceCents, PLOT_CURRENCIES)) await updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => (cur ?? []).map((x) => (x.id === plot.id && ["new", "checked"].includes(x.status) ? { ...x, status: "paid" } : x)));
    // A subscription's later months are not checkouts and are not booked here.
    const agentId = p.kind ? "routify" : crash ? "crash-explainer" : plot ? "plotflight" : null, amountCents = p.amountCents - (p.refundedCents ?? 0);
    if (agentId && p.amountCents > 0) await db.sale.upsert({ where: { source_externalId: { source: "stripe", externalId: p.id } }, create: { agentId, source: "stripe", externalId: p.id, amountCents, currency: p.currency, occurredAt: new Date(p.at) }, update: { amountCents } });
  }
  const list = customerList((await rows()).input, now), told = (await getSetting<string[]>(TOLD_KEY)) ?? [];
  let sent = 0;
  for (const n of customerNews(list, told)) {
    await o.send(n.text);   // a failed message is tried again next round: it is only then not marked as told
    await updateSetting<string[]>(TOLD_KEY, (cur) => [...(cur ?? []), n.key].slice(-1000));
    sent++;
  }
  return { customers: list.length, sent, error: stored?.error ?? null };
}

export async function customersView(now = new Date()) {
  const { stored, input } = await rows();
  return { customers: customerList(input, now).slice(0, 50), readAt: stored?.at ?? null, error: stored?.error ?? null, links: stored?.links ?? null };
}
