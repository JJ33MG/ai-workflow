// Every customer in one list with a check per step (Jarne, 29 Dec: "vanaf het moment dat ik een abonnee heb … moet ik een
// melding krijgen … zeker bij de eerste, zodat ik kan nakijken of alles correct verloopt"). Pure: payments (RoamGem reads
// them from Stripe, without names or addresses) joined with our own orders. A step nobody checked is never shown as done.
import { HOUSE, HOUSE_PACKAGE, type HousePhotos, photosIn } from "./plotHouse.js";

export interface Payment { id: string; at: string; amountCents: number; currency: string; refundedCents: number | null; kind: string | null; ref: string | null; internal: boolean; recorded: boolean; granted: boolean | null; mailedAt: string | null }
export interface CrashRow { id: string; firmName: string; createdAt: Date | string; paidAt: Date | string | null; package: string; status: string; previewRequested: boolean; confirmTerms?: boolean; priceCents?: number | null; mail?: { sent: boolean; reason?: string }; cases: { status: string; deliveredAt: Date | string | null }[] }
export interface PlotRow { id: string; at: string; email: string; package: string; kit?: boolean; country: string; status: string; deliveredAt?: string; priceCents?: number | null; mailHeld?: boolean; listing?: string; house?: HousePhotos; mails?: { kind: string; event: string | null }[] }
export type StepState = "goed" | "fout" | "wacht";
export interface Step { label: string; state: StepState; note?: string }
export interface Customer { key: string; businessId: string; business: string; what: string; at: string; amountCents: number | null; currency: string; paid: boolean; steps: Step[]; state: StepState }

const H = 3_600_000;
/** The reference in a payment link can be edited by whoever opens it: a payment only counts when it covers
 *  the order's price. In US dollars; PlotFlight's links also take the same number in euro (30 Dec). */
export const covers = (p: Pick<Payment, "amountCents" | "currency">, priceCents: number | null | undefined, currencies = ["USD"]): boolean =>
  priceCents == null || (currencies.includes(p.currency.toUpperCase()) && p.amountCents >= priceCents);
export const PLOT_CURRENCIES = ["USD", "EUR"];
const TOO_LOW = "Betaald bedrag is lager dan de prijs (of in een andere munt)";
const KIND: Record<string, string> = { plus: "RoamGem Plus", trip_pass: "Trip pass", kids_book: "Kinderboekje", gift: "Cadeaubon" };
const step = (label: string, state: StepState, note?: string): Step => ({ label, state, ...(note ? { note } : {}) });
const done = (c: Omit<Customer, "state">): Customer => ({ ...c, state: c.steps.some((s) => s.state === "fout") ? "fout" : c.steps.some((s) => s.state === "wacht") ? "wacht" : "goed" });
const iso = (d: Date | string) => new Date(d).toISOString();

function roamgem(p: Payment, now: Date): Customer {
  // The webhook, the grant and the mail take seconds; ten minutes later a missing one is a real fault.
  const late = now.getTime() - Date.parse(p.at) > H / 6;
  const check = (label: string, ok: boolean) => step(label, ok ? "goed" : late ? "fout" : "wacht");
  return done({
    key: p.id, businessId: "roadgem", business: "RoamGem", what: KIND[p.kind!] ?? p.kind!, at: p.at, amountCents: p.amountCents, currency: p.currency, paid: true,
    steps: [
      step("Betaald in Stripe", "goed", p.refundedCents ? "(deels) terugbetaald" : undefined),
      check("Opgeslagen bij RoamGem", p.recorded),
      p.granted === null ? step("Toegang", "goed", "abonnement is intussen afgelopen") : check(p.kind === "gift" ? "Cadeaubon werkt" : "Klant heeft toegang", p.granted),
      check("Bevestigingsmail verstuurd", Boolean(p.mailedAt)),
    ],
  });
}

function crash(o: CrashRow, given: Payment | undefined, now: Date): Customer {
  const low = given && !o.paidAt && !covers(given, o.priceCents), pay = low ? undefined : given; // marked paid by hand = agreed
  const paidAt = pay?.at ?? (o.paidAt ? iso(o.paidAt) : null), open = o.cases.filter((c) => c.status !== "delivered" && c.status !== "cancelled").length;
  const over = paidAt && now.getTime() - Date.parse(paidAt) > 72 * H;
  // 31 Dec: the short preview form is no order: nothing to pay, one still within 24 hours.
  const still = o.previewRequested && o.confirmTerms === false, lateStill = open && now.getTime() - new Date(o.createdAt).getTime() > 24 * H;
  return done({
    key: `crash:${o.id}`, businessId: "crash-explainer", business: "Crash Explainer", what: `${o.firmName}, ${o.previewRequested ? "gratis voorbeeld" : o.package}`, at: iso(o.createdAt), amountCents: given?.amountCents ?? null, currency: given?.currency ?? "USD", paid: Boolean(paidAt),
    steps: [
      step(still ? "Aanvraag binnen" : "Bestelling binnen", "goed"),
      o.mail ? step("Bevestigingsmail verstuurd", o.mail.sent ? "goed" : "fout", o.mail.sent ? undefined : o.mail.reason) : step("Bevestigingsmail verstuurd", "wacht", "niet bijgehouden voor deze bestelling"),
      ...(still && !paidAt ? [step("Gratis beeld verstuurd (binnen 24 uur)", !open && o.cases.length ? "goed" : lateStill ? "fout" : "wacht", lateStill ? "te laat" : undefined)] : [
      low ? step(TOO_LOW, "fout") : step("Betaald", paidAt ? "goed" : "wacht"),
      step("Animatie geleverd (binnen 72 uur na betaling)", !open && o.cases.length ? "goed" : over ? "fout" : "wacht", open && over ? "te laat" : undefined)]),
    ],
  });
}

