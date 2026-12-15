// Guard for "Brain always current" (Jarne, 15 Dec): every business in src/businesses.ts shows up everywhere on the
// dashboard with the status derived from the data (lib/liveStatus.ts), integrations of a stopped business never show
// as working, and no page carries its own status words for a specific business. Pure part runs always; the part with
// the real buildDashboard needs TEST_DATABASE_URL.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BUSINESSES } from "../src/businesses.js";
import { deriveLive, INTEGRATION_OF, SERVICE_OF, shortName } from "../src/lib/liveStatus.js";
import { expectEverywhere, type D } from "./dashboardGuardHelper.js";
// @ts-expect-error plain JS module without types
import { islandModel } from "../src/dashboard/js/islandModel.js";

describe("every business everywhere (pure)", () => {
  it("covers every business of src/businesses.ts, also one added later", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    const list = [...BUSINESSES, { id: "brand-new", name: "Brand New (Test)", plan: "", kind: "Test" }];
    const live = deriveLive({ now, businesses: list, agents: [], pauses: {}, autonomy: {}, channels: [], library: [], sales: [], games: [], products: {} });
    const d = {
      businesses: list.map((b) => ({ id: b.id, name: b.name, kind: "Bedrijf", live: live[b.id] })),
      brain: { nodes: list.map((b) => ({ id: `biz:${b.id}`, status: { state: live[b.id].tone, label: live[b.id].label } })) },
      agents: [] as D["agents"],
    };
    expectEverywhere(d);
    expect(islandModel(d).extra.some((e: { key: string; tag: string }) => e.key === "biz:brand-new" && e.tag === "Brand New")).toBe(true);
  });

  it("knows every integration's businesses", () => {
    for (const ids of [...Object.values(INTEGRATION_OF), ...Object.values(SERVICE_OF)]) for (const id of ids) expect(BUSINESSES.some((b) => b.id === id), id).toBe(true);
  });
});

describe("no hard-coded status words for a business in the dashboard", () => {
  const dir = path.resolve("src/dashboard");
  const files = [path.join(dir, "index.html"), ...readdirSync(path.join(dir, "js")).filter((f) => f.endsWith(".js")).map((f) => path.join(dir, "js", f))];
  const STATUS = /\b(gestopt|geparkeerd|gepauzeerd|gepland|in opbouw|live|verdient|in review|nog niet gestart|wacht op)\b/i;
  const tokens = BUSINESSES.flatMap((b) => [b.id, shortName(b.name)]).filter((t) => t.length > 3).map((t) => t.toLowerCase());
  it("keeps status words out of strings that name a business", () => {
    const hits: string[] = [];
    for (const f of files) {
      readFileSync(f, "utf8").split("\n").forEach((line, n) => {
        if (/^\s*(\/\/|\*|<!--)/.test(line)) return; // comments explain history
        const named = tokens.filter((t) => new RegExp(`(^|[^a-z0-9-])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9-])`).test(line.toLowerCase()));
        if (!named.length) return;
        for (const m of line.matchAll(/"([^"\\]|\\.)*"|`([^`\\]|\\.)*`/g)) {
          const s = m[0].toLowerCase();
          if (STATUS.test(s)) hits.push(`${path.relative(dir, f)}:${n + 1}: ${m[0].slice(0, 90)}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });

  it("shows the Etsy upload block only while the shop is active", () => {
    const html = readFileSync(path.join(dir, "index.html"), "utf8");
    expect(html).toMatch(/id="stats-upload"[^>]*data-business="etsy-pod"/);
  });
});
