// "Vastgoed" (Jarne, 1 Jan): the agent that gets to know 40 countries for the day he decides. Server text only as text nodes.
import { api, empty, fill, h, kpi, table, toast } from "./core.js";
import { answer, block, row, score, tabs } from "./calmPage.js";
import { openDoc } from "./docs.js";

const local = { plans: new Map(), own: 100000, data: null, drawn: "", open: new Set(), calc: null, key: "estate", tab: "cities" };
const VERDICT = { "Strong investment candidate": "Sterke kandidaat", "Potential investment candidate": "Mogelijke kandidaat", "Requires further research": "Eerst verder onderzoeken", "Speculative opportunity": "Speculatief", Reject: "Afgewezen" };
const SURE = { High: "hoog", Medium: "gemiddeld", Low: "laag", Insufficient: "te weinig bekend" };
const FIELD = { gross_yield_pct: "Bruto huurrendement", gross_yield_capital_pct: "Bruto huurrendement hoofdstad", buyer_costs_pct: "Aankoopkosten", seller_costs_pct: "Verkoopkosten", nonresident_ltv_pct: "Lening voor wie er niet woont", mortgage_rate_pct: "Hypotheekrente", rental_tax_pct: "Belasting op nettohuur", cgt_pct: "Belasting op winst na 6 jaar", property_tax_pct: "Eigendomstaks per jaar", price_eur_m2: "Prijs per m²", price_capital_eur_m2: "Prijs per m² hoofdstad", rent_capital_eur_m2_month: "Huur per m² per maand, hoofdstad", renovation_eur_m2: "Renovatie per m²", sales_per_1000: "Verkochte woningen per 1.000 inwoners", vacancy_pct: "Leegstand", hpi_1y_pct: "Woningprijs, 1 jaar", hpi_5y_pct: "Woningprijs, 5 jaar", hpi_10y_pct: "Woningprijs, 10 jaar", real_hpi_10y_pa: "Woningprijs boven inflatie, per jaar over 10 jaar", worst_price_fall_pct: "Grootste prijsdaling", price_to_income_vs_avg: "Prijs tegenover inkomen (100 = gewoon)", income_growth_pa: "Inkomensgroei per jaar", population_5y_pa: "Bevolkingsgroei per jaar", net_migration_per_1000: "Verhuizingen erbij per 1.000", rent_growth_3y_pa: "Huurgroei per jaar", unemployment_pct: "Werkloosheid", gdp_growth_3y_pa: "Economische groei per jaar",
  price_m2: "Prijs per m²", price_median_sold: "Middelste verkoopprijs", rent_m2_month: "Huur per m² per maand", price_change_1y_pct: "Woningprijs, 1 jaar", price_change_5y_pct: "Woningprijs, 5 jaar", rent_change_1y_pct: "Huur, 1 jaar", rent_change_5y_pct: "Huur, 5 jaar", students: "Studenten", homes_built_per_1000: "Nieuwe woningen per 1.000 inwoners", empty_homes_pct: "Leegstaande woningen, ook vakantiehuizen", days_on_market: "Dagen om te verkopen", price_cheap_area_m2: "Prijs per m², goedkope wijk", price_dear_area_m2: "Prijs per m², dure wijk", population: "Inwoners", income_per_head: "Inkomen per inwoner", income_growth_5y_pa: "Inkomensgroei per jaar", gdp_vs_country: "Economie per inwoner (100 = het land)", employment_growth_3y_pa: "Groei van het aantal banen per jaar" };
