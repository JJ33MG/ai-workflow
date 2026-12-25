// RoamGem's numbers as customers see them (Jarne, 23 Dec, on the RoamGem tiles: "deze cijfers kloppen toch niet?"):
// a tile never counts our own or test traffic as customers. From RoamGem's /api/stats (routify.stats):
// - users.total counts every account; people.counts splits the newest 50 into real / team / test.
// - trips.total/last7d leave our own marked scripts out (internal, since 22 Dec), but still hold trips WITHOUT a source:
//   rows from before attribution (17 Dec) and script calls from before the internal marking (22 Dec); channels.last7d has
//   them under "unknown". Real-visitor trips = the channels that have a source.
// - the ads share: first-touch rows with utm_medium=paid (campaigns30d; the Meta ads' own URL tags).
// - gems.seedSearches is ALL seed searches so far; gems.seedBudget is the budget PER MONTH (GEM_SEED_MONTHLY).
// - affiliateClicks (25 Dec, Jarne on the tile "Boekingskliks 101": "Of wat betekent dat?"): a click on a booking or
//   rental link of a trip page. RoamGem stored every click with no bot or own-traffic rule; since its fix last7d and
//   byPartner are checked clicks of real visitors only, `unclassified7d` are older rows of unknown origin (never called
//   customers), `own7d` are ours. Stats without `unclassified7d` are from before that fix: nothing was measured.
// Pure (no DOM); the server uses it too (digest line, growth KPIs). Types in roamgemReal.d.ts; tested in
// test/roamgem-real.test.ts.

const DAY = 86_400_000;
const sumTrips = (rows, skipUnknown) => Object.entries(rows ?? {}).reduce((n, [k, r]) => (skipUnknown && k === "unknown" ? n : n + (r?.trips ?? 0)), 0);

/** Real customers only, plus what was left out and why. null without stats. */
export function realNumbers(s, now = new Date()) {
  if (!s) return null;
  const counts = s.people?.counts ?? null;
  const list = s.people?.list ?? [];
  const complete = Boolean(counts) && list.length >= (s.users?.total ?? 0);
  const team = counts?.team ?? 0;
  const test = counts?.test ?? 0;
  // The breakdown covers the newest 50 accounts; past that, the older ones count as real (said with "ongeveer").
  const users = counts ? (complete ? counts.real : Math.max(0, s.users.total - team - test)) : s.users?.total ?? 0;
  const weekAgo = now.getTime() - 7 * DAY;
  const realList = list.filter((u) => u.kind === "real");
  const usersNew7d = counts ? realList.filter((u) => String(u.since) >= new Date(weekAgo).toISOString().slice(0, 10)).length : s.users?.last7d ?? 0;
  const plusReal = counts && complete ? realList.filter((u) => u.plus).length : s.plus ?? 0;

  const ch = s.channels;
  const hasChannels = Boolean(ch?.last7d);
  const trips7d = hasChannels ? sumTrips(ch.last7d, true) : s.trips?.last7d ?? 0;
  const trips30d = hasChannels && ch.last30d ? sumTrips(ch.last30d, true) : null;
  const noSource7d = hasChannels ? ch.last7d.unknown?.trips ?? 0 : 0;
  const paidRows = (ch?.campaigns30d ?? []).filter((r) => r.medium === "paid");
  const viaAds = paidRows.reduce((n, r) => n + (r.trips ?? 0), 0);
  return {
    users, usersApprox: Boolean(counts) && !complete, usersNew7d, team, test, plusReal, plusOther: Math.max(0, (s.plus ?? 0) - plusReal),
    trips7d, trips30d, noSource7d, viaAds, viaAdsSignups: paidRows.reduce((n, r) => n + (r.signups ?? 0), 0),
    ownTrips7d: s.ownTraffic?.trips7d ?? 0,
    hasBreakdown: Boolean(counts), hasChannels,
  };
}

const n = (x) => Number(x ?? 0).toLocaleString("nl-NL");
const pl = (x, one, many) => `${n(x)} ${x === 1 ? one : many}`;
const dayNl = (iso) => new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "Europe/Prague" }).format(new Date(iso)).replace(/\.$/, "");

