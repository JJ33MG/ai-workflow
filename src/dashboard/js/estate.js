// "Vastgoed" (Jarne, 1 Jan): the agent that gets to know 40 countries for the day he decides. Server text only as text nodes.
import { api, empty, fill, h, kpi, table, toast } from "./core.js";
import { answer, block, row, score, tabs } from "./calmPage.js";
import { openDoc } from "./docs.js";

const local = { data: null, drawn: "", open: new Set(), calc: null, key: "estate", tab: "cities" };
const VERDICT = { "Strong investment candidate": "Sterke kandidaat", "Potential investment candidate": "Mogelijke kandidaat", "Requires further research": "Eerst verder onderzoeken", "Speculative opportunity": "Speculatief", Reject: "Afgewezen" };
const SURE = { High: "hoog", Medium: "gemiddeld", Low: "laag", Insufficient: "te weinig bekend" };
const FIELD = { gross_yield_pct: "Bruto huurrendement", gross_yield_capital_pct: "Bruto huurrendement hoofdstad", buyer_costs_pct: "Aankoopkosten", seller_costs_pct: "Verkoopkosten", nonresident_ltv_pct: "Lening voor wie er niet woont", mortgage_rate_pct: "Hypotheekrente", rental_tax_pct: "Belasting op nettohuur", cgt_pct: "Belasting op winst na 6 jaar", property_tax_pct: "Eigendomstaks per jaar", price_eur_m2: "Prijs per m²", price_capital_eur_m2: "Prijs per m² hoofdstad", rent_capital_eur_m2_month: "Huur per m² per maand, hoofdstad", renovation_eur_m2: "Renovatie per m²", sales_per_1000: "Verkochte woningen per 1.000 inwoners", vacancy_pct: "Leegstand", hpi_1y_pct: "Woningprijs, 1 jaar", hpi_5y_pct: "Woningprijs, 5 jaar", hpi_10y_pct: "Woningprijs, 10 jaar", real_hpi_10y_pa: "Woningprijs boven inflatie, per jaar over 10 jaar", worst_price_fall_pct: "Grootste prijsdaling", price_to_income_vs_avg: "Prijs tegenover inkomen (100 = gewoon)", income_growth_pa: "Inkomensgroei per jaar", population_5y_pa: "Bevolkingsgroei per jaar", net_migration_per_1000: "Verhuizingen erbij per 1.000", rent_growth_3y_pa: "Huurgroei per jaar", unemployment_pct: "Werkloosheid", gdp_growth_3y_pa: "Economische groei per jaar",
  price_m2: "Prijs per m²", price_median_sold: "Middelste verkoopprijs", rent_m2_month: "Huur per m² per maand", price_change_1y_pct: "Woningprijs, 1 jaar", price_change_5y_pct: "Woningprijs, 5 jaar", rent_change_1y_pct: "Huur, 1 jaar", rent_change_5y_pct: "Huur, 5 jaar", students: "Studenten", homes_built_per_1000: "Nieuwe woningen per 1.000 inwoners", empty_homes_pct: "Leegstaande woningen, ook vakantiehuizen", days_on_market: "Dagen om te verkopen", price_cheap_area_m2: "Prijs per m², goedkope wijk", price_dear_area_m2: "Prijs per m², dure wijk", population: "Inwoners", income_per_head: "Inkomen per inwoner", income_growth_5y_pa: "Inkomensgroei per jaar", gdp_vs_country: "Economie per inwoner (100 = het land)", employment_growth_3y_pa: "Groei van het aantal banen per jaar" };