const CITY_TEXT = { demand: "Wie huurt hier?", employers: "Grootste werkgevers", study_health: "Universiteiten en ziekenhuizen", supply: "Genoeg woningen of te weinig?", neighbourhoods: "Wijken om te bekijken", infrastructure: "Nieuwe wegen en sporen", transport: "Openbaar vervoer", development: "Stadsvernieuwing", tourism: "Toerisme en vakantieverhuur", liquidity: "Hoe makkelijk verkoop je weer?", risks: "Grootste risico's", disproves: "Wanneer we afhaken", checked: "Zelf nagerekend" };
const TEXT = { letting_permission: "Mag je er kopen en verhuren?", foreign_ownership: "Kopen als buitenlander", rent_rules: "Huurregels", eviction: "Als een huurder niet betaalt", lending: "Lenen", short_term: "Verhuren aan toeristen", tax_treaty: "Belasting in Tsjechië", subdivision_energy: "Splitsen en energie", supply_demand: "Vraag en aanbod", best_cities: "Steden om te bekijken", risks: "Grootste risico's", disproves: "Wanneer we afhaken" };
Object.assign(FIELD, { rent_1room: "Huur, klein appartement", rent_2room: "Huur, twee kamers", rent_3room: "Huur, drie kamers", rent_student_room: "Huur van een studentenkamer", rent_student_studio: "Huur van een studentenstudio", coliving_room_month: "Huur van een kamer in een gedeelde woning", weeks_to_let: "Weken tot er een huurder is", occupancy_pct: "Verhuurde woningen", short_term_night_eur: "Prijs per nacht, toeristen", short_term_occupancy_pct: "Bezette nachten, toeristen", management_fee_pct: "Beheerder, gewone verhuur", management_fee_short_term_pct: "Beheerder, toeristen", rent_to_income_pct: "Deel van het inkomen dat naar huur gaat", sales_change_1y_pct: "Aantal verkopen, 1 jaar", permits_change_1y_pct: "Bouwvergunningen, 1 jaar", mortgage_lending_change_1y_pct: "Nieuwe woonleningen, 1 jaar", new_homes_for_sale_change_pct: "Nieuwe woningen te koop, 1 jaar", asking_to_sold_gap_pct: "Verschil tussen vraagprijs en verkoopprijs", gdp_forecast_pct: "Verwachte economische groei", wage_growth_1y_pct: "Loongroei, 1 jaar", population_forecast_pct: "Verwachte verandering van de bevolking",
  price_flat_sold: "Middelste verkoopprijs van een appartement", price_flat_all: "Middelste vraagprijs van een appartement", price_flat_1bed: "Vraagprijs, één slaapkamer", price_flat_2bed: "Vraagprijs, twee slaapkamers", price_terrace_sold: "Middelste verkoopprijs van een rijhuis", rent_flat_month: "Huur van een appartement per maand", rent_flat_1bed_month: "Huur, één slaapkamer", rent_flat_2bed_month: "Huur, twee slaapkamers", rent_month: "Gemiddelde huur per maand" });
Object.assign(CITY_TEXT, { supply_pipeline: "Wat wordt er gebouwd?", investor_demand: "Kopen andere beleggers hier?", seller_power: "Wie staat sterk: koper of verkoper?", sentiment: "Hoe kijkt de markt ernaar?", jobs: "Banen die komen of gaan", universities: "Universiteiten", migration: "Wie komt en wie vertrekt", government_plans: "Plannen van de overheid", short_term_seasonality: "Drukke en stille maanden" });
const AREA_TEXT = { why: "Waarom deze wijk", tenants: "Wie huurt hier?", regeneration: "Wat wordt er vernieuwd?", new_build: "Nieuwbouw", transport: "Vervoer", study_health: "Scholen en ziekenhuizen", safety: "Veiligheid", reputation: "Hoe staat de wijk bekend?", risks: "Risico's" };
/** The dossier of a land: chapter, then what is in it. Numbers and texts share one name per line. */
const DOSSIER = [
  ["renovation", "Renoveren", "wat werken kosten en wat mag", { cosmetic_m2: "Opfrissen, per m²", medium_m2: "Gewone renovatie, per m²", full_m2: "Volledige renovatie, per m²", structural_m2: "Met muren en dak, per m²", bathroom: "Badkamer", kitchen: "Keuken", electrical: "Elektriciteit", plumbing: "Leidingen", heating: "Verwarming", windows: "Ramen", roof_m2: "Dak, per m²", labour_hour: "Uurloon", architect_pct: "Architect", contractors: "Aannemers vinden", permits: "Vergunningen", energy_rules: "Regels over energie", fire_safety: "Brandveiligheid", subdivision: "Een woning opdelen", conversion: "Kantoor of winkel ombouwen", subsidies: "Premies" }],
  ["finance", "Lenen", "welke bank, hoeveel en tegen welke rente", { who_lends: "Welke bank leent?", nonresident_ltv_pct: "Hoogstens te lenen als je er niet woont", rate_nonresident_pct: "Rente als je er niet woont", fixed_or_variable: "Vaste of wisselende rente", max_years: "Hoelang", debt_to_income_pct: "Hoogste aflossing tegenover je inkomen", early_repayment_pct: "Kosten om vroeger af te lossen", rental_income_counted: "Telt de huur mee?", multiple_homes: "Meerdere woningen", alternatives: "Andere wegen" }],
  ["tax", "Belasting", "bij kopen, verhuren en verkopen, en in Tsjechië", { treaty_czechia: "Wat Tsjechië er nog bij vraagt", transfer_tax_pct: "Belasting bij aankoop", notary_pct: "Notaris", registration_pct: "Inschrijving", agent_buyer_pct: "Makelaar, als koper", agent_seller_pct: "Makelaar, als verkoper", vat: "Btw", annual_tax_pct: "Belasting per jaar", rental_tax_pct: "Belasting op huur", rental_tax_how: "Hoe de huur belast wordt", cgt_short_pct: "Belasting op winst, snel verkopen", cgt_long_pct: "Belasting op winst, lang houden", cgt_free_after_years: "Winst vrij na", inheritance_pct: "Erfbelasting", inheritance: "Erven", company: "Kopen met een bedrijf", filing: "Aangifte" }],
  ["rules", "Regels voor verhuurders", "huurders, waarborg en vergunningen", { letting_licence: "Vergunning om te verhuren", tenant_protection: "Bescherming van de huurder", rent_control: "Mag je de huur verhogen?", eviction: "Als een huurder niet betaalt", deposit: "Waarborg", short_term_permits: "Verhuren aan toeristen", coliving: "Kamers verhuren" }],
  ["strategies", "Manieren om te kopen", "wat hier kan en wat niet", { student: "Studenten", holiday: "Toeristen", multi_unit: "Een heel gebouw", flipping: "Opknappen en verkopen", distressed: "Verwaarloosd of veiling", conversion: "Kantoor of winkel ombouwen" }],
];
const CAUTIOUS = new Set(["gross_yield_pct", "nonresident_ltv_pct", "sales_per_1000", "buyer_costs_pct", "seller_costs_pct", "property_tax_pct", "rental_tax_pct", "cgt_pct"]);
const num = (v, d = 1) => (v == null || !Number.isFinite(v) ? "onbekend" : Number(v).toLocaleString("nl-BE", { maximumFractionDigits: d }));
const eur = (v) => (v == null ? "onbekend" : `€${Math.round(v).toLocaleString("nl-BE")}`);
const day = (s) => new Date(s).toLocaleDateString("nl-BE", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Prague" });
const clock = (s) => new Date(s).toLocaleString("nl-BE", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
const site = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, x.hostname.replace(/^www\./, "")) : null; } catch { return null; } };
const list = (items) => h("ul", { class: "brein-list" }, items);
const unit = (u, whole) => (!u || /^(0-3|100 )/.test(u) ? "" : whole ? (u.startsWith("%") ? u : ` ${u}`) : u.startsWith("%") ? "%" : /^(eur|€)/i.test(u) ? " euro" : "");
const pct = (v) => (v == null ? "onbekend" : `${num(v)}%`);

