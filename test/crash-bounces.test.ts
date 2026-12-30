// Crash Explainer bounces (Jarne, 22 Dec: "niet elke keer stilvallen"): which bounce means what, when the brake really
// pulls, which pauses may lift themselves, and which addresses go first. Real provider texts from our own bounces.
import { describe, expect, it } from "vitest";
import { autoResumable, bounceBuckets, classifyBounce, globalAutoResumable, globalPauseReason, holdForHost, hostBounceRate, matchRank, pauseCheck, sendRisk, sourceKind } from "../src/lib/crashBounces.js";

describe("classifyBounce: address does not exist vs refused by policy", () => {
  it("our real bounces of 16-22 Dec", () => {
    expect(classifyBounce("5.4.1 smtp; 550 5.4.1 Recipient address rejected: Access denied. [BN1PEPF0000468D.namprd05.prod.outlook.com]")).toBe("address");   // M365 DBEB
    expect(classifyBounce("5.1.10 smtp; 550 5.1.10 RESOLVER.ADR.RecipientNotFound; Recipient not found by SMTP address lookup")).toBe("address");
    expect(classifyBounce("5.7.1 smtp; 550 5.7.1 User email address is marked as invalid.")).toBe("address");
    expect(classifyBounce("5.7.1 smtp; 554 5.7.1 [HM07] Message rejected due to local policy. Please visit https://support.apple.com/en-us/HT204137")).toBe("policy");
    expect(classifyBounce("5.1.1 smtp; 550 5.1.1 The email account that you tried to reach does not exist.")).toBe("address");
  });
  it("spam and reputation blocks are policy; an unknown text counts as address (cautious)", () => {
    expect(classifyBounce("5.7.1 Service unavailable, Client host blocked using Spamhaus")).toBe("policy");
    expect(classifyBounce("550 5.7.606 Access denied, banned sending IP")).toBe("policy");
    expect(classifyBounce("554 [CS01] Message rejected due to local policy")).toBe("policy");
    expect(classifyBounce("")).toBe("address");
    expect(classifyBounce(null)).toBe("address");
  });
});

describe("pause rule (22 Dec)", () => {
  const z = { sent7d: 0, hard7d: 0, soft7d: 0, complaints24h: 0, errors24h: 0, hard24h: 0, policy48h: 0, policy7d: 0 };
  it("the four pauses of 16-22 Dec would not have happened", () => {
    for (const [hard, sent] of [[2, 5], [2, 10], [2, 5], [2, 17]]) expect(pauseCheck({ ...z, sent7d: sent, hard7d: hard, hard24h: 2 }), `${hard}/${sent}`).toBeNull();
  });
  it("a real list problem still stops it", () => {
    expect(pauseCheck({ ...z, sent7d: 40, hard7d: 4 })).toMatchObject({ kind: "address" });           // 10%
    expect(pauseCheck({ ...z, sent7d: 140, hard7d: 4 })).toBeNull();                                  // 2.9%
    expect(pauseCheck({ ...z, sent7d: 25, hard7d: 3 })).toMatchObject({ kind: "address", reason: expect.stringMatching(/10%/) });
    expect(pauseCheck({ ...z, sent7d: 19, hard7d: 3 })).toBeNull();
    expect(pauseCheck({ ...z, sent7d: 8, hard7d: 3, hard24h: 3 })).toMatchObject({ kind: "address", reason: expect.stringMatching(/24 uur/) });
  });
  it("policy rejections are the reputation signal: 3 in 48 hours pause", () => {
    expect(pauseCheck({ ...z, sent7d: 30, policy48h: 2, policy7d: 2 })).toBeNull();
    expect(pauseCheck({ ...z, sent7d: 30, policy48h: 3, policy7d: 3 })).toMatchObject({ kind: "policy", reason: expect.stringMatching(/reputatie/) });
  });
  it("complaints and provider errors keep the strict rule", () => {
    expect(pauseCheck({ ...z, complaints24h: 1 })).toMatchObject({ kind: "complaint" });
    expect(pauseCheck({ ...z, errors24h: 3 })).toMatchObject({ kind: "errors" });
  });
  it("global: needs 20 mails and 5 bounces above 5%; policy counts", () => {
    expect(globalPauseReason({ ...z, sent7d: 20, hard7d: 2, soft7d: 1 })).toBeNull();
    expect(globalPauseReason({ ...z, sent7d: 60, hard7d: 2, soft7d: 1, policy7d: 2 })).toMatch(/8\.3%/);
  });
});