const CITY_TEXT = { demand: "Wie huurt hier?", employers: "Grootste werkgevers", study_health: "Universiteiten en ziekenhuizen", supply: "Genoeg woningen of te weinig?", neighbourhoods: "Wijken om te bekijken", infrastructure: "Nieuwe wegen en sporen", transport: "Openbaar vervoer", development: "Stadsvernieuwing", tourism: "Toerisme en vakantieverhuur", liquidity: "Hoe makkelijk verkoop je weer?", risks: "Grootste risico's", disproves: "Wanneer we afhaken" };
const TEXT = { letting_permission: "Mag je er kopen en verhuren?", foreign_ownership: "Kopen als buitenlander", rent_rules: "Huurregels", eviction: "Als een huurder niet betaalt", lending: "Lenen", short_term: "Verhuren aan toeristen", tax_treaty: "Belasting in Tsjechië", subdivision_energy: "Splitsen en energie", supply_demand: "Vraag en aanbod", best_cities: "Steden om te bekijken", risks: "Grootste risico's", disproves: "Wanneer we afhaken" };
const CAUTIOUS = new Set(["gross_yield_pct", "nonresident_ltv_pct", "sales_per_1000", "buyer_costs_pct", "seller_costs_pct", "property_tax_pct", "rental_tax_pct", "cgt_pct"]);
const num = (v, d = 1) => (v == null || !Number.isFinite(v) ? "onbekend" : Number(v).toLocaleString("nl-BE", { maximumFractionDigits: d }));
const eur = (v) => (v == null ? "onbekend" : `€${Math.round(v).toLocaleString("nl-BE")}`);
const day = (s) => new Date(s).toLocaleDateString("nl-BE", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Prague" });
const clock = (s) => new Date(s).toLocaleString("nl-BE", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
const site = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, x.hostname.replace(/^www\./, "")) : null; } catch { return null; } };
const list = (items) => h("ul", { class: "brein-list" }, items);
const unit = (u) => (!u || /^(0-3|100 )/.test(u) ? "" : u.startsWith("%") ? "%" : /^(eur|€)/i.test(u) ? " euro" : "");

function fact(key, f) {
  const two = site(f.url2), differs = f.value2 != null && f.value2 !== f.value;
  return h("li", {}, h("strong", {}, `${FIELD[key]}: ${num(f.value, 2)}${unit(f.unit)}`),
    differs ? h("p", { class: "flush" }, `Andere bron: ${num(f.value2, 2)}${unit(f.unit)}.${CAUTIOUS.has(key) ? " De voorzichtigste van de twee telt." : ""}`) : null,
    h("p", { class: "flush muted" }, `${f.period}${f.kind === "estimated" ? " · schatting" : f.kind === "judgement" ? " · ons oordeel" : ""} · `, site(f.url) ?? f.publisher, two ? " en " : "", two ?? ""),
    f.note ? h("p", { class: "flush muted" }, f.note) : null);
}

function country(c, place) {
  const s = c.scored, name = local.data.names[c.iso];
  const body = () => [
    s.score == null ? null : h("p", { class: "flush" }, `Zekerheid: ${SURE[s.confidence]}. De netto huur is een schatting voor belasting, na leegstand, beheer, onderhoud en vaste kosten.`),
    ...c.flags.map((f) => h("p", { class: "flush" }, h("strong", {}, f.kind === "stop" ? "Valt af: " : "Let op: "), f.text, " ", site(f.url) ?? "")),
    h("h3", {}, "Waarom deze punten"),
    points(s),
    h("h3", {}, "Regels en risico's"),
    texts(TEXT, c),
    h("h3", {}, "Alle cijfers met bron"),
    figures(c),
  ];
  return row(local, `land-${c.iso}`, place ? `${place}. ${name}` : name, s.score == null ? (c.flags.find((f) => f.kind === "stop")?.text ?? "Te weinig cijfers gevonden") : `${VERDICT[s.verdict]} · netto huur ${num(s.net?.beforeTax)}%`, body, s.score == null ? null : score(s.score));
}

