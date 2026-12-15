// The guard of dashboard-guard.test.ts on the real dashboard data (buildDashboard with the test database).
import { describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("every business everywhere (database, the real dashboard data)", async () => {
  const { db } = await import("../src/db.js");
  const { BUSINESSES } = await import("../src/businesses.js");
  const { INTEGRATION_OF, SERVICE_OF, retiredService } = await import("../src/lib/liveStatus.js");
  const { expectEverywhere } = await import("./dashboardGuardHelper.js");
  type D = Parameters<typeof expectEverywhere>[0];
  const { syncAgents } = await import("../src/agents/index.js");
  const { buildDashboard } = await import("../src/dashboard.js");

  it("shows every business, agent and integration with the derived status", async () => {
    await syncAgents();
    await db.setting.upsert({ where: { key: "social.paused" }, create: { key: "social.paused", value: { "black-box-files:youtube": "Jarne 12 dec: stil" } }, update: { value: { "black-box-files:youtube": "Jarne 12 dec: stil" } } });
    try {
      const d = await buildDashboard();
      expectEverywhere(d as unknown as D);
      const by = Object.fromEntries(d.businesses.map((b) => [b.id, b]));
      expect(by["black-box-files"].live).toMatchObject({ state: "paused", closed: "Gepauzeerd" });
      expect(by["black-box-files"].stage).toBe("paused");
      expect(by.ebay.live).toMatchObject({ state: "stopped", closed: "Gesloten" });
      // integrations that only serve a stopped business never show as working
      for (const c of d.checks) {
        const ids = INTEGRATION_OF[c.id];
        if (ids && ids.every((id) => BUSINESSES.find((b) => b.id === id)?.status)) expect(c.status, c.id).toBe("off");
      }
      for (const id of Object.keys(SERVICE_OF)) {
        if (retiredService(id, BUSINESSES)) expect(d.brain.nodes.find((n) => n.id === id)?.status, id).toMatchObject({ state: "off", label: "Niet nodig" });
      }
      expect(d.agents.find((a) => a.id === "scout")?.name).toBe("Ideeënlab (Scout)");
      expect(d.brain.nodes.find((n) => n.id === "agent:scout")?.label).toBe("Ideeënlab (Scout)");
    } finally {
      await db.setting.deleteMany({ where: { key: "social.paused" } });
    }
  });
});
