import { expect, it } from "vitest";
import { fundsOf, research } from "../src/agents/wealth.js";
import { EXPECTED, MODELS, modelView } from "../src/lib/wealthMixes.js";
const { h, r } = research(), views = MODELS.map((m) => modelView(m, h, fundsOf(r.facts))), by = (id: string) => views.find((v) => v.id === id)!;
it("every example adds up to 100% and uses only parts with an assumption", () => { for (const m of MODELS) { expect(Object.values(m.weights).reduce((a, b) => a + b, 0)).toBe(100); for (const k of Object.keys(m.weights)) expect(EXPECTED[k]).toBeDefined(); } });
it("bitcoin's past gains never lift a mix above the same mix without it", () => { expect(by("G").score!.score!).toBeLessThan(by("etf2").score!.score!); expect(by("offensief").score!.score!).toBeLessThan(by("evenwicht").score!.score!); });
it("sees through the funds: three that hold the same are warned about, one world fund is not", () => { expect(by("dubbel").flags.length).toBeGreaterThan(0); expect(by("etf1").flags).toEqual([]); });
it("gives no past to a mix that has no honest one", () => { expect(by("B").past).toEqual({ long: null, short: null }); expect(by("B").score).toBeNull(); });
