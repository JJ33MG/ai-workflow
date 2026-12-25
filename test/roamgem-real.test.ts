// Jarne, 23 Dec, on the RoamGem tiles: "deze cijfers kloppen toch niet?". A tile never counts our own or test traffic.
import { describe, expect, it } from "vitest";
import { clickLine, clickNumbers, realLine, realNumbers, roamgemTiles } from "../src/dashboard/js/roamgemReal.js";

const NOW = new Date("2026-12-23T17:47:00Z");
const ch = (trips: number, extra: Record<string, number> = {}) => ({ visits: 0, signups: 0, trips, purchases: 0, plus: 0, tripPasses: 0, kidsBooks: 0, gifts: 0, revenueCents: 0, ...extra });
// The live numbers of 23 Dec 18:47 Prague.
const LIVE = {
  generatedAt: "2026-12-23T17:10:00Z",
  users: { total: 7, last7d: 3 },
  trips: { total: 64, last7d: 41 },
  plus: 1,
  affiliateClicks: { last7d: 2, byPartner: {} },
  community: { pending: 0, approved: 3 },
  ownTraffic: { trips7d: 34, visits7d: 80 },
  gems: { library: 4120, seedSearches: 667, seedBudget: 600 },
  people: {
    counts: { real: 1, team: 2, test: 4 },
    list: [
      { since: "2026-12-21", email: "a***@g", kind: "real", trips: 2, plus: false },
      { since: "2026-12-20", email: "t***@x", kind: "test", trips: 1, plus: false },
      { since: "2026-12-19", email: "t***@x", kind: "test", trips: 1, plus: true },
      { since: "2026-12-10", email: "t***@x", kind: "test", trips: 0, plus: false },
      { since: "2026-12-01", email: "t***@x", kind: "test", trips: 0, plus: false },
      { since: "2026-11-20", email: "j***@r", kind: "team", trips: 30, plus: false },
      { since: "2026-11-20", email: "k***@r", kind: "team", trips: 10, plus: false },
    ],
  },
  channels: {
    last7d: { direct: ch(7), facebook: ch(2), unknown: ch(32) },
    last30d: { direct: ch(9), facebook: ch(2), unknown: ch(53) },
    campaigns30d: [{ source: "facebook", medium: "paid", campaign: "roamgem-test-jan", content: "app-garda-b", ...ch(2, { signups: 1 }) }],
  },
};