function fact(key, f, label) {
  const two = site(f.url2), differs = f.value2 != null && f.value2 !== f.value;
  return h("li", {}, h("strong", {}, `${label ?? FIELD[key]}: ${num(f.value, 2)}${unit(f.unit, !!label)}`),
    differs ? h("p", { class: "flush" }, `Andere bron: ${num(f.value2, 2)}${unit(f.unit)}.${CAUTIOUS.has(key) ? " De voorzichtigste van de twee telt." : ""}`) : null,
    h("p", { class: "flush muted" }, `${f.period}${f.kind === "estimated" ? " · schatting" : f.kind === "judgement" ? " · ons oordeel" : ""} · `, site(f.url) ?? f.publisher, two ? " en " : "", two ?? ""),
    f.note ? h("p", { class: "flush muted" }, f.note) : null);
}

/** Everything found for one land, per chapter; only the lands of the cities on top have it. */
const dossier = (c) => DOSSIER.map(([part, title, sub, names]) => {
  const keys = Object.keys(names).filter((k) => c.facts[`${part}:${k}`] || c.texts[`${part}:${k}`]);
  return keys.length ? row(local, `dos-${c.iso}-${part}`, title, sub, () => [list(keys.flatMap((k) => { const f = c.facts[`${part}:${k}`], t = c.texts[`${part}:${k}`]; return [f ? fact(k, f, names[k]) : null, t ? textItem(names[k], t) : null]; }).filter(Boolean))]) : null;
});
const textItem = (title, t) => h("li", {}, h("strong", {}, title), h("p", { class: "flush" }, t.text), h("p", { class: "flush muted" }, t.asOf ? `${t.asOf} · ` : "", site(t.url) ?? "zonder bron: ons oordeel"));

