// The RoamGem ads test on the RoamGem page (22 Dec, Jarne: "€8 per dag", 21 days, €168): spend against the budget,
// results from RoamGem itself, cost per trip, the stop rules and "bijgewerkt om". adsModel is pure (tested); adsBlock
// draws it with h() only (server text as text nodes).
import { act, h, kpi, table } from "./core.js";
import { dailyBars, tableView } from "./charts.js";
import { freshLine, updatedAt } from "./freshness.js";

const eur = (x) => (x == null ? "–" : `€${Number(x).toFixed(2).replace(".", ",")}`);

const RULE_TEXT = [
  "Advertentie uit na €15 met een link-CTR onder 0,6%",
  "Advertentieset uit na €40 met 0 trips",
  "Hele test pauzeren als een trip op dag 10 meer dan €6 kost",
  "Melding als een dag meer dan 1,75× het dagbudget kost",
];

/** What the block shows, from the watcher's state (GET /api/roamgem/ads, or dashboard.routify.ads). */
export function adsModel(s, now = new Date(), f = s?.freshness?.["roamgem-ads"]) {
  const budget = s?.totalBudgetEur ?? 168;
  const daily = s?.settings?.dailyEur ?? 8;
  const days = s?.settings?.days ?? 21;
  // 23 Dec: read every 30 minutes and when Jarne looks; older than an hour is "te oud"; a failed read says so.
  const fresh = freshLine(s?.checkedAt || null, f, now, 60);
  if (!s || s.status === "waiting") {
    return { state: "waiting", headline: s?.note || "wacht op Jarne: Meta Pixel en advertentieaccount", budgetLine: `Budget: ${eur(daily)} per dag, ${days} dagen, samen ${eur(budget)} (harde rem: de campagnelimiet bij Meta, die de Brain zet)`, fresh: fresh.text, kpis: [], rules: RULE_TEXT.map((t) => ({ text: t, open: null })), ads: [], findings: [] };
  }
  if (s.status === "no_access" || s.status === "no_campaign") {
    return { state: s.status, headline: s.note || (s.status === "no_access" ? "Geen toegang tot de advertentiecijfers" : "Nog geen uitgaven in de testcampagne"), budgetLine: `Budget: ${eur(daily)} per dag, ${days} dagen, samen ${eur(budget)}`, fresh: fresh.text, kpis: [], rules: RULE_TEXT.map((t) => ({ text: t, open: null })), ads: [], findings: [] };
  }
  const pct = budget > 0 ? Math.min(100, Math.round((s.spendEur / budget) * 100)) : 0;
  const open = (rule) => (s.findings ?? []).some((f) => f.rule === rule);
  return {
    state: "ok",
    headline: `Dag ${s.day ?? "?"} van ${days}: ${eur(s.spendEur)} van ${eur(budget)} uitgegeven (${pct}%)`,
    budgetLine: `Vandaag ${eur(s.todayEur)} van ${eur(daily)} · harde rem: campagnelimiet ${eur(budget)} bij Meta`,
    pct,
    fresh: fresh.text,
    kpis: [
      ["Uitgegeven", eur(s.spendEur), `van ${eur(budget)}`],
      ["Trips (RoamGem)", String(s.results?.trips ?? 0), s.costPerTripEur != null ? `${eur(s.costPerTripEur)} per trip` : "nog geen trip"],
      ["Aanmeldingen", String(s.results?.signups ?? 0), `${s.results?.visits ?? 0} bezoeken`],
      ["Aankopen", String(s.results?.purchases ?? 0), eur((s.results?.revenueCents ?? 0) / 100)],
      ["Link-kliks", String(s.linkClicks ?? 0), `CTR ${s.ctrPct ?? "–"}% · CPC ${eur(s.cpcEur)}`],
      ["Vertoningen", String(s.impressions ?? 0), ""],
    ],
    rules: [
      { text: RULE_TEXT[0], open: open("ad_ctr") },
      { text: RULE_TEXT[1], open: open("adset_no_trips") },
      { text: RULE_TEXT[2], open: open("test_cost_per_trip") },
      { text: RULE_TEXT[3], open: open("day_overspend") },
    ],
    ads: (s.ads ?? []).map((a) => ({
      name: a.name,
      set: a.adsetName,
      spend: eur(a.spendEur),
      ctr: a.ctrPct == null ? "–" : `${a.ctrPct}%`,
      cpc: eur(a.cpcEur),
      trips: String(a.trips),
      perTrip: eur(a.costPerTripEur),
      status: a.status ?? "",
    })),
    findings: (s.findings ?? []).map((f) => f.action),
  };
}