describe("RoamGem real numbers", () => {
  it("counts only real accounts, trips with a source and real Plus members", () => {
    expect(realNumbers(LIVE, NOW)).toMatchObject({
      users: 1, usersApprox: false, usersNew7d: 1, team: 2, test: 4, plusReal: 0, plusOther: 1,
      trips7d: 9, trips30d: 11, noSource7d: 32, viaAds: 2, ownTrips7d: 34,
    });
  });

  it("tiles: real first, the rest small and honest, the seed line in plain words", () => {
    const t = roamgemTiles(LIVE, NOW);
    expect(t[0]).toEqual({ label: "Gebruikers (echt)", value: "1", sub: "1 nieuw deze week · + 2 team, 4 test" });
    expect(t[1]).toMatchObject({ label: "Trips deze week (echte bezoekers)", value: "9", sub: "2 via reclame · 11 in 30 dagen" });
    expect(t[1].note).toBe("32 zonder bron niet meegeteld (van vóór 22 dec, vermoedelijk eigen tests) · 34 van onze eigen scripts apart");
    expect(t[2]).toMatchObject({ value: "0", sub: "€9 per maand · + 1 team/test" });
    expect(t[4].sub).toBe("667 Google-zoekopdrachten gebruikt om te vullen, in totaal (budget 600 per maand)");
  });

  it("past the newest 50 accounts the user count is an estimate and says so", () => {
    const r = realNumbers({ ...LIVE, users: { total: 60, last7d: 3 } }, NOW)!;
    expect(r).toMatchObject({ users: 54, usersApprox: true });
    expect(roamgemTiles({ ...LIVE, users: { total: 60, last7d: 3 } }, NOW)[0].value).toBe("± 54");
  });

  it("older stats without the breakdown fall back to the plain counts", () => {
    const old = { generatedAt: "x", users: { total: 3, last7d: 1 }, trips: { total: 5, last7d: 2 }, plus: 0, affiliateClicks: { last7d: 0, byPartner: {} }, community: { pending: 0, approved: 0 } };
    expect(realNumbers(old, NOW)).toMatchObject({ users: 3, usersNew7d: 1, trips7d: 2, noSource7d: 0 });
    expect(realNumbers(null, NOW)).toBeNull();
  });

  // Jarne, 25 Dec, on "Boekingskliks 101 deze week": "Of wat betekent dat?" RoamGem counted every click, ours and bots too.
  describe("booking clicks", () => {
    const CLICKS = {
      last7d: 6, byPartner: { tiqets: 1, booking: 3, airalo: 1, getyourguide: 1 },
      since: "2026-12-25T22:40:00Z", unclassified7d: 101, unclassifiedByPartner: { booking: 43 }, unclassifiedOnOwnTrips7d: 80, own7d: 4,
    };
    const tile = (affiliateClicks: unknown) => roamgemTiles({ ...LIVE, affiliateClicks }, NOW)[3];

    it("the tile shows real visitors' clicks, the top 3 partners, and names the old rows without calling them customers", () => {
      expect(tile(CLICKS)).toEqual({
        label: "Boekingskliks (echte bezoekers)", value: "6",
        sub: "deze week · 3 booking, 1 airalo, 1 getyourguide · daarnaast 101 van vóór 25 dec zonder herkomst (kunnen eigen tests zijn) · 4 van onszelf apart",
      });
    });

    it("once the old rows left the 7 days, only the real ones remain", () => {
      expect(tile({ ...CLICKS, unclassified7d: 0, own7d: 0 }).sub).toBe("deze week · 3 booking, 1 airalo, 1 getyourguide");
      expect(tile({ last7d: 0, byPartner: {}, since: null, unclassified7d: 0, own7d: 0 })).toEqual({ label: "Boekingskliks (echte bezoekers)", value: "0", sub: "deze week" });
      expect(tile({ last7d: 0, byPartner: {}, since: null, unclassified7d: 5, own7d: 0 }).sub).toBe("deze week · daarnaast 5 van vóór de meting zonder herkomst (kunnen eigen tests zijn)");
    });

    it("stats from before RoamGem's fix: the number is shown, but never as customers", () => {
      expect(tile({ last7d: 101, byPartner: { booking: 43 } })).toEqual({
        label: "Boekingskliks", value: "101", sub: "deze week · herkomst nog niet gemeten: eigen tests en bots tellen mee, dus geen klanten",
      });
      expect(clickNumbers({ affiliateClicks: { last7d: 101, byPartner: {} } })).toMatchObject({ measured: false, count: 101, unknown: 0 });
      expect(clickNumbers(null)).toBeNull();
    });

    it("the date is the Prague day of the first measured click", () => {
      expect(clickNumbers({ affiliateClicks: { ...CLICKS, since: "2026-12-25T23:30:00Z" } })!.before).toBe("26 dec");
    });

    it("one phrase for the digest and the CEO", () => {
      expect(clickLine({ affiliateClicks: CLICKS })).toBe("6 boekingskliks van echte bezoekers deze week (daarnaast 101 van vóór 25 dec zonder herkomst (kunnen eigen tests zijn))");
      expect(clickLine({ affiliateClicks: { ...CLICKS, last7d: 1, unclassified7d: 0 } })).toBe("1 boekingsklik van echte bezoekers deze week");
    });
  });

  it("the digest line counts real customers only", () => {
    expect(realLine(LIVE, NOW)).toBe("1 nieuwe echte gebruiker en 9 trips van echte bezoekers deze week (2 via reclame), 0 Plus");
  });
});