/** Booking clicks: real visitors only when RoamGem measured who clicked; null without stats. */
export function clickNumbers(s) {
  const c = s?.affiliateClicks;
  if (!c) return null;
  const measured = typeof c.unclassified7d === "number";
  const top = Object.entries(c.byPartner ?? {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
  return {
    measured, count: c.last7d ?? 0, top,
    unknown: measured ? c.unclassified7d : 0,
    before: measured && c.since ? dayNl(c.since) : null,
    own: measured ? c.own7d ?? s.ownTraffic?.clicks7d ?? 0 : 0,
  };
}

const UNMEASURED = "herkomst nog niet gemeten: eigen tests en bots tellen mee, dus geen klanten";
const unknownText = (c) => `${n(c.unknown)} van vóór ${c.before ?? "de meting"} zonder herkomst (kunnen eigen tests zijn)`;

/** The booking-click tile: real clicks, the top 3 partners, and what is left out and why. */
function clickTile(s) {
  const c = clickNumbers(s);
  if (!c) return { label: "Boekingskliks", value: "0", sub: "deze week" };
  if (!c.measured) return { label: "Boekingskliks", value: n(c.count), sub: `deze week · ${UNMEASURED}` };
  const sub = [
    "deze week",
    c.top.map(([k, v]) => `${n(v)} ${k}`).join(", "),
    c.unknown ? `daarnaast ${unknownText(c)}` : "",
    c.own ? `${n(c.own)} van onszelf apart` : "",
  ].filter(Boolean).join(" · ");
  return { label: "Boekingskliks (echte bezoekers)", value: n(c.count), sub };
}

/** The same in one phrase, for the digest and the CEO's context. */
export function clickLine(s) {
  const c = clickNumbers(s);
  if (!c) return "";
  if (!c.measured) return `${pl(c.count, "boekingsklik", "boekingskliks")} deze week (${UNMEASURED})`;
  return `${pl(c.count, "boekingsklik", "boekingskliks")} van echte bezoekers deze week${c.unknown ? ` (daarnaast ${unknownText(c)})` : ""}`;
}

/** The tiles of the RoamGem page (and the RoamGem block on Alle bedrijven): [{ label, value, sub, note? }]. */
export function roamgemTiles(s, now = new Date()) {
  const r = realNumbers(s, now);
  if (!r) return [];
  const others = [r.team ? `${n(r.team)} team` : "", r.test ? `${n(r.test)} test` : ""].filter(Boolean).join(", ");
  const tripNotes = [
    r.noSource7d ? `${n(r.noSource7d)} zonder bron niet meegeteld (van vóór 22 dec, vermoedelijk eigen tests)` : "",
    r.ownTrips7d ? `${n(r.ownTrips7d)} van onze eigen scripts apart` : "",
  ].filter(Boolean).join(" · ");
  const tiles = [
    { label: "Gebruikers (echt)", value: `${r.usersApprox ? "± " : ""}${n(r.users)}`, sub: `${n(r.usersNew7d)} nieuw deze week${others ? ` · + ${others}` : ""}` },
    { label: "Trips deze week (echte bezoekers)", value: n(r.trips7d),
      sub: [`${n(r.viaAds)} via reclame`, r.trips30d != null ? `${n(r.trips30d)} in 30 dagen` : ""].filter(Boolean).join(" · "), note: tripNotes || undefined },
    { label: "Plus-leden (echt)", value: n(r.plusReal), sub: r.plusOther ? `€9 per maand · + ${n(r.plusOther)} team/test` : "€9 per maand" },
    clickTile(s),
  ];
  if (s.gems) {
    tiles.push({
      label: "Gems in de bibliotheek", value: n(s.gems.library),
      sub: s.gems.seedBudget ? `${pl(s.gems.seedSearches, "Google-zoekopdracht", "Google-zoekopdrachten")} gebruikt om te vullen, in totaal (budget ${n(s.gems.seedBudget)} per maand)` : "vullen nog niet gestart",
    });
  }
  return tiles;
}

/** One line for the digest, the Vandaag card and the growth agent: real customers only. */
export function realLine(s, now = new Date()) {
  const r = realNumbers(s, now);
  if (!r) return "";
  // Older stats without the breakdown or the channels: the plain counts, without claiming they are real customers.
  const users = r.hasBreakdown ? pl(r.usersNew7d, "nieuwe echte gebruiker", "nieuwe echte gebruikers") : pl(r.usersNew7d, "nieuwe gebruiker", "nieuwe gebruikers");
  const trips = r.hasChannels ? `${pl(r.trips7d, "trip", "trips")} van echte bezoekers deze week (${n(r.viaAds)} via reclame)` : `${pl(r.trips7d, "trip", "trips")} deze week`;
  return `${users} en ${trips}, ${n(r.plusReal)} Plus`;
}
