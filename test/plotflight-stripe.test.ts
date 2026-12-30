import { describe, expect, it } from "vitest";
import { addEuroPrices, plotPayments, stripeCall } from "../src/lib/plotflightStripe.js";

const fake = (cents: number, keeps = true, currency = "usd") => {
  const price = { id: "p", currency, unit_amount: cents, currency_options: {} as Record<string, { unit_amount: number }> }, posts: Record<string, string>[] = [];
  const call = async (path: string, post?: Record<string, string>) => {
    if (post) { posts.push(post); if (keeps) price.currency_options.eur = { unit_amount: Number(post["currency_options[eur][unit_amount]"]) }; return {}; }
    return { data: path.includes("line_items") ? [{ quantity: 1, price }] : [{ id: "l", url: "https://buy.stripe.com/a" }] };
  };
  return { call, posts };
};
describe("PlotFlight's own Stripe account", () => {
  it("knows the price of every link, the kit links too", async () => {
    for (const [name, cents] of [["home", 4900], ["home_kit", 7800], ["land", 9900], ["land_kit", 12800], ["bundle10", 39000], ["bundle25", 79000], ["plan5", 14900], ["home_inside", 14900]] as const) {
      const f = fake(cents); expect((await addEuroPrices(f.call, { [name]: "https://buy.stripe.com/a" })).ok, name).toEqual([name]); expect(f.posts).toEqual([{ "currency_options[eur][unit_amount]": String(cents) }]);
    }
  });
  it("never touches a link with another price or currency, and is only ok when Stripe kept the amount", async () => {
    for (const f of [fake(5000), fake(9900, true, "eur")]) { const r = await addEuroPrices(f.call, { land: "https://buy.stripe.com/a", home: "https://buy.stripe.com/other" }); expect([r.ok, r.todo.length, f.posts]).toEqual([[], 2, []]); }
    expect((await addEuroPrices(fake(9900, false).call, { land: "https://buy.stripe.com/a" })).todo[0]).toContain("eurobedrag");
  });
  it("keeps only paid checkouts, without personal data, and test payments apart", async () => {
    const s = { created: 1_800_000_000, livemode: true, payment_status: "paid", amount_total: 9900, currency: "eur", client_reference_id: "pf_1", customer_details: { email: "a@b.test" } };
    const l = await plotPayments(async () => ({ data: [{ ...s, id: "a" }, { ...s, id: "b", payment_status: "unpaid" }, { ...s, id: "c", livemode: false, client_reference_id: "<b>" }] }));
    expect(l.map((p) => [p.id, p.currency, p.ref, p.internal])).toEqual([["a", "EUR", "pf_1", false], ["c", "EUR", null, true]]); expect(JSON.stringify(l)).not.toContain("@");
  });
  it("a refusal names the missing right, never the key", async () => {
    const call = stripeCall("rk_live_abc", (async () => new Response(JSON.stringify({ error: { message: "The provided key 'rk_live_ab***bc' does not have the required permissions: rak_price_write" } }), { status: 403 })) as never);
    await expect(call("prices/x", {})).rejects.toThrow(/^Stripe HTTP 403: The provided key '\(sleutel\)' does not have/);
  });
});