/** Worked out on the server when he opens it; kept until the page is loaded again. */
function later(key, url, make) {
  const box = h("div", {}, h("p", { class: "muted flush" }, "Even rekenen…"));
  const put = (d) => box.replaceChildren(...make(d).flat().filter((n) => n != null));
  if (local.plans.has(key)) put(local.plans.get(key));
  else api(url).then((d) => { local.plans.set(key, d); put(d); }, (err) => { if (err.message !== "unauthorized") box.replaceChildren(h("p", { class: "flush" }, `Laden mislukt: ${err.message}. Klap de rij dicht en weer open.`)); });
  return box;
}
const YES = { yes: "Ja", no: "Nee", unknown: "Nog niet zeker" };
const questions = (a) => list(a.map((x) => h("li", {}, h("strong", {}, `${x.name} ${YES[x.ok]}`), h("p", { class: "flush muted" }, x.why))));
const perYear = (v) => (v == null ? "niet te berekenen" : `${num(v)}% per jaar`);

function home(x, where) {
  const right = x.score == null ? null : score(x.score);
  return row(local, `home-${where}-${x.id}`, `${local.data.names[x.city] ?? x.city}, ${x.area || "wijk onbekend"}: ${eur(x.priceEur)}`, `${x.sizeM2 ? `${num(x.sizeM2, 0)} m² · ` : ""}${VERDICT[x.verdict].toLowerCase()}`, () => [
    h("p", { class: "flush" }, "De advertentie: ", site(x.url) ?? "geen link"), x.note ? h("p", { class: "flush" }, x.note) : null,
    ...x.warnings.map((w) => h("p", { class: "flush" }, h("strong", {}, "Let op: "), w)),
    x.score == null ? null : table(["", "Naar schatting"], [
      ["Totaal met kosten en werken", eur(x.total)], ["Huur per maand", eur(x.rentMonth)], ["Over per jaar, na belasting", eur(x.cashYear)], ["Netto huur, na belasting", pct(x.netAfterTaxPct)], ["Rendement over 10 jaar", perYear(x.irrPct)], ["Als de prijzen dalen", perYear(x.irrBadPct)], ["Prijs tegenover de buurt", `${x.versusMarketPct > 0 ? "+" : ""}${num(x.versusMarketPct, 0)}%`], [`Hoogste prijs voor ${num(x.targetPct, 0)}% netto`, eur(x.maxPrice)], ["Geld apart te houden", eur(x.reserve)],
    ].map(([a, b]) => h("tr", {}, h("td", {}, a), h("td", {}, b)))),
    x.answers.length ? row(local, `home-${where}-${x.id}-q`, "De tien vragen", "waarom dit oordeel", () => [questions(x.answers)]) : null,
    h("p", { class: "flush muted" }, `Gezien op ${day(x.researched)} bij ${x.portal}. Open de link om te zien of ze er nog staat.`)], right);
}

const areaRow = (a) => row(local, `area-${a.id}`, a.name, `${a.kindName}${a.netAfterTaxPct == null ? "" : ` · netto huur ${num(a.netAfterTaxPct)}%${a.rentKnown ? "" : " (huur geschat)"}`}`, () => [
  a.score == null ? h("p", { class: "flush" }, "Nog te weinig cijfers voor een score.") : h("p", { class: "flush" }, `Zekerheid: ${SURE[a.confidence]}. ${a.indexPct == null ? "" : `De prijs is ${num(a.indexPct, 0)} tegenover 100 voor de middelste wijk.`}`),
  list(Object.keys(AREA_TEXT).filter((k) => a.texts[k]).map((k) => textItem(AREA_TEXT[k], a.texts[k]))), figures(a)], a.score == null ? null : score(a.score));