/**
 * The manager's part (22 Dec, agents/roamgemAdsManager.ts): what the Brain did with the campaign and which button fits.
 * "Start de test" is the one action (Jarne approved the €168 on 22 Dec, so no approval card); "Pauzeer" stops it all.
 */
export function setupModel(setup) {
  const st = setup?.status ?? "idle";
  const ads = Object.keys(setup?.ads ?? {}).length;
  const text = {
    idle: "Klaar voor de start. Eén klik op Start de test: de Brain maakt de campagne roamgem-test-jan (€8 per dag, harde limiet €168), één advertentie per mixvideo (RoamGem 39-43) en zet ze aan.",
    building: "Bezig met opbouwen (Meta verwerkt de video's, een paar minuten).",
    active: `Loopt: ${ads} advertentie${ads === 1 ? "" : "s"}. De Brain zet een verliezende advertentie zelf uit en verhoogt nooit budget of limiet.`,
    paused: "Gepauzeerd. Start de test zet hem weer aan (wat een stopregel uitzette, blijft uit).",
    blocked: `Niet gestart: ${setup?.note ?? "onbekende fout"}`,
    dry_run: setup?.note ?? "DRY_RUN: niets naar Meta gestuurd",
  }[st] ?? st;
  const waiting = setup?.pausePending ? "Jij vroeg om een pauze. Meta neemt die nog niet aan (het account staat op slot door de betaling); de Brain probeert het elke 5 minuten opnieuw." : null;
  return {
    status: st,
    text: waiting ?? text,
    canStart: st !== "active" && st !== "building",
    canPause: st === "active" || st === "building",
    paused: (setup?.paused ?? []).slice(0, 5).map((p) => `${(p.at ?? "").slice(0, 10)}: ${p.reason}`),
  };
}

/**
 * Retargeting (24 Dec, Jarne: "doe alles maar ja", marketing point 4; agents/roamgemRetarget.ts, setup.retarget):
 * bezoekers zonder trip in 14 dagen, de grootte van die doelgroep volgens Meta, of de set aan staat, en de knop.
 * Null without a campaign (nothing to retarget inside yet).
 */
export function retargetModel(setup) {
  if (!setup?.campaignId) return null;
  const r = setup.retarget;
  const sz = r?.size;
  const size = !sz || (sz.lower == null && sz.upper == null)
    ? "grootte nog onbekend"
    : sz.lower != null && sz.upper != null && sz.upper !== sz.lower
      ? `${nl(sz.lower)}-${nl(sz.upper)} mensen`
      : `${nl(sz.lower ?? sz.upper)} mensen`;
  const share = r?.maxCents ? `max €${(r.maxCents / 100).toFixed(0)} van de €8 per dag` : "max €2 van de €8 per dag";
  const word = {
    building: "bezig met opbouwen",
    waiting_size: "klaar, gepauzeerd: doelgroep nog te klein (Meta wil ~100 mensen); de Brain kijkt 3× per dag opnieuw",
    active: "aan",
    paused: r?.waitFor === "rule" ? "uitgezet door een stopregel of controle; blijft uit" : "gepauzeerd met de campagne",
    blocked: `niet opgebouwd: ${r?.note ?? "onbekende fout"}`,
    dry_run: r?.note ?? "DRY_RUN: niets naar Meta gestuurd",
  }[r?.status ?? ""] ?? "nog niet opgebouwd";
  return {
    status: r?.status ?? "none",
    on: r?.status === "active",
    text: r ? `Doelgroep: ${size} (bezoekers van de laatste 14 dagen zonder geplande trip) · ${word}` : "Nog niet opgebouwd: bezoekers zonder trip zien story-dolomites opnieuw, binnen dezelfde €168",
    budget: `${share}; zelfde campagne, zelfde limiet van €168; advertentie rt-story-dolomites (de goedgekeurde story-dolomites)`,
    sizeAt: sz?.at ?? null,
    canBuild: !r || r.status === "blocked",
  };
}