const points = (s) => list(s.categories.map((k) => h("li", {}, h("strong", {}, `${k.name}: ${k.points == null ? "onbekend" : `${num(k.points)} van ${k.weight}`}`), h("p", { class: "flush muted" }, k.parts.map((p) => p.why).join(" · ")))));
const figures = (c) => list(Object.keys(FIELD).filter((k) => c.facts[k]).map((k) => fact(k, c.facts[k])));
const texts = (names, c) => list(Object.keys(names).filter((t) => c.texts[t]).map((t) => h("li", {}, h("strong", {}, names[t]), h("p", { class: "flush" }, c.texts[t].text), h("p", { class: "flush muted" }, c.texts[t].asOf ? `${c.texts[t].asOf} · ` : "", site(c.texts[t].url) ?? "zonder bron: ons oordeel"))));
function city(c, place) {
  const s = c.scored, land = local.data.names[c.iso], n = s.net;
  return row(local, `city-${c.id}`, place ? `${place}. ${c.name}` : c.name, s.score == null ? `${land} · nog te weinig cijfers` : `${land} · netto huur ${num(n?.beforeTax)}% · zekerheid ${SURE[s.confidence]}`, () => [
    n ? h("p", { class: "flush" }, `Bruto ${num(n.gross)}%. Na leegstand, beheer, onderhoud en vaste kosten naar schatting ${num(n.beforeTax)}%, en ${num(n.afterTax)}% na belasting.`) : null,
    s.score == null ? null : h("p", { class: "flush" }, `Ons oordeel: ${VERDICT[s.verdict].toLowerCase()}.`),
    h("h3", {}, "De stad"), texts(CITY_TEXT, c), h("h3", {}, "Waarom deze punten"), points(s), h("h3", {}, "Alle cijfers met bron"), figures(c)], s.score == null ? null : score(s.score));
}

const INPUTS = [["price", "Prijs", 150000], ["monthlyRent", "Huur per maand", 700], ["buyerCostsPct", "Aankoopkosten %", 8], ["renovation", "Renovatie", 0], ["ltvPct", "Lening, % van de prijs", 0], ["ratePct", "Rente %", 4.5], ["years", "Jaren houden", 10], ["growthPct", "Prijs groeit % per jaar", 0], ["rentGrowthPct", "Huur groeit % per jaar", 0], ["rentalTaxPct", "Belasting op huur %", 20], ["cgtPct", "Belasting op winst %", 15], ["sellerCostsPct", "Verkoopkosten %", 4]];
function calculator() {
  const out = h("div", { class: "stack", "aria-live": "polite" });
  const fields = INPUTS.map(([k, label, v]) => h("label", { class: "estate-field" }, h("span", {}, label), h("input", { name: k, type: "text", inputmode: "decimal", value: String(v).replace(".", ",") })));
  const form = h("form", { class: "estate-form", onsubmit: async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const r = await api("/api/estate/deal", { method: "POST", body: JSON.stringify(body) });
      out.replaceChildren(h("div", { class: "kpis" }, kpi("Zelf in te leggen", eur(r.equity), `totaal ${eur(r.totalInvestment)}`), kpi("Netto huurrendement", `${num(r.netYieldPct)}%`, `bruto ${num(r.grossYieldPct)}%, voor belasting`), kpi("Over per jaar", eur(r.annualCashFlow), "na lening en belasting, jaar 1"), kpi("Rendement per jaar", r.irrPct == null ? "niet te berekenen" : `${num(r.irrPct)}%`, "verkoop inbegrepen, na belasting"), kpi("Reserve nodig", eur(r.stress.reserveEur), "om het slechtste jaar te dragen")),
        table(["Als het tegenzit", "Rendement per jaar", "Slechtste jaar"], r.stress.cases.map((c) => h("tr", {}, h("td", {}, c.label), h("td", {}, c.irrPct == null ? "alles kwijt" : `${num(c.irrPct)}%`), h("td", {}, eur(c.worstYearCash))))));
    } catch (err) { if (err.message !== "unauthorized") toast(err.message); }
  } }, ...fields, h("button", { class: "btn btn-primary", type: "submit" }, "Reken uit"));
  return [h("p", { class: "muted flush" }, "Gerekend met 7% leegstand, 2% niet betaald, 10% beheer, 0,8% onderhoud en de andere vaste kosten. Een schatting, geen belofte; prijsgroei staat op nul tot jij iets invult."), form, out];
}

