// No personal accounts (Jarne, 22 Dec: "ik ga dat ook niet met mijn eigen account doen"). A live test of "Praat met de
// CEO" advised him to post RoamGem to 10-20 friends on WhatsApp, a Facebook camper group and r/SideProject: it read the
// old to-do j-w-share. Guard: no open to-do of Jarne asks for his personal accounts, the CEO knows the rule, and a plan
// item that asks for it is only ever advice that says why not.
import { describe, expect, it } from "vitest";
import { ceoSystemPrompt, classifyPlanItem, type ClassifyCtx } from "../src/lib/ceoTalk.js";
import { FAKE_WHY, PERSONAL_WHY, personalAccountWhy } from "../src/lib/personalAccounts.js";
import { LAUNCH, launchView } from "../src/routifyLaunch.js";

const ctx: ClassifyCtx = {
  startable: new Set(["marketing:marketing_review"]),
  agents: new Set(["marketing", "mkt-roadgem"]),
  loopKpis: new Map([["mkt-roadgem", ["visits", "trips"]]]),
  today: "2026-12-23",
};
const item = (o: Partial<{ owner: string; kind: string; title: string; what: string; task: string | null }>) =>
  ({ owner: "claude", kind: "werklijst", title: "x", what: "", due: null, metric: null, task: null, ...o });

describe("personalAccountWhy", () => {
  it("catches personal networks and profiles, fake or bought accounts", () => {
    expect(personalAccountWhy("Stuur RoamGem naar 10-20 vrienden op WhatsApp")).toBe(PERSONAL_WHY);
    expect(personalAccountWhy("Connect met advocaten vanaf je eigen LinkedIn-account")).toBe(PERSONAL_WHY);
    expect(personalAccountWhy("Deel het in je eigen netwerk")).toBe(PERSONAL_WHY);
    expect(personalAccountWhy("Koop 1000 volgers voor de RoamGem-Instagram")).toBe(FAKE_WHY);
    expect(personalAccountWhy("Maak 5 nep-accounts op Reddit")).toBe(FAKE_WHY);
  });
  it("counts any posting on social platforms when Jarne would do it himself, not when the business's channel does", () => {
    expect(personalAccountWhy("Post op r/SideProject, tekst klaar in Docs", { forJarne: true })).toBe(PERSONAL_WHY);
    expect(personalAccountWhy("Plaats een bericht in een Facebook-campergroep", { forJarne: true })).toBe(PERSONAL_WHY);
    expect(personalAccountWhy("Post de reel op de RoamGem-Instagram")).toBeNull();
    expect(personalAccountWhy("Voeg een WhatsApp-deelknop toe aan de trippagina")).toBeNull();
    expect(personalAccountWhy("Stuur elk kantoor een persoonlijk bericht vanuit de Crash Explainer-mailbox")).toBeNull();
    expect(personalAccountWhy("Maak een Short over family road trips in de Alpen")).toBeNull();
    expect(personalAccountWhy("Zet INDEXNOW_KEY op Railway", { forJarne: true })).toBeNull();
    expect(personalAccountWhy("Maak een X-account @roamgem met hello@roamgem.com", { forJarne: true })).toBeNull();
  });
});

describe("Jarne's to-dos never ask for his personal accounts", () => {
  it("the old share steps are gone from his list", () => {
    const ids = LAUNCH.filter((i) => i.owner === "jarne").map((i) => i.id);
    expect(ids).not.toContain("j-w-share");
    expect(ids).not.toContain("j-testers");
  });
  it("no open step of Jarne asks him to post, message or connect from his own accounts", () => {
    const open = launchView(null, {}).items.filter((i) => i.owner === "jarne" && i.status !== "done" && !i.stopped);
    expect(open.length).toBeGreaterThan(3);
    for (const i of open) {
      expect(personalAccountWhy([i.title, i.detail ?? "", ...(i.steps ?? [])].join(" "), { forJarne: true }), i.id).toBeNull();
    }
  });
});

describe("the CEO and personal accounts", () => {
  it("turns a plan item for Jarne's personal accounts into advice that says why not", () => {
    const p = classifyPlanItem(item({ owner: "jarne", kind: "taak", title: "Post RoamGem naar 10-20 vrienden op WhatsApp, een Facebook-campergroep en r/SideProject" }), ctx);
    expect(p).toMatchObject({ kind: "advies", status: "advies" });
    expect(p.title).toMatch(/^Niet doen/);
    expect(p.note).toMatch(/persoonlijke accounts/);
    // Even when the model hands it to an agent or to Claude.
    const q = classifyPlanItem(item({ owner: "mkt-roadgem", kind: "werklijst", title: "Laat Jarne delen in zijn eigen netwerk" }), ctx);
    expect(q.status).toBe("advies");
    expect(q.note).toMatch(/persoonlijke accounts/);
    const r = classifyPlanItem(item({ title: "Koop 500 volgers voor de RoamGem-Instagram" }), ctx);
    expect(r.status).toBe("advies");
    expect(r.note).toMatch(/nep- of gekochte/);
  });
  it("keeps work on the business's own channels", () => {
    expect(classifyPlanItem(item({ title: "Post de lancering op de eigen RoamGem Facebook-pagina en Instagram" }), ctx).status).toBe("voorstel");
  });
  it("knows Jarne's hard rules for advice", () => {
    const s = ceoSystemPrompt("CTX", { today: "2026-12-23" });
    expect(s).toMatch(/persoonlijke accounts/);
    expect(s).toMatch(/nep- of gekochte/);
    expect(s).toMatch(/eigen kanalen van het bedrijf/);
    expect(s).toMatch(/€20/);
    expect(s).toMatch(/reclamebudget/);
    expect(s).toMatch(/echt geld/);
    expect(s).toMatch(/stoppen/);
  });
});