/** 31 Dec: the test that asks Meta for planned trips (agents/roamgemLead.ts) and what Meta really received on the pixel. */
export function leadModel(s) {
  const l = s?.leadSetup ?? { status: "none" };
  const n = s?.lead;
  const word = {
    none: "Nog niet klaargezet: zelfde video, tekst, landen en link, maar Meta zoekt mensen die een reis plannen.",
    building: "Wordt klaargezet bij Meta, gepauzeerd.",
    ready: `Klaar en gepauzeerd bij Meta. ${l.note?.startsWith("niet gestart") ? `Laatste poging: ${l.note}.` : "Start pas na jouw ja."}`,
    starting: "Bezig met starten.",
    active: `Aan${l.startsAt ? ` van ${l.startsAt.slice(0, 10)} tot ${String(l.endsAt).slice(0, 10)}` : ""}.`,
    paused: `Gepauzeerd: ${l.note ?? ""}`,
    ended: `Afgelopen: ${l.note ?? ""}`,
    blocked: `Niet klaargezet: ${l.note ?? "onbekende fout"}`,
    dry_run: l.note,
  }[l.status] ?? l.status;
  const px = s?.pixel;
  const rows = px
    ? [...new Set([...Object.keys(px.web), ...Object.keys(px.server)])].map((e) => ({ event: e, web: px.web[e] ?? 0, server: px.server[e] ?? 0 })).sort((a, b) => Math.max(b.web, b.server) - Math.max(a.web, a.server))
    : null;
  const lead = rows?.find((r) => r.event === "Lead") ?? { web: 0, server: 0 };
  const low = Math.max(lead.web, lead.server), high = lead.web + lead.server;
  return {
    status: l.status,
    text: l.pausePending ? `Moet uit, maar Meta bevestigt de pauze nog niet; de Brain probeert het elke 5 minuten opnieuw (${l.pausePending.reason}).` : word,
    result: n ? `${eur(n.spendEur)} uitgegeven, ${n.trips} geplande reizen, ${n.costPerTripEur == null ? "nog geen prijs per reis" : `${eur(n.costPerTripEur)} per geplande reis (goed is onder €3)`}` : null,
    rule: "Stopt na 7 dagen, of bij €25 met minder dan 3 geplande reizen. Samen met de eerste campagne nooit boven €168 en €8 per dag.",
    canBuild: ["none", "blocked", "dry_run"].includes(l.status),
    canAsk: l.status === "ready" || l.status === "paused",
    canPause: ["active", "starting"].includes(l.status),
    pixel: rows ? { at: px.at, rows, text: `Geplande reizen die Meta kreeg in 7 dagen (Lead): ${low === high ? low : `${low} tot ${high}`}. Richtlijn om te leren: ongeveer 50 per week.` } : null,
  };
}