function draw(d) {
  const by = Object.fromEntries(d.countries.map((c) => [c.iso, c])), s = d.steady ?? {}, name = (iso) => d.names[iso];
  const why = (m) => m.because.map((b) => `${by[m.iso]?.scored.categories.find((c) => c.id === b.category)?.name ?? b.category} ${b.change > 0 ? "+" : ""}${num(b.change)}`).join(", ") || "anderen schoven op";
  const busy = s.quiet ? `Viel stil: ${s.quiet}. De bewaker start hem opnieuw.` : s.busy ? "Nu bezig met een ronde." : !s.started ? "Start binnen 20 minuten." : `${s.okAt ? `Laatste ronde klaar ${clock(s.okAt)}. ` : ""}${s.nextAt ? `Volgende ronde vanaf ${clock(s.nextAt)}.` : "Volgende ronde binnen 20 minuten."}`;
  // Made once: a refresh never wipes what he typed or what came out.
  local.calc ??= calculator();
  const cityBy = Object.fromEntries(d.cities.map((c) => [c.id, c])), strong = d.cityRank.filter((id) => cityBy[id].scored.verdict === "Strong investment candidate"), top = d.cityRank.filter((id) => cityBy[id].scored.verdict === "Potential investment candidate").slice(0, 3).map(name);
  const none = (t) => h("p", { class: "muted flush" }, t), sub = (t) => h("h3", {}, t);
  const view = tabs(local, [
    { id: "cities", label: "Steden", make: () => [
      block("De 30 steden vooraan", "Het cijfer rechts is de score op 100. Tik op een stad voor de uitleg en de bronnen.", ...d.cityRank.slice(0, 10).map((id, i) => city(cityBy[id], i + 1)), ...(d.cityRank.length > 10 ? [row(local, "city-more", "Plaats 11 tot 30", "de rest van de lijst", () => d.cityRank.slice(10, 30).map((id, i) => city(cityBy[id], i + 11)))] : []), ...(d.cityRank.length ? [] : [empty("De steden worden nog uitgezocht.")])),
      block("De andere onderzochte steden", null, row(local, "city-low", "Lager dan plaats 30", `${Math.max(0, d.cityRank.length - 30)} steden`, () => d.cityRank.slice(30).map((id, i) => city(cityBy[id], i + 31))), row(local, "city-unknown", "Te weinig zeker", `${d.cityUnknown.length} steden; een hoge score op weinig cijfers telt hier niet mee`, () => d.cityUnknown.map((id) => city(cityBy[id])))),
      h("div", { class: "panel" }, h("h2", {}, "Hoe ver staat hij?"), h("div", { class: "kpis" }, kpi("Klaar om te beslissen", `${d.ready.pct}%`, `${d.ready.sure} van ${d.ready.of} beslissende cijfers over de landen staan op twee bronnen`, { pct: d.ready.pct }), kpi("Vandaag gebruikt", `€${num((s.spentCents ?? 0) / 100, 2)}`, `hoogstens €${((s.capCents ?? 0) / 100).toFixed(2).replace(".", ",")} per dag`)),
        h("div", { class: "wealth-line" }, h("button", { type: "button", class: "btn", onclick: () => openDoc("vastgoed-fase-2") }, "Rapport over de steden"), h("button", { type: "button", class: "btn", onclick: () => openDoc("vastgoed-fase-1") }, "Rapport over de landen")))] },
    { id: "lands", label: "Landen", make: () => [
      block("Alle landen op volgorde", "De code telt de punten, nooit een AI-model. Een goede stad kan anders uitvallen dan haar land.", ...(d.ranked.length ? d.ranked.map((iso, i) => country(by[iso], i + 1)) : [empty("Nog geen rangschikking.")])),
      block("Niet in de lijst", null, row(local, "stop", "Afgevallen", `${d.stopped.length} landen waar kopen of verhuren niet mag of te streng is`, () => d.stopped.map((iso) => country(by[iso]))), row(local, "unknown", "Te weinig bekend", `${d.unknown.length} landen`, () => d.unknown.map((iso) => country(by[iso]))))] },
    { id: "calc", label: "Rekenen", make: () => [h("div", { class: "panel" }, h("h2", {}, "Reken zelf een woning na"), ...local.calc)] },
    { id: "news", label: "Nieuws", make: () => [block("Wat hij bijleerde", null,
      row(local, "n-rules", "Nieuws over regels en belasting", d.news.length ? `${name(d.news[0].iso)}: ${d.news[0].title}` : "nog niets gelezen", () => [d.news.length ? list(d.news.slice(0, 10).map((n) => h("li", {}, h("strong", {}, `${name(n.iso)}: ${n.title}`), h("p", { class: "flush" }, n.what), h("p", { class: "flush muted" }, `${n.date} · `, site(n.url) ?? "")))) : none("Nog geen nieuws gelezen.")]),
      row(local, "n-moves", "Landen die verschoven", d.moves.length ? `laatst op ${day(d.moves[0].day)}` : "nog niets verschoven", () => [d.moves.length ? list(d.moves.slice(0, 5).flatMap((m) => m.moves.slice(0, 6).map((x) => h("li", {}, h("strong", {}, `${name(x.iso)}: plaats ${x.from} → ${x.to}`), h("p", { class: "flush muted" }, `${day(m.day)} · ${why(x)}`))))) : none("Nog niets verschoven sinds de eerste rangschikking.")]),
      row(local, "n-conf", "Bronnen die elkaar tegenspreken", `${d.conflicts.length} gevonden in zijn eigen rondes`, () => [d.conflicts.length ? list(d.conflicts.slice(0, 10).map((c) => h("li", {}, h("strong", {}, `${name(c.iso)}, ${(FIELD[c.field] ?? c.field).toLowerCase()}`), h("p", { class: "flush" }, `${num(c.a.value, 2)} bij `, site(c.a.url) ?? "", ` en ${num(c.b.value, 2)} bij `, site(c.b.url) ?? "")))) : none("Nog geen.")]),
      row(local, "n-back", "Welke signalen kwamen vroeger uit?", "wat stond er vóór stijgende prijzen", () => [none("1 is altijd, 0 is toeval, onder 0 is omgekeerd."), d.backtest.length ? list(d.backtest.map((b) => h("li", {}, h("strong", {}, `${b.label}: ${num(b.correlation, 2)}`), h("p", { class: "flush muted" }, `${b.periods.map((p, i) => `${p}: ${num(b.each[i], 2)}`).join(" · ")} · ${b.countries} landen`)))) : none("Nog niet getest.")]),
      row(local, "n-mem", "Zijn geheugen", `${d.memory.rows.toLocaleString("nl-BE")} cijfers en regels`, () => [none(d.memory.since ? `Sinds ${day(d.memory.since)}. Niets gaat weg.` : "Nog leeg.")]))] },
  ]);
  fill("estate-body", answer({ page: "Vastgoed", title: strong.length ? `${strong.slice(0, 3).map(name).join(", ")}: ${strong.length === 1 ? "sterke kandidaat" : "sterke kandidaten"}.` : "Nog geen sterke kandidaat.",
    text: strong.length ? "Bekijk eerst de risico's en de cijfers met één bron voor je iets beslist." : top.length ? `De beste mogelijke kandidaten nu: ${top.slice(0, -1).join(", ")} en ${top.at(-1)}. Je hoeft nu niets te doen: hij zoekt verder tot de cijfers zeker zijn.` : "De eerste rangschikking komt eraan.",
    note: `Hij koopt niets en neemt nooit contact op met een verkoper. ${busy}` }), view.el);
}

export async function renderEstate() {
  try {
    const d = await api("/api/estate");
    // Redrawn only when something changed, so what he typed or opened stays.
    const same = JSON.stringify(d);
    if (same === local.drawn) return;
    local.drawn = same; local.data = d;
    draw(d);
  } catch (err) { if (err.message !== "unauthorized" && !local.data) fill("estate-body", empty(`Laden mislukt: ${err.message}`)); }
}
