// The database side of lib/customers.ts: reads the payments through RoamGem (it holds the Stripe key), marks orders paid,
// books the money as a sale and tells Jarne at once. Runs after every RoamGem sync (10 minutes) and right after a payment.
import { config } from "./config.js";
import { db, getSetting, setSetting, updateSetting } from "./db.js";
import { type RoutifyConfig, isRoutifyConfigured } from "./integrations/routify.js";
import { loadSettings, packageById, setOrderPaid } from "./lib/crashExplainer.js";
import { priceCentsOf } from "./lib/plotflight.js";
import { type CrashRow, type Payment, type PlotRow, PLOT_CURRENCIES, covers, customerList, customerNews } from "./lib/customers.js";
import { type EuroState, addEuroPrices, plotPayments, stripeCall } from "./lib/plotflightStripe.js";
import { ORDERS_KEY, type StoredOrder, plotSettings } from "./plotflightHost.js";

const PAY_KEY = "customers.payments", TOLD_KEY = "customers.told";
export const CRASH_MAILS_KEY = "crash.orderMails";
/** PlotFlight's own Stripe account (30 Dec): its payments, the euro amounts on its links, and what went wrong last. */
export const PLOT_STRIPE_KEY = "plotflight.stripe";
export interface PlotStripe { at: string | null; payments: Payment[]; euro: EuroState | null; error: string | null }
async function syncPlotflight(now: Date, key: string | undefined, fetchImpl?: typeof fetch) {
  if (!key) return;
  const call = stripeCall(key, fetchImpl), old = await getSetting<PlotStripe>(PLOT_STRIPE_KEY), next: PlotStripe = { at: old?.at ?? null, payments: old?.payments ?? [], euro: old?.euro ?? null, error: null };
  // Each on its own: a missing right for one never stops the other. The last good list stays.
  const errors: string[] = [];
  try { next.payments = await plotPayments(call, now); next.at = now.toISOString(); } catch (err) { errors.push(`betalingen: ${(err as Error).message}`); }
  try {
    const { payLinks } = await plotSettings();
    if (!next.euro || next.euro.todo.length || Object.keys(payLinks).some((k) => !next.euro!.ok.includes(k))) next.euro = await addEuroPrices(call, payLinks, now);
  } catch (err) { errors.push(`europrijzen: ${(err as Error).message}`); }
  next.error = errors.join("; ").slice(0, 400) || null;
  await setSetting(PLOT_STRIPE_KEY, next);
}
interface Stored { at: string | null; payments: Payment[]; links: string[] | null; error: string | null }

async function rows() {
  const [own, stored, crash, plot, mails, prices] = await Promise.all([
    getSetting<PlotStripe>(PLOT_STRIPE_KEY), getSetting<Stored>(PAY_KEY), db.crashOrder.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { cases: { select: { status: true, deliveredAt: true } } } }),
    getSetting<StoredOrder[]>(ORDERS_KEY), getSetting<Record<string, { sent: boolean; reason?: string }>>(CRASH_MAILS_KEY), loadSettings(),
  ]);
  const payments = [...(stored?.payments ?? []), ...(own?.payments ?? [])];
  return { own, stored, input: { payments, crash: crash.map((o): CrashRow => ({ ...o, mail: mails?.[o.id], priceCents: packageById(prices, o.package)?.priceUsdCents })), plot: (plot ?? []).map((o): PlotRow => ({ ...o, priceCents: priceCentsOf(o) })) } };
}

export async function syncCustomers(o: { send: (text: string) => Promise<void>; now?: Date; c?: RoutifyConfig; fetchImpl?: typeof fetch; plotKey?: string }) {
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
  await syncPlotflight(now, o.plotKey ?? process.env.PLOTFLIGHT_STRIPE_KEY, o.fetchImpl);
  const { stored, input } = await rows();
  for (const p of input.payments.filter((x) => !x.internal)) {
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
  const { own, stored, input } = await rows();
  return { plotflight: own ? { readAt: own.at, euro: own.euro, error: own.error } : null, customers: customerList(input, now).slice(0, 50), readAt: stored?.at ?? null, error: stored?.error ?? null, links: stored?.links ?? null };
}
