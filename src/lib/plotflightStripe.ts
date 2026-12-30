// PlotFlight's own Stripe account (30 Dec: it is another account than RoamGem's, so RoamGem's key sees neither its payment links
// nor its payments). With PLOTFLIGHT_STRIPE_KEY, a restricted key (Prices write, Payment Links read, Checkout Sessions read),
// the Brain (1) puts the same number in euro on every payment link's price (Jarne, 30 Dec: "dingen ook in euro … zonder dat ik
// alles weer in Stripe moet toevoegen"; Stripe shows it to a buyer in the euro area) and (2) reads the paid checkouts.
import type { Payment } from "./customers.js";
import { type PayLinks, priceCentsOf } from "./plotflight.js";

export type StripeCall = (path: string, post?: Record<string, string>) => Promise<unknown>;
interface Price { id: string; currency: string; unit_amount: number | null; tax_behavior?: string | null; currency_options?: Record<string, { unit_amount: number | null } | undefined> }
interface Item { quantity: number | null; price: Price | null }
interface Session { id: string; created: number; livemode: boolean; payment_status: string; amount_total: number | null; currency: string | null; client_reference_id: string | null }

export const stripeCall = (key: string, fetchImpl: typeof fetch = fetch): StripeCall => async (path, post) => {
  const res = await fetchImpl("https://api.stripe.com/v1/" + path, {
    method: post ? "POST" : "GET", signal: AbortSignal.timeout(20_000),
    headers: { Authorization: "Bearer " + key, "Stripe-Version": "2025-03-31.basil", ...(post ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    ...(post ? { body: new URLSearchParams(post).toString() } : {}),
  });
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  // Stripe names the missing permission here; a key never belongs in a log, not even its masked end.
  if (!res.ok) throw new Error(`Stripe HTTP ${res.status}: ${String(body.error?.message ?? "").replace(/\b[rs]k_[\w*]+/g, "(sleutel)").slice(0, 200)}`);
  return body;
};

export interface EuroState { at: string; ok: string[]; todo: string[] }

/** Adds the missing euro amounts, then reads every link again: `ok` = the euro total is really there. A link that costs
 *  something else in dollars than our own price is never touched. */
export async function addEuroPrices(call: StripeCall, links: PayLinks, now = new Date()): Promise<EuroState> {
  const all = ((await call("payment_links?active=true&limit=100")) as { data: { id: string; url: string }[] }).data;
  const items = async (id: string) => ((await call(`payment_links/${id}/line_items?limit=20&expand[]=data.price.currency_options`)) as { data: Item[] }).data;
  const total = (list: Item[], of: (p: Price) => number | null | undefined) => list.reduce((sum, i) => sum + ((i.price && of(i.price)) || NaN) * (i.quantity ?? 1), 0);
  const ok: string[] = [], todo: string[] = [];
  for (const [name, url] of Object.entries(links)) {
    const cents = priceCentsOf({ package: name.replace(/_kit$/, ""), kit: name.endsWith("_kit") }), link = all.find((l) => l.url === url);
    if (!link || !cents) { todo.push(`${name}: staat niet in dit Stripe-account`); continue; }
    const before = await items(link.id);
    if (before.some((i) => i.price?.currency !== "usd") || total(before, (p) => p.unit_amount) !== cents) { todo.push(`${name}: andere dollarprijs dan de onze`); continue; }
    for (const { price } of before) {
      if (!price || price.currency_options?.eur) continue;
      const tax: Record<string, string> = price.tax_behavior && price.tax_behavior !== "unspecified" ? { "currency_options[eur][tax_behavior]": price.tax_behavior } : {};
      await call(`prices/${price.id}`, { "currency_options[eur][unit_amount]": String(price.unit_amount), ...tax });
    }
    const euro = total(await items(link.id), (p) => p.currency_options?.eur?.unit_amount);
    if (euro === cents) ok.push(name); else todo.push(`${name}: eurobedrag klopt niet`);
  }
  return { at: now.toISOString(), ok, todo };
}

/** The paid checkouts of 90 days, in the shape of RoamGem's list. Never a name or address. */
export async function plotPayments(call: StripeCall, now = new Date()): Promise<Payment[]> {
  const since = Math.floor(now.getTime() / 1000) - 90 * 86_400;
  const list = ((await call(`checkout/sessions?status=complete&limit=100&created[gte]=${since}`)) as { data: Session[] }).data;
  return list.filter((s) => s.payment_status === "paid").map((s) => ({
    id: s.id, at: new Date(s.created * 1000).toISOString(), amountCents: s.amount_total ?? 0, currency: (s.currency ?? "usd").toUpperCase(), refundedCents: null,
    kind: null, ref: /^[\w-]{1,64}$/.test(s.client_reference_id ?? "") ? s.client_reference_id : null, internal: !s.livemode, recorded: true, granted: null, mailedAt: null,
  }));
}