function planRows(p) {
  const k = `plan-${p.id}`, T = p.timing;
  const when = row(local, `${k}-when`, "Is het nu een goed moment?", T.name, () => [list(T.signals.map((s) => h("li", {}, h("p", { class: "flush" }, s)))), T.room ? h("p", { class: "flush" }, T.room) : null, h("p", { class: "flush muted" }, "Niemand weet wanneer een prijs het laagst staat. Dit zegt alleen wat de cijfers nu tonen.")]);
  if (!p.known) return [when];
  const M = p.market, best = [...p.strategies].filter((s) => s.irrPct != null).sort((a, b) => b.irrPct - a.irrPct)[0];
  return [
    h("p", { class: "flush" }, `Een gewone woning van 45 m² kost hier ongeveer ${eur(p.price)}. Kopen en tien jaar verhuren geeft naar schatting ${perYear(p.committee.irrPct)}, en ${perYear(p.committee.irrBadPct)} als de prijzen dalen.`),
    h("div", { class: "calm-rows" }, ...[
      p.areas.length || p.avoid.length ? row(local, `${k}-areas`, "Wijken", p.areas.length ? `vooraan: ${p.areas.slice(0, 2).map((a) => a.name).join(" en ")}` : "nog geen goede gevonden", () => [...p.areas.map(areaRow), p.avoid.length ? h("h3", {}, "Liever niet") : null, ...p.avoid.map(areaRow)]) : null,
      p.homes.length ? row(local, `${k}-homes`, "Woningen te koop", `${p.homes.length} gevonden, nog niet bevestigd`, () => p.homes.map((x) => home(x, "city"))) : null,
      when,
      row(local, `${k}-how`, "Wat levert elke aanpak op?", best ? `hoogst op papier: ${best.name.toLowerCase()}` : "nog te weinig cijfers", () => [h("p", { class: "flush muted" }, "Schattingen per jaar over tien jaar, na kosten en belasting. Verhuur per kamer of per nacht is veel meer werk en de cijfers zijn minder zeker."), list(p.strategies.map((s) => h("li", {}, h("strong", {}, `${s.name}: ${s.irrPct != null ? perYear(s.irrPct) : s.needsDiscountPct != null ? (s.needsDiscountPct >= 95 ? "loont hier niet" : `pas vanaf ${num(s.needsDiscountPct, 0)}% korting`) : "niet te berekenen"}`), h("p", { class: "flush muted" }, s.why || (M.holiday || s.id !== "holiday" ? `Ontbreekt: ${s.missing.join(", ")}.` : "Dat mag nu niet in een gewone woning.")))))]),
      row(local, `${k}-loan`, "Met of zonder lening", M.ltv == null ? "geen bank bevestigd die leent aan wie er niet woont" : `hoogstens ${num(M.ltv, 0)}% volgens bronnen`, () => [M.ltv == null ? h("p", { class: "flush" }, "We rekenen daarom met eigen geld. Vraag het altijd eerst schriftelijk aan een bank.") : null, table(["Eigen geld", "Zelf nodig", "Over per jaar", "Rendement"], p.leverage.filter((l) => l.available).map((l) => h("tr", {}, h("td", {}, `${l.equityPct}%`), h("td", {}, eur(l.equity)), h("td", {}, eur(l.cashYear)), h("td", {}, perYear(l.irrPct)))))]),
      row(local, `${k}-exit`, "Weer verkopen", `reken op ongeveer ${p.exits[0].months} maanden`, () => [table(["Wanneer", "Houd je over", "Rendement"], p.exits.filter((e) => e.irrPct != null).map((e) => h("tr", {}, h("td", {}, e.name), h("td", {}, eur(e.netProceeds)), h("td", {}, perYear(e.irrPct)))))]),
      row(local, `${k}-q`, "De tien vragen", VERDICT[p.committee.verdict].toLowerCase(), () => [questions(p.committee.answers)]),
    ].filter(Boolean)),
  ];
}

/** His own amount: what it buys, and where. */
function budget() {
  const out = h("div", { "aria-live": "polite" }), input = h("input", { name: "own", type: "text", inputmode: "numeric", value: String(local.own) });
  const show = () => out.replaceChildren(later(`own-${local.own}`, `/api/estate/budget?own=${local.own}`, (b) => [
    b.you.spare == null ? null : h("p", { class: "flush" }, `Volgens je antwoorden bij Beleggen kun je ${eur(b.you.spare)} missen${b.you.loanMonth == null ? "" : `, en mag een lening hoogstens ongeveer ${eur(b.you.loanMonth)} per maand kosten`}.`),
    b.best.length ? list(b.best.map((x) => h("li", {}, h("strong", {}, `${x.name}: ${num(x.cash.sizeM2, 0)} m² voor ${eur(x.cash.price)}`), h("p", { class: "flush muted" }, `Naar schatting ${perYear(x.cash.irrPct)}; ${perYear(x.cash.irrBadPct)} als de prijzen dalen.`)))) : h("p", { class: "flush" }, "Met dit bedrag vonden we geen stad waar een woning van minstens 25 m² past."),
    b.best.length ? h("p", { class: "flush muted" }, "Zonder lening, tien jaar verhuren, na alle kosten en belasting. Er blijft geld apart voor tegenvallers.") : null,
    b.shapes ? row(local, "own-shapes", "Eén woning of meerdere?", `gerekend voor ${b.shapes.city}`, () => [list(b.shapes.rows.map((r) => h("li", {}, h("strong", {}, `${r.name}${r.irrPct == null ? "" : `: ${perYear(r.irrPct)}`}`), h("p", { class: "flush muted" }, r.why))))]) : null]));
  const go = (v) => { const n = Math.round(Number(String(v).replace(/[^0-9]/g, ""))); if (n < 20000 || n > 2000000) return toast("Geef een bedrag tussen 20.000 en 2.000.000 euro"); local.own = n; input.value = String(n); show(); };
  show();
  return [h("form", { class: "estate-form", onsubmit: (e) => { e.preventDefault(); go(input.value); } }, h("label", { class: "estate-field" }, h("span", {}, "Eigen geld in euro"), input), h("button", { class: "btn btn-primary", type: "submit" }, "Toon")),
    h("div", { class: "wealth-line" }, local.data.budgets.map((b) => h("button", { type: "button", class: "btn", onclick: () => go(b) }, eur(b)))), out];
}

