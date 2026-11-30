// Hyperliquid order maths (30 Nov): prices with at most 5 significant figures and 6 - szDecimals decimals, sizes
// rounded down to szDecimals, an IOC price a little through the mid so it fills, and Hyperliquid's $10 minimum.
import { describe, expect, it } from "vitest";
import { HL_MIN_USD, hlGate, iocPrice, orderSize, roundPx } from "../src/lib/hlOrders.js";

describe("Hyperliquid orders", () => {
  it("rounds prices to 5 significant figures and the allowed decimals", () => {
    expect(roundPx(95123.456, 5)).toBe("95123");
    expect(roundPx(3456.789, 4)).toBe("3456.8");
    expect(roundPx(0.0123456, 0)).toBe("0.012346");
    expect(roundPx(1.234567, 2)).toBe("1.2346");
  });
  it("crosses the mid by 1% so an IOC order fills", () => {
    expect(iocPrice(100, true, 2)).toBe("101");
    expect(iocPrice(100, false, 2)).toBe("99");
  });
  it("sizes the order in coins, rounded down, and refuses below Hyperliquid's $10 minimum", () => {
    expect(orderSize(16, 95000, 5)).toBe("0.00016");
    expect(orderSize(16, 3000, 4)).toBe("0.0053");
    expect(() => orderSize(HL_MIN_USD - 1, 100, 2)).toThrow(/\$10/);
  });
  it("opens only when live is on, under every limit", () => {
    const ok = { on: true, open: 0, dayLossEur: 0, dayLimitEur: 18, equityEur: 100, stakeEur: 15 };
    expect(hlGate(ok)).toBeNull();
    expect(hlGate({ ...ok, on: false })).toBe("live staat uit");
    expect(hlGate({ ...ok, open: 4 })).toBe("al 4 open trades");
    expect(hlGate({ ...ok, dayLossEur: 18 })).toMatch(/daglimiet/);
    expect(hlGate({ ...ok, equityEur: 18 })).toMatch(/account onder/);
  });
});
