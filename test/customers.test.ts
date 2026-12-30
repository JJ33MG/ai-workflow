// 29 Dec (Jarne: "zeker bij de eerste, zodat ik kan nakijken of dat alles correct verloopt"): one list of every customer
// with a check per step, a message for every payment, and one when a step goes wrong.
import { describe, expect, it } from "vitest";
import { type Payment, customerList, customerNews } from "../src/lib/customers.js";

const now = new Date("2026-12-29T18:00:00Z"), ago = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
const pay = (o: Partial<Payment>): Payment => ({ id: "cs_1", at: ago(1), amountCents: 900, currency: "EUR", refundedCents: null, kind: "plus", ref: null, internal: false, recorded: true, granted: true, mailedAt: ago(1), ...o });
const crash = { id: "o1", firmName: "Smith", createdAt: ago(5), paidAt: null, package: "single", status: "new", previewRequested: false, mail: { sent: true }, cases: [{ status: "new", deliveredAt: null }] };
const plot = { id: "pf_1", at: ago(5), email: "agent@land.test", package: "land", country: "US", status: "checked", mails: [{ kind: "received", event: "delivered" }, { kind: "confirm", event: "bounced" }] };
const states = (l: ReturnType<typeof customerList>) => l.map((c) => [c.business, c.paid, c.state]);

describe("customerList", () => {
  it("shows a RoamGem buyer as fine only when the payment, the access and the mail are all there", () => {
    expect(states(customerList({ payments: [pay({})], crash: [], plot: [] }, now))).toEqual([["RoamGem", true, "goed"]]);
    const lost = customerList({ payments: [pay({ granted: false, mailedAt: null })], crash: [], plot: [] }, now)[0];
    expect(lost.steps.filter((s) => s.state === "fout").map((s) => s.label)).toEqual(["Klant heeft toegang", "Bevestigingsmail verstuurd"]);
    expect(customerList({ payments: [pay({ at: ago(0.05), mailedAt: null })], crash: [], plot: [] }, now)[0].state).toBe("wacht");
  });
  it("ties a Stripe payment to its Crash Explainer or PlotFlight order, and leaves our own tests out", () => {
    const l = customerList({ payments: [pay({ id: "a", kind: null, ref: "o1", amountCents: 39000, currency: "USD" }), pay({ id: "own", internal: true })], crash: [crash], plot: [plot, { ...plot, id: "pf_t", status: "test" }] }, now);
    expect(l.map((c) => [c.key, c.paid, c.amountCents, c.state])).toEqual([["crash:o1", true, 39000, "wacht"], ["plot:pf_1", false, null, "fout"]]);
    expect(l[1].steps.find((s) => s.state === "fout")!.note).toBe("niet aangekomen");
  });
  it("counts a PlotFlight payment in euro (30 Dec: the Dutch site), but never less than the price, and no euro for Crash Explainer", () => {
    const o = { ...plot, package: "land", status: "checked", priceCents: 9900 };
    const paid = (p: object) => customerList({ payments: [pay({ id: "e", kind: null, ref: "pf_1", currency: "EUR", ...p })], crash: [], plot: [o] }, now).find((c) => c.key === "plot:pf_1")!;
    expect([paid({ amountCents: 9900 }).paid, paid({ amountCents: 9900 }).currency]).toEqual([true, "EUR"]);
    expect(paid({ amountCents: 4900 }).paid).toBe(false); expect(paid({ amountCents: 9900, currency: "CZK" }).paid).toBe(false);
    expect(customerList({ payments: [pay({ id: "c", kind: null, ref: "o1", amountCents: 39000, currency: "EUR" })], crash: [{ ...crash, priceCents: 39000 }], plot: [] }, now)[0].paid).toBe(false);
  });
  it("calls a late delivery and money without an order a fault", () => {
    const l = customerList({ payments: [pay({ id: "a", at: ago(80), kind: null, ref: "o1" }), pay({ id: "b", kind: null, ref: null })], crash: [crash], plot: [] }, now);
    expect(l.map((c) => [c.business, c.state])).toEqual([["Onbekend", "fout"], ["Crash Explainer", "fout"]]);
  });
});

describe("customerNews", () => {
  it("names the first paying customer once, the next ones without 'first', and a fault once", () => {
    const list = customerList({ payments: [pay({ id: "b", at: ago(1) }), pay({ id: "a", at: ago(9) })], crash: [], plot: [] }, now);
    const n = customerNews(list, []);
    expect(n.map((x) => [x.key, /EERSTE/.test(x.text)])).toEqual([["paid:a", true], ["paid:b", false]]);
    expect(n[0].text).toContain("€9,00");
    expect(customerNews(list, n.map((x) => x.key))).toEqual([]);
    const bad = customerList({ payments: [pay({ granted: false })], crash: [], plot: [] }, now);
    expect(customerNews(bad, ["paid:cs_1"]).map((x) => x.key)).toEqual(["fout:cs_1"]);
  });
});