function country(c, place) {
  const s = c.scored, name = local.data.names[c.iso];
  const body = () => [
    s.score == null ? null : h("p", { class: "flush" }, `Zekerheid: ${SURE[s.confidence]}. De netto huur is een schatting voor belasting, na leegstand, beheer, onderhoud en vaste kosten.`),
    ...c.flags.map((f) => h("p", { class: "flush" }, h("strong", {}, f.kind === "stop" ? "Valt af: " : "Let op: "), f.text, " ", site(f.url) ?? "")),
    ...dossier(c),
    row(local, `land-${c.iso}-t`, "Regels en risico's in het kort", null, () => [texts(TEXT, c)]),
    row(local, `land-${c.iso}-p`, "Waarom deze punten", null, () => [points(s)]),
    row(local, `land-${c.iso}-f`, "Alle cijfers met bron", null, () => [figures(c)]),
  ];
  return row(local, `land-${c.iso}`, place ? `${place}. ${name}` : name, s.score == null ? (c.flags.find((f) => f.kind === "stop")?.text ?? "Te weinig cijfers gevonden") : `${VERDICT[s.verdict]} · netto huur ${num(s.net?.beforeTax)}%`, body, s.score == null ? null : score(s.score));
}

const points = (s) => list(s.categories.map((k) => h("li", {}, h("strong", {}, `${k.name}: ${k.points == null ? "onbekend" : `${num(k.points)} van ${k.weight}`}`), h("p", { class: "flush muted" }, k.parts.map((p) => p.why).join(" · ")))));
const figures = (c) => list(Object.keys(FIELD).filter((k) => c.facts[k]).map((k) => fact(k, c.facts[k])));
const texts = (names, c) => list(Object.keys(names).filter((t) => c.texts[t]).map((t) => textItem(names[t], c.texts[t])));
function city(c, place) {
  const s = c.scored, land = local.data.names[c.iso], n = s.net;
  return row(local, `city-${c.id}`, place ? `${place}. ${c.name}` : c.name, s.score == null ? `${land} · nog te weinig cijfers` : `${land} · netto huur ${num(n?.beforeTax)}% · zekerheid ${SURE[s.confidence]}`, () => [
    n ? h("p", { class: "flush" }, `Bruto ${num(n.gross)}%. Na leegstand, beheer, onderhoud en vaste kosten naar schatting ${num(n.beforeTax)}%, voor belasting.`) : null,
    later(`city-${c.id}`, `/api/estate/plan?city=${encodeURIComponent(c.id)}`, planRows),
    row(local, `city-${c.id}-t`, "Over de stad", "huurders, werk, bouwplannen en risico's", () => [texts(CITY_TEXT, c)]), row(local, `city-${c.id}-p`, "Waarom deze punten", null, () => [points(s)]), row(local, `city-${c.id}-f`, "Alle cijfers met bron", null, () => [figures(c)])], s.score == null ? null : score(s.score));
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
  const why = (m) => m.because.map((b) => `${(by[m.iso] ?? d.cities.find((c) => c.id === m.iso))?.scored.categories.find((c) => c.id === b.category)?.name ?? b.category} ${b.change > 0 ? "+" : ""}${num(b.change)}`).join(", ") || "anderen schoven op";
  const busy = s.quiet ? `Viel stil: ${s.quiet}. De bewaker start hem opnieuw.` : s.busy ? "Nu bezig met een ronde." : !s.started ? "Start binnen 20 minuten." : `${s.okAt ? `Laatste ronde klaar ${clock(s.okAt)}. ` : ""}${s.nextAt ? `Volgende ronde vanaf ${clock(s.nextAt)}.` : "Volgende ronde binnen 20 minuten."}`;
  // Made once: a refresh never wipes what he typed or what came out.
  local.calc ??= calculator(); local.own_ ??= budget();
  const cityBy = Object.fromEntries(d.cities.map((c) => [c.id, c])), strong = d.cityRank.filter((id) => d.passed[id] === "Strong investment candidate"), top = d.cityRank.slice(0, 3).map(name), maybe = d.cityRank.filter((id) => d.passed[id] === "Potential investment candidate").map(name);
  const none = (t) => h("p", { class: "muted flush" }, t), sub = (t) => h("h3", {}, t);
  const view = tabs(local, [
    { id: "cities", label: "Steden", make: () => [
      block("De 30 steden vooraan", "Het cijfer rechts is de score op 100. Tik op een stad voor de uitleg en de bronnen.", ...d.cityRank.slice(0, 10).map((id, i) => city(cityBy[id], i + 1)), ...(d.cityRank.length > 10 ? [row(local, "city-more", "Plaats 11 tot 30", "de rest van de lijst", () => d.cityRank.slice(10, 30).map((id, i) => city(cityBy[id], i + 11)))] : []), ...(d.cityRank.length ? [] : [empty("De steden worden nog uitgezocht.")])),
      block("Woningen die te koop stonden", "Echte advertenties, door de code nagerekend. We konden niet nakijken of ze er nog staan.", ...(d.homes.length ? [row(local, "homes", `${d.homes.length} woningen in ${new Set(d.homes.map((x) => x.city)).size} steden`, `${d.homes.filter((x) => x.verdict !== "Reject").length} verder te onderzoeken, beste eerst`, () => d.homes.filter((x) => x.verdict !== "Reject").slice(0, 20).map((x) => home(x, "all"))), row(local, "homes-no", "Afgewezen", "te duur, te weinig huur of in een wijk die we afraden", () => d.homes.filter((x) => x.verdict === "Reject").map((x) => home(x, "no")))] : [empty("Nog geen gevonden.")])),
      block("De andere onderzochte steden", null, row(local, "city-low", "Lager dan plaats 30", `${Math.max(0, d.cityRank.length - 30)} steden`, () => d.cityRank.slice(30).map((id, i) => city(cityBy[id], i + 31))), row(local, "city-unknown", "Te weinig zeker", `${d.cityUnknown.length} steden; een hoge score op weinig cijfers telt hier niet mee`, () => d.cityUnknown.map((id) => city(cityBy[id])))),
      h("div", { class: "panel" }, h("h2", {}, "Hoe ver staat hij?"), h("div", { class: "kpis" }, kpi("Klaar om te beslissen", `${d.ready.pct}%`, `${d.ready.sure} van ${d.ready.of} beslissende cijfers over de landen staan op twee bronnen`, { pct: d.ready.pct }), kpi("Vandaag gebruikt", `€${num((s.spentCents ?? 0) / 100, 2)}`, `hoogstens €${((s.capCents ?? 0) / 100).toFixed(2).replace(".", ",")} per dag`)),
        h("div", { class: "wealth-line" }, h("button", { type: "button", class: "btn btn-primary", onclick: () => openDoc("vastgoed-eindrapport") }, "Eindrapport"), h("button", { type: "button", class: "btn", onclick: () => openDoc("vastgoed-fase-2") }, "Rapport over de steden"), h("button", { type: "button", class: "btn", onclick: () => openDoc("vastgoed-fase-1") }, "Rapport over de landen")))] },
    { id: "lands", label: "Landen", make: () => [
      block("Alle landen op volgorde", "De code telt de punten, nooit een AI-model. Een goede stad kan anders uitvallen dan haar land.", ...(d.ranked.length ? d.ranked.map((iso, i) => country(by[iso], i + 1)) : [empty("Nog geen rangschikking.")])),
      block("Niet in de lijst", null, row(local, "stop", "Afgevallen", `${d.stopped.length} landen waar kopen of verhuren niet mag of te streng is`, () => d.stopped.map((iso) => country(by[iso]))), row(local, "unknown", "Te weinig bekend", `${d.unknown.length} landen`, () => d.unknown.map((iso) => country(by[iso]))))] },
    { id: "calc", label: "Rekenen", make: () => [h("div", { class: "panel" }, h("h2", {}, "Met jouw bedrag"), ...local.own_),
      block("Beste steden per aanpak", "Schattingen per jaar over tien jaar, na kosten en belasting. Alleen steden waarvan we de cijfers vonden tellen mee.", ...d.strategies.map((s) => row(local, `str-${s.id}`, s.name, s.best.length ? `${name(s.best[0].city)}: ${s.best[0].irrPct != null ? perYear(s.best[0].irrPct) : `pas vanaf ${num(s.best[0].needsDiscountPct, 0)}% korting`}` : "niet te berekenen", () => [s.best.length ? list(s.best.map((b) => h("li", {}, h("strong", {}, `${name(b.city)}: ${b.irrPct != null ? perYear(b.irrPct) : `pas vanaf ${num(b.needsDiscountPct, 0)}% onder de gewone prijs`}`), h("p", { class: "flush muted" }, b.why)))) : none(`Ontbreekt: ${s.missing.join(", ")}.`)]))),
      h("div", { class: "panel" }, h("h2", {}, "Reken zelf een woning na"), ...local.calc)] },
    { id: "news", label: "Nieuws", make: () => [block("Wat hij bijleerde", null,
      row(local, "n-rules", "Nieuws over regels en belasting", d.news.length ? `${name(d.news[0].iso)}: ${d.news[0].title}` : "nog niets gelezen", () => [d.news.length ? list(d.news.slice(0, 10).map((n) => h("li", {}, h("strong", {}, `${name(n.iso)}: ${n.title}`), h("p", { class: "flush" }, n.what), h("p", { class: "flush muted" }, `${n.date} · `, site(n.url) ?? "")))) : none("Nog geen nieuws gelezen.")]),
      ...[["n-cities", "Steden die verschoven", d.cityMoves], ["n-moves", "Landen die verschoven", d.moves]].map(([key, title, all]) => row(local, key, title, all.length ? `laatst op ${day(all[0].day)}` : "nog niets verschoven", () => [all.length ? list(all.slice(0, 5).flatMap((m) => m.moves.slice(0, 6).map((x) => h("li", {}, h("strong", {}, `${name(x.iso)}: plaats ${x.from} → ${x.to}`), h("p", { class: "flush muted" }, `${day(m.day)} · ${why(x)}`))))) : none("Nog niets verschoven sinds de eerste rangschikking.")])),
      row(local, "n-conf", "Bronnen die elkaar tegenspreken", `${d.conflicts.length} gevonden in zijn eigen rondes`, () => [d.conflicts.length ? list(d.conflicts.slice(0, 10).map((c) => h("li", {}, h("strong", {}, `${name(c.iso)}, ${(FIELD[c.field] ?? c.field).toLowerCase()}`), h("p", { class: "flush" }, `${num(c.a.value, 2)} bij `, site(c.a.url) ?? "", ` en ${num(c.b.value, 2)} bij `, site(c.b.url) ?? "")))) : none("Nog geen.")]),
      row(local, "n-back", "Welke signalen kwamen vroeger uit?", "wat stond er vóór stijgende prijzen", () => [none("1 is altijd, 0 is toeval, onder 0 is omgekeerd."), d.backtest.length ? list(d.backtest.map((b) => h("li", {}, h("strong", {}, `${b.label}: ${num(b.correlation, 2)}`), h("p", { class: "flush muted" }, `${b.periods.map((p, i) => `${p}: ${num(b.each[i], 2)}`).join(" · ")} · ${b.countries} landen`)))) : none("Nog niet getest.")]),
      row(local, "n-mem", "Zijn geheugen", `${d.memory.rows.toLocaleString("nl-BE")} cijfers en regels`, () => [none(d.memory.since ? `Sinds ${day(d.memory.since)}. Niets gaat weg.` : "Nog leeg.")]))] },
  ]);
  fill("estate-body", answer({ page: "Vastgoed", title: strong.length ? `${strong.slice(0, 3).map(name).join(", ")}: ${strong.length === 1 ? "sterke kandidaat" : "sterke kandidaten"}.` : "Nog geen sterke kandidaat.",
    text: strong.length ? "Bekijk eerst de risico's en de cijfers met één bron voor je iets beslist." : top.length ? `Vooraan staan ${top.slice(0, -1).join(", ")} en ${top.at(-1)}. ${maybe.length ? `Door onze tien vragen ${maybe.length === 1 ? "komt" : "komen"} nu alleen ${maybe.slice(0, 5).join(", ")}.` : "Geen enkele stad komt nu door onze tien vragen: de huur brengt te weinig op voor de prijs."} Je hoeft niets te doen: hij zoekt verder.` : "De eerste rangschikking komt eraan.",
    note: `Hij koopt niets en neemt nooit contact op met een verkoper. ${busy}` }), view.el);
}

export async function renderEstate() {
  try {
    const d = await api("/api/estate");
    // Redrawn only when something changed, so what he typed or opened stays.
    const same = JSON.stringify(d);
    if (same === local.drawn) return;
    if (local.data && JSON.stringify(d.memory) !== JSON.stringify(local.data.memory)) local.plans.clear();
    local.drawn = same; local.data = d;
    draw(d);
  } catch (err) { if (err.message !== "unauthorized" && !local.data) fill("estate-body", empty(`Laden mislukt: ${err.message}`)); }
}