describe("which pauses lift themselves", () => {
  it("address-bounce pauses, also the old rule's, but never complaints, errors, reputation or Jarne's own", () => {
    expect(autoResumable("harde bounces 2/17 in 7 dagen (max 3%)")).toBe(true);
    expect(autoResumable("domein crashexplainer.com: harde bounces 3 in 24 uur (adres bestaat niet; max 2)")).toBe(true);
    expect(autoResumable("1 spamklacht(en) in 24 uur")).toBe(false);
    expect(autoResumable("3 fouten van de mailprovider in 24 uur")).toBe(false);
    expect(autoResumable("reputatie: 3 weigeringen om beleid/spam in 48 uur (max 2)")).toBe(false);
    expect(autoResumable("door Jarne")).toBe(false);
    expect(autoResumable(null)).toBe(false);
    expect(globalAutoResumable("alle bounces samen 10.0% in 7 dagen (max 5%)")).toBe(true);
  });
});

describe("prevention: which addresses go first", () => {
  it("a firm whose own site names a crash type goes before one that names none; follow-ups and defense firms are never held back", () => {
    expect(matchRank({ kind: "first", lead: { source: "openstreetmap", focus: "car" } })).toBe(0);
    expect(matchRank({ kind: "first", lead: { source: "openstreetmap", focus: null } })).toBe(1);
    expect(matchRank({ kind: "followup", lead: { source: "openstreetmap", focus: null } })).toBe(0);
    expect(matchRank({ kind: "first", lead: { source: "product-failure", focus: null } }, "product-failure")).toBe(0);
  });
  it("reads where the address was found", () => {
    expect(sourceKind("mailto-link op /contact")).toBe("mailto");
    expect(sourceKind("mailto-link in de voettekst op /")).toBe("footer-mailto");
    expect(sourceKind("JSON-LD (schema.org) op /")).toBe("jsonld");
    expect(sourceKind("zichtbare tekst op /about")).toBe("text");
    expect(sourceKind(null)).toBe("unknown");
  });
  it("a linked address is safest; a Microsoft 365 info@ only in JSON-LD is held", () => {
    expect(sendRisk({ email: "info@firm.test", mailHost: "microsoft", addressSource: "mailto-link op /contact" })).toBe(0);
    expect(sendRisk({ email: "info@firm.test", mailHost: "google", addressSource: "JSON-LD (schema.org) op /" })).toBe(2);
    expect(sendRisk({ email: "info@firm.test", mailHost: "microsoft", addressSource: "JSON-LD (schema.org) op /" })).toBe(3);
    expect(sendRisk({ email: "jane@firm.test", mailHost: "microsoft", addressSource: "zichtbare tekst op /" })).toBe(1);
  });
  it("learns from our own bounces per provider and source", () => {
    const rows = [...Array(6)].map((_, i) => ({ mailHost: "microsoft", addressSource: "zichtbare tekst op /", bounced: i < 2 }))
      .concat([{ mailHost: "google", addressSource: "mailto-link op /contact", bounced: false }]);
    const b = bounceBuckets(rows);
    expect(b[0]).toEqual({ key: "microsoft|text", sent: 6, bounced: 2 });
    expect(sendRisk({ email: "jane@firm.test", mailHost: "microsoft", addressSource: "zichtbare tekst op /x" }, b)).toBe(2);   // 33% bounced: +1
    expect(sendRisk({ email: "jane@firm.test", mailHost: "google", addressSource: "zichtbare tekst op /x" }, b)).toBe(1);
  });
  it("28 Dec: a provider that hardly ever bounced for us goes first (Google 0 of 21, Microsoft 4 of 32)", () => {
    const rows = [...Array(21)].map((_, i) => ({ mailHost: "google", addressSource: i % 2 ? "JSON-LD (schema.org) op /" : "mailto-link op /", bounced: false }))
      .concat([...Array(32)].map((_, i) => ({ mailHost: "microsoft", addressSource: "mailto-link op /", bounced: i < 4 })));
    const b = bounceBuckets(rows);
    expect(sendRisk({ email: "info@firm.test", mailHost: "google", addressSource: "JSON-LD (schema.org) op /" }, b)).toBe(1); // proven: one step safer
    expect(sendRisk({ email: "info@firm.test", mailHost: "microsoft", addressSource: "JSON-LD (schema.org) op /" }, b)).toBe(3);
    expect(hostBounceRate("google", b)).toBeLessThan(hostBounceRate("new-provider.com", b));
    expect(hostBounceRate("new-provider.com", b)).toBeLessThan(hostBounceRate("microsoft", b));
    // Too few mails prove nothing.
    expect(sendRisk({ email: "info@firm.test", mailHost: "google", addressSource: "JSON-LD (schema.org) op /" }, bounceBuckets(rows.slice(0, 10)))).toBe(2);
  });
  it("29 Dec (12 of 92 came back): while too many bounce, only providers where our mails really arrive get one", () => {
    const rows = (host: string, sent: number, bad: number) => [...Array(sent)].map((_, i) => ({ mailHost: host, addressSource: "mailto-link op /", bounced: i < bad }));
    const now = bounceBuckets([...rows("google", 21, 0), ...rows("ppe-hosted.com", 6, 0), ...rows("microsoft", 32, 4), ...rows("mimecast.com", 5, 1), ...rows("tigertech.net", 1, 0), ...rows("secureserver.net", 5, 1)]);
    expect(holdForHost("google", now)).toBe(false);
    expect(holdForHost("ppe-hosted.com", now)).toBe(false);           // 6 of 6 arrived
    for (const h of ["microsoft", "mimecast.com", "secureserver.net", "tigertech.net", "never-seen.com", null]) expect(holdForHost(h, now), String(h)).toBe(true);
    // 30 Dec, our real numbers: one Google address from structured data came back; the ones a firm links all arrived.
    const at = (host: string, source: string, sent: number, bad: number) => [...Array(sent)].map((_, i) => ({ mailHost: host, addressSource: source, bounced: i < bad }));
    const link = "mailto-link op /contact", foot = "mailto-link in de voettekst op /", ld = "JSON-LD (schema.org) op /";
    const real = bounceBuckets([...at("google", link, 22, 0), ...at("google", foot, 9, 0), ...at("google", ld, 9, 1), ...at("google", "zichtbare tekst op /", 3, 0), ...at("microsoft", link, 17, 1), ...at("microsoft", foot, 7, 1), ...at("microsoft", ld, 7, 2)]);
    expect([link, foot, ld, null].map((s) => holdForHost("google", real, s))).toEqual([false, false, true, true]);
    expect(holdForHost("microsoft", real, link)).toBe(true);
    // The same evening 1 of 32 linked ones came back (3%): still on. At 2 of 32 (6%) they wait too.
    const back = (n: number) => bounceBuckets([...at("google", link, 23, n), ...at("google", foot, 9, 0), ...at("google", ld, 9, 1), ...at("microsoft", link, 17, 3), ...at("microsoft", ld, 7, 2)]);
    expect([1, 2].map((n) => holdForHost("google", back(n), link))).toEqual([false, true]);
    // Once the total is down to 5% again, everyone may get mail again (risk order and the pause rules stay).
    expect(holdForHost("microsoft", bounceBuckets([...rows("google", 130, 0), ...rows("microsoft", 32, 4)]))).toBe(false);
    // A few mails prove nothing: the rule needs 50 sent.
    expect(holdForHost("microsoft", bounceBuckets(rows("microsoft", 20, 3)))).toBe(false);
  });
});