function leadBlock(m, now) {
  return h("section", { class: "ads-lead", "aria-labelledby": "ads-lead-h" },
    h("h3", { id: "ads-lead-h" }, "Test op geplande reizen"),
    h("p", { class: m.status === "blocked" ? "live-note" : "flush" }, m.text),
    m.result ? h("p", {}, h("strong", {}, m.result)) : null,
    h("p", { class: "muted flush" }, m.rule),
    h("div", { class: "actions" },
      m.canBuild ? h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/lead/build") }, "Klaarzetten bij Meta (zet niets aan)") : null,
      m.canAsk ? h("button", { class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/lead/start") }, "Start vragen (komt bij Beslissingen)") : null,
      m.canPause ? h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/pause", null, "De test op geplande reizen pauzeren?") }, "Pauzeer") : null),
    m.pixel
      ? [h("h4", {}, "Wat Meta van RoamGem kreeg (7 dagen)"), h("p", { class: "flush" }, m.pixel.text),
          table(["Gebeurtenis", "Via de browser", "Via de server"], m.pixel.rows.map((r) => h("tr", {}, [r.event, nl(r.web), nl(r.server)].map((t) => h("td", { class: "nowrap" }, t))))),
          h("p", { class: "muted flush" }, `${updatedAt(m.pixel.at, now).text}. Dezelfde reis kan in beide kolommen staan; Meta telt die daarna één keer.`)]
      : h("p", { class: "muted flush" }, "Wat Meta op de pixel kreeg: nog niet gelezen."));
}

const nl = (n) => Number(n ?? 0).toLocaleString("nl-BE");
const pctText = (x) => (x == null ? "–" : `${String(x).replace(".", ",")}%`);

/**
 * "Wat live gaat" (22 Dec, Jarne: "eerst de video's tonen"): the server's preview (lib/roamgemAdsPreview.ts, built from
 * the manager's own payloads) as display text. Null when there is nothing to show.
 */
export function previewModel(p) {
  if (!p || !p.show) return null;
  const c = p.campaign;
  return {
    changed: !!p.changed,
    intro: p.changed
      ? "De gekozen video's zijn anders dan wat nu draait. Dit zijn de advertenties na de wissel:"
      : `Dit zijn de ${p.ads.length} advertenties die starten zodra jij ja zegt. Precies deze video's en teksten gaan naar Meta.`,
    source: p.source === "chosen" ? "Door jou gekozen video's" : "Mixvideo's uit de bibliotheek (nog geen eigen keuze)",
    ads: p.ads.map((a) => ({ ...a })),
    missing: p.missing?.length ? `Ontbreekt nog: ${p.missing.join(", ")}` : null,
    campaign: [
      ["Landen", c.countries.join(" · ")],
      ["Leeftijd", `${c.ageMin}-${c.ageMax} jaar`],
      ["Plaatsing", c.placements.join(", ")],
      ["Budget", `${eur(c.dailyEur)} per dag, ${c.days} dagen`],
      ["Harde limiet", `${eur(c.capEur)} in totaal (campagnelimiet bij Meta)`],
    ],
    blocked: c.ok ? null : c.blocked,
  };
}

const STATUS_WORDS = { ACTIVE: "actief", PAUSED: "uit", ADSET_PAUSED: "set uit", CAMPAIGN_PAUSED: "campagne uit", PENDING_REVIEW: "in controle bij Meta", IN_PROCESS: "in verwerking", DISAPPROVED: "afgekeurd door Meta", WITH_ISSUES: "probleem bij Meta" };

/** Meta's ad status in plain words; what the Brain switched off itself comes with its reason. */
function adStatus(a, paused) {
  const hit = (paused ?? []).find((p) => p.id === a.id || (p.level === "adset" && p.id === a.adsetId) || p.level === "campaign");
  if (hit && a.status !== "ACTIVE") return { text: `zelf uitgezet: ${hit.reason}`, off: true };
  return { text: a.status ? STATUS_WORDS[a.status] ?? a.status.toLowerCase() : "–", off: a.status !== "ACTIVE" };
}

/**
 * The read-back from Meta (rule "Ad videos first", 22 Dec; setup.verify from agents/roamgemAdsManager.ts verifyAdsLive):
 * "Nagekeken in Meta om HH:MM: alles klopt", or the mismatches, and Meta's review per ad. Null when never checked.
 */
export function verifyModel(v, now = new Date()) {
  if (!v || !v.at) return null;
  const when = updatedAt(v.at, now).text.replace(/^bijgewerkt /, "");
  const n = (v.mismatches ?? []).length;
  const paused = v.paused ?? [];
  const text = v.note && !n
    ? `Nagekeken in Meta ${when}: niet gelukt (${v.note})`
    : n === 0
      ? `Nagekeken in Meta ${when}: alles klopt`
      : `Nagekeken in Meta ${when}: ${n} afwijking${n === 1 ? "" : "en"}${paused.length ? `, zelf gepauzeerd: ${paused.join(", ")}` : ""}`;
  return {
    ok: n === 0 && !v.note,
    text,
    mismatches: (v.mismatches ?? []).map((m) => `${m.name} · ${m.field}: verwacht «${m.expected}», in Meta «${m.actual}»`),
    review: (v.review ?? []).map((r) => {
      const word = r.effectiveStatus ? STATUS_WORDS[r.effectiveStatus] ?? r.effectiveStatus.toLowerCase() : "–";
      return `${r.name}: ${word}${r.notes?.length ? ` (${r.notes.join("; ")})` : ""}`;
    }),
  };
}

function verifyBlock(vm) {
  return h(
    "section",
    { class: "ads-verify", "aria-labelledby": "ads-verify-h" },
    h("h3", { id: "ads-verify-h" }, "Nagekeken in Meta"),
    h("p", { class: vm.ok ? "flush" : "live-note" }, vm.text),
    vm.mismatches.length ? h("ul", {}, vm.mismatches.map((t) => h("li", {}, t))) : null,
    vm.review.length ? [h("h4", {}, "Controle door Meta per advertentie"), h("ul", {}, vm.review.map((t) => h("li", {}, t)))] : null,
  );
}

/** "Hoe het loopt" (22 Dec): the running test in numbers, from the watcher's state. */
export function runModel(s, now = new Date(), f = s?.freshness?.["roamgem-ads"]) {
  if (!s || s.status !== "ok") return { running: false };
  const budget = s.totalBudgetEur ?? 168;
  const r = s.results ?? {};
  return {
    running: true,
    day: s.day ?? null,
    days: s.settings?.days ?? 21,
    fresh: freshLine(s.checkedAt || null, f, now, 60).text,
    spend: { today: eur(s.todayEur ?? 0), total: eur(s.spendEur ?? 0), cap: eur(budget), pct: budget > 0 ? Math.min(100, Math.round(((s.spendEur ?? 0) / budget) * 100)) : 0, daily: eur(s.settings?.dailyEur ?? 8) },
    kpis: [
      ["Vandaag", eur(s.todayEur ?? 0), `van ${eur(s.settings?.dailyEur ?? 8)} per dag`],
      ["Totaal", eur(s.spendEur ?? 0), `van ${eur(budget)}`],
      ["Vertoningen", nl(s.impressions), ""],
      ["Link-kliks", nl(s.linkClicks), ""],
      ["CTR", pctText(s.ctrPct), "kliks per vertoning"],
      ["CPC", eur(s.cpcEur), "per klik"],
    ],
    funnel: [
      { label: "Bezoeken", value: nl(r.visits) },
      { label: "Trips", value: nl(r.trips) },
      { label: "Aanmeldingen", value: nl(r.signups) },
      { label: "Aankopen", value: nl(r.purchases) },
    ],
    costPerTrip: s.costPerTripEur != null ? eur(s.costPerTripEur) : "nog geen trip",
    ads: (s.ads ?? []).map((a) => {
      const st = adStatus(a, s.setup?.paused);
      return { name: a.name, spend: eur(a.spendEur), impressions: nl(a.impressions), clicks: nl(a.linkClicks), ctr: pctText(a.ctrPct), cpc: eur(a.cpcEur), trips: nl(a.trips), perTrip: eur(a.costPerTripEur), status: st.text, off: st.off };
    }),
    chart: dayChartModel(s.days ?? []),
  };
}

/** Spend and link clicks per day (clicks only in states since 22 Dec: hasClicks says whether they are known). */
export function dayChartModel(days) {
  const bars = (days ?? []).map((d) => ({ date: String(d.date ?? "").slice(5).split("-").reverse().join("/"), spend: Number(d.spendEur ?? 0), clicks: d.linkClicks == null ? null : Number(d.linkClicks) }));
  const hasClicks = bars.length > 0 && bars.every((b) => b.clicks != null);
  return { bars, hasClicks, maxSpend: Math.max(0, ...bars.map((b) => b.spend)), maxClicks: Math.max(0, ...bars.map((b) => b.clicks ?? 0)) };
}

/** The strip at the top of the RoamGem page: where the ads stand in one line, and a jump to the block. */
const PLACES = {
  "facebook facebook_reels": "Facebook Reels", "facebook facebook_stories": "Facebook Stories", "facebook feed": "Facebook-tijdlijn",
  "instagram instagram_reels": "Instagram Reels", "instagram instagram_stories": "Instagram Stories", "instagram feed": "Instagram-tijdlijn",
};
const country = (c) => { try { return new Intl.DisplayNames(["nl"], { type: "region" }).of(c) ?? c; } catch { return c; } };

/** Where the spend and the clicks went (26 Dec), per placement, country and age; null before the first reading. */
export function splitModel(s) {
  const groups = [["Waar getoond", s?.split?.placement, (k) => PLACES[k] ?? k.replace(/_/g, " ")], ["Land", s?.split?.country, country], ["Leeftijd", s?.split?.age, (k) => k]];
  const out = groups.filter(([, rows]) => rows?.length).map(([title, rows, name]) => {
    const total = rows.reduce((n, r) => n + r.spendEur, 0);
    return { title, rows: rows.map((r) => [name(r.key), `${eur(r.spendEur)} (${total > 0 ? Math.round((r.spendEur / total) * 100) : 0}%)`, nl(r.linkClicks), r.ctrPct == null ? "–" : `${nl(r.ctrPct)}%`, r.cpcEur == null ? "–" : eur(r.cpcEur)]) };
  });
  return out.length ? out : null;
}

export function adsJumpLine(s) {
  const run = runModel(s);
  if (run.running) return `Dag ${run.day ?? "?"} van ${run.days}: ${run.spend.today} vandaag, ${run.spend.total} van ${run.spend.cap} · ${s.results?.trips ?? 0} trips`;
  if (s?.preview?.show) return `${s.preview.ads.length} advertenties klaar om te bekijken; ze starten pas na jouw ja`;
  return setupModel(s?.setup).text;
}

function previewBlock(pm) {
  return h(
    "section",
    { class: "ads-preview", "aria-labelledby": "ads-preview-h" },
    h("h3", { id: "ads-preview-h" }, pm.changed ? "Wat live gaat na de wissel" : "Wat live gaat"),
    h("p", { class: "flush" }, pm.intro),
    h("p", { class: "muted flush" }, pm.source),
    pm.blocked ? h("p", { class: "live-note" }, `Niet startklaar: ${pm.blocked}`) : null,
    pm.missing ? h("p", { class: "live-note" }, pm.missing) : null,
    h(
      "dl",
      { class: "ads-campaign" },
      pm.campaign.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v))),
    ),
    h(
      "div",
      { class: "ads-cards" },
      pm.ads.map((a) =>
        h(
          "article",
          { class: "ad-card" },
          h("video", { src: a.videoUrl, controls: true, preload: "metadata", playsinline: true, muted: true, "aria-label": `Video van advertentie ${a.name}` }),
          h(
            "div",
            { class: "ad-card-body" },
            h("div", { class: "ad-name" }, a.name),
            h("p", { class: "ad-text" }, a.primaryText),
            h("div", { class: "ad-headline" }, a.headline),
            h("div", { class: "ad-cta" }, h("span", { class: "ad-link" }, a.link.replace(/^https?:\/\//, "")), h("span", { class: "ad-button" }, a.button)),
            h("a", { href: a.videoUrl, target: "_blank", rel: "noopener noreferrer", class: "muted" }, "Video los openen"),
          ),
        ),
      ),
    ),
  );
}

function splitBlock(groups) {
  return h("section", { class: "ads-split", "aria-labelledby": "ads-split-h" },
    h("h3", { id: "ads-split-h" }, "Waar de kliks vandaan komen"),
    groups.map((g) => [h("h4", {}, g.title), table([g.title, "Uitgegeven", "Kliks", "CTR", "CPC"], g.rows.map((r) => h("tr", {}, r.map((t) => h("td", { class: "nowrap" }, t)))))]));
}

function runBlock(rm) {
  const c = rm.chart;
  return h(
    "section",
    { class: "ads-run", "aria-labelledby": "ads-run-h" },
    h("h3", { id: "ads-run-h" }, "Hoe het loopt"),
    h("p", { class: "muted flush" }, `${rm.fresh} (Praagse tijd)`),
    h(
      "div",
      { class: "ads-spend" },
      h("div", {}, h("strong", {}, `${rm.spend.total} van ${rm.spend.cap}`), h("span", { class: "muted" }, ` · ${rm.spend.today} vandaag · dag ${rm.day ?? "?"} van ${rm.days}`)),
      h("div", { class: "meter", role: "meter", "aria-valuenow": rm.spend.pct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": "Budget gebruikt" }, h("span", { style: `width:${rm.spend.pct}%` })),
    ),
    h("div", { class: "kpis" }, rm.kpis.map(([l, v, sub]) => kpi(l, v, sub))),
    h("h4", {}, "Op RoamGem zelf"),
    h(
      "ol",
      { class: "ads-funnel" },
      rm.funnel.map((f) => h("li", {}, h("span", { class: "ads-funnel-value" }, f.value), h("span", { class: "muted" }, f.label))),
      h("li", { class: "ads-funnel-cost" }, h("span", { class: "ads-funnel-value" }, rm.costPerTrip), h("span", { class: "muted" }, "per trip")),
    ),
    rm.ads.length
      ? [
          h("h4", {}, "Per advertentie"),
          table(
            ["Advertentie", "Uitgegeven", "Vertoningen", "Kliks", "CTR", "CPC", "Trips", "Per trip", "Status"],
            rm.ads.map((a) => h("tr", { class: a.off ? "row-off" : "" }, [a.name, a.spend, a.impressions, a.clicks, a.ctr, a.cpc, a.trips, a.perTrip].map((t) => h("td", { class: "nowrap" }, t)), h("td", { class: "ads-status" }, a.status))),
          ),
        ]
      : null,
    c.bars.length
      ? [
          h("h4", {}, "Per dag"),
          h(
            "div",
            { class: "ads-charts" },
            dailyBars(c.bars.map((b) => ({ date: b.date, value: b.spend })), { label: "Uitgegeven per dag (€)", fmt: (v) => (Number.isInteger(v) ? `€${v}` : eur(v)), tip: (v) => eur(v) }),
            c.hasClicks ? dailyBars(c.bars.map((b) => ({ date: b.date, value: b.clicks })), { label: "Link-kliks per dag", tip: (v) => `${nl(v)} kliks` }) : h("p", { class: "muted" }, "Kliks per dag: vanaf de volgende meting."),
          ),
          tableView(["Dag", "Uitgegeven", "Kliks"], c.bars.map((b) => [b.date, eur(b.spend), b.clicks == null ? "–" : nl(b.clicks)])),
        ]
      : null,
  );
}

export function adsBlock(s, now = new Date(), f = s?.freshness?.["roamgem-ads"]) {
  const m = adsModel(s, now, f);
  const sm = setupModel(s?.setup);
  const pm = previewModel(s?.preview);
  const rm = runModel(s, now, f);
  const buttons = [];
  if (sm.canStart) buttons.push(h("button", { class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/start", null, "De reclametest starten: €8 per dag, maximaal €168 in totaal?") }, "Start de test"));
  if (sm.canPause) buttons.push(h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/pause", null, "De hele reclametest pauzeren?") }, "Pauzeer"));
  const vm = verifyModel(s?.setup?.verify, now);
  if (s?.setup?.campaignId) buttons.push(h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/verify") }, "Nakijken in Meta"));
  const tm = retargetModel(s?.setup);
  if (tm?.canBuild) buttons.push(h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/retarget", null, "Retargeting opbouwen binnen dezelfde campagne (max €2 van de €8 per dag, zelfde limiet €168)?") }, "Retargeting opbouwen"));
  return h(
    "div",
    { class: "panel" },
    h("h2", {}, "Reclame op Instagram + Facebook (€8 per dag, 21 dagen)"),
    h("p", { class: rm.running ? "" : "muted" }, h("strong", {}, m.headline)),
    h("p", { class: "muted flush" }, `${m.budgetLine} · ${m.fresh} (elk half uur en als je kijkt; stopregels 3× per dag)`),
    h("p", { class: sm.status === "blocked" ? "live-note" : "" }, sm.text),
    buttons.length ? h("div", { class: "actions" }, buttons) : null,
    m.findings.length ? h("div", { class: "live-note" }, h("strong", {}, "Nu doen: "), h("ul", {}, m.findings.map((f) => h("li", {}, f)))) : null,
    tm
      ? h("section", { class: "ads-retarget", "aria-labelledby": "ads-retarget-h" },
          h("h3", { id: "ads-retarget-h" }, "Retargeting"),
          h("p", { class: tm.status === "blocked" ? "live-note" : "flush" }, tm.text),
          h("p", { class: "muted flush" }, tm.budget))
      : null,
    leadBlock(leadModel(s), now),
    vm ? verifyBlock(vm) : null,
    pm ? previewBlock(pm) : null,
    rm.running ? runBlock(rm) : null,
    rm.running && splitModel(s) ? splitBlock(splitModel(s)) : null,
    sm.paused.length ? h("div", {}, h("strong", {}, "Zelf uitgezet: "), h("ul", {}, sm.paused.map((t) => h("li", {}, t)))) : null,
    h("details", { class: "ads-rules" }, h("summary", {}, "Stopregels"), h("ul", {}, m.rules.map((r) => h("li", {}, `${r.open === true ? "⚠️ " : r.open === false ? "✓ " : ""}${r.text}`)))),
  );
}