function plot(o: PlotRow, given: Payment | undefined, now: Date): Customer {
  const low = given && !["paid", "delivered"].includes(o.status) && !covers(given, o.priceCents, PLOT_CURRENCIES), pay = low ? undefined : given;
  const free = o.package === "preview", mail = (kind: string, label: string): Step => {
    const e = o.mails?.filter((m) => m.kind === kind).at(-1);
    if (!e && o.mailHeld) return step(label, "wacht", "niet automatisch gemaild: te veel aanvragen in 24 uur");
    if (!e) return step(label, now.getTime() - Date.parse(o.at) > H && kind === "received" ? "fout" : "wacht");
    return /bounced|complained|failed|suppressed/.test(e.event ?? "") ? step(label, "fout", "niet aangekomen") : step(label, "goed", e.event === "delivered" ? "aangekomen" : "verstuurd, aankomst nog niet bevestigd");
  };
  const paid = Boolean(pay) || o.status === "paid" || (!free && o.status === "delivered");
  const house = o.package === HOUSE_PACKAGE, hours = house ? HOUSE.hours : 24;
  const over = now.getTime() - Date.parse(pay?.at ?? o.at) > hours * H && (free || Boolean(pay));
  return done({
    key: `plot:${o.id}`, businessId: "plotflight", business: "PlotFlight", what: `${free ? "gratis voorproefje" : `${o.package}${o.kit ? " met kit" : ""}`}, ${o.country}`, at: o.at, amountCents: given?.amountCents ?? null, currency: given?.currency ?? "USD", paid,
    steps: [
      step("Aanvraag binnen", "goed"), mail("received", "Bevestigingsmail"),
      // The house film starts from the customer's own photos: without them there is no payment link.
      ...(house ? [["checked", "paid", "delivered"].includes(o.status) || photosIn(o) ? step("Foto's binnen", "goed") : step("Foto's binnen", "wacht", "de klant heeft een link om ze te sturen")] : []),
      ...(free ? [] : [mail("confirm", "Mail met de betaallink"), low ? step(TOO_LOW, "fout") : step("Betaald", paid ? "goed" : "wacht")]),
      step(free ? "Voorproefje geleverd (binnen 24 uur)" : `${house ? "Film" : "Video"} geleverd (binnen ${hours} uur na betaling)`, o.status === "delivered" ? "goed" : o.status === "refused" ? "goed" : over ? "fout" : "wacht", o.status === "refused" ? "geweigerd, klant is verwittigd" : over && o.status !== "delivered" ? "te laat" : undefined),
    ],
  });
}

/** Newest first; our own tests and team payments are left out. */
export function customerList(i: { payments: Payment[]; crash: CrashRow[]; plot: PlotRow[] }, now: Date): Customer[] {
  const real = i.payments.filter((p) => !p.internal), byRef = new Map([...real].filter((p) => p.ref).sort((a, b) => a.amountCents - b.amountCents).map((p) => [p.ref!, p]));
  const crashRows = i.crash.filter((o) => o.status !== "cancelled"), plotRows = i.plot.filter((o) => o.status !== "test" && !/@(example|plotflight)\.com$/i.test(o.email));
  const refs = new Set([...i.crash.map((o) => o.id), ...i.plot.map((o) => o.id)]);
  return [
    ...real.filter((p) => p.kind).map((p) => roamgem(p, now)),
    ...crashRows.map((o) => crash(o, byRef.get(o.id), now)),
    ...plotRows.map((o) => plot(o, byRef.get(o.id), now)),
    // Money without an order is the one thing nobody would look for.
    ...real.filter((p) => !p.kind && !(p.ref && refs.has(p.ref))).map((p) => done({ key: p.id, businessId: "", business: "Onbekend", what: "betaling zonder bestelling", at: p.at, amountCents: p.amountCents, currency: p.currency, paid: true, steps: [step("Betaald in Stripe", "goed"), step("Bestelling gevonden", "fout", "zoek de klant op in Stripe")] })),
  ].sort((a, b) => b.at.localeCompare(a.at));
}

const eur = (c: Customer) => (c.amountCents == null ? "" : `, ${c.currency === "EUR" ? "€" : c.currency === "USD" ? "$" : `${c.currency} `}${(c.amountCents / 100).toFixed(2).replace(".", ",")}`);
/** What Jarne has to hear now: every new payment (the first of a business said so), and once per customer that a step went wrong. */
export function customerNews(list: Customer[], told: string[]): { key: string; text: string }[] {
  const out: { key: string; text: string }[] = [], known = new Set(told);
  for (const c of [...list].reverse()) {
    const first = !list.some((x) => x.businessId === c.businessId && x.paid && (x.at < c.at || known.has(`paid:${x.key}`)) && x.key !== c.key);
    const checks = c.steps.map((s) => `${s.state === "goed" ? "✓" : s.state === "fout" ? "✗" : "…"} ${s.label}`).join("\n");
    if (c.paid && !known.has(`paid:${c.key}`)) out.push({ key: `paid:${c.key}`, text: `💶 ${first ? "EERSTE betalende klant" : "Nieuwe betaling"} bij ${c.business}: ${c.what}${eur(c)}\n${checks}` });
    if (c.state === "fout" && !known.has(`fout:${c.key}`)) out.push({ key: `fout:${c.key}`, text: `⚠️ Klant bij ${c.business} (${c.what}): er gaat iets mis\n${checks}\nClaude kijkt het na; zie Vandaag, blok Klanten.` });
  }
  return out;
}
