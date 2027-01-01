// "Vastgoed" (Jarne, 1 Jan): the agent that gets to know 40 countries for the day he decides. Server text only as text nodes.
import { api, empty, fill, fold, h, kpi, table, toast } from "./core.js";
import { openDoc } from "./docs.js";

const local = { data: null, drawn: "", open: new Set(), calc: null };
const VERDICT = { "Strong investment candidate": "Sterke kandidaat", "Potential investment candidate": "Mogelijke kandidaat", "Requires further research": "Eerst verder onderzoeken", "Speculative opportunity": "Speculatief", Reject: "Afgewezen" };
const SURE = { High: "hoog", Medium: "gemiddeld", Low: "laag", Insufficient: "te weinig bekend" };
const FIELD = { gross_yield_pct: "Bruto huurrendement", gross_yield_capital_pct: "Bruto huurrendement hoofdstad", buyer_costs_pct: "Aankoopkosten", seller_costs_pct: "Verkoopkosten", nonresident_ltv_pct: "Lening voor wie er niet woont", mortgage_rate_pct: "Hypotheekrente", rental_tax_pct: "Belasting op nettohuur", cgt_pct: "Belasting op winst na 6 jaar", property_tax_pct: "Eigendomstaks per jaar", price_eur_m2: "Prijs per m²", price_capital_eur_m2: "Prijs per m² hoofdstad", rent_capital_eur_m2_month: "Huur per m² per maand, hoofdstad", renovation_eur_m2: "Renovatie per m²", sales_per_1000: "Verkochte woningen per 1.000 inwoners", vacancy_pct: "Leegstand", hpi_1y_pct: "Woningprijs, 1 jaar", hpi_5y_pct: "Woningprijs, 5 jaar", hpi_10y_pct: "Woningprijs, 10 jaar", real_hpi_10y_pa: "Woningprijs boven inflatie, per jaar over 10 jaar", worst_price_fall_pct: "Grootste prijsdaling", price_to_income_vs_avg: "Prijs tegenover inkomen (100 = gewoon)", income_growth_pa: "Inkomensgroei per jaar", population_5y_pa: "Bevolkingsgroei per jaar", net_migration_per_1000: "Verhuizingen erbij per 1.000", rent_growth_3y_pa: "Huurgroei per jaar", unemployment_pct: "Werkloosheid", gdp_growth_3y_pa: "Economische groei per jaar" };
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
    ...c.flags.map((f) => h("p", { class: "flush" }, h("strong", {}, f.kind === "stop" ? "Valt af: " : "Let op: "), f.text, " ", site(f.url) ?? "")),
    h("h3", {}, "Waarom deze punten"),
    list(s.categories.map((k) => h("li", {}, h("strong", {}, `${k.name}: ${k.points == null ? "onbekend" : `${num(k.points)} van ${k.weight}`}`), h("p", { class: "flush muted" }, k.parts.map((p) => p.why).join(" · "))))),
    h("h3", {}, "Regels en risico's"),
    list(Object.keys(TEXT).filter((t) => c.texts[t]).map((t) => h("li", {}, h("strong", {}, TEXT[t]), h("p", { class: "flush" }, c.texts[t].text), h("p", { class: "flush muted" }, c.texts[t].asOf ? `${c.texts[t].asOf} · ` : "", site(c.texts[t].url) ?? "zonder bron: ons oordeel")))),
    h("h3", {}, "Alle cijfers met bron"),
    list(Object.keys(FIELD).filter((k) => c.facts[k]).map((k) => fact(k, c.facts[k]))),
  ];
  const box = h("div", { class: "fold-body" });
  const draw = () => { if (!box.childNodes.length) box.append(...body()); };
  const el = h("details", { class: "fold estate-land", open: local.open.has(c.iso), ontoggle: (e) => { if (e.currentTarget.open) { draw(); local.open.add(c.iso); } else local.open.delete(c.iso); } },
    h("summary", {}, h("span", { class: "fold-title" }, place ? `${place}. ${name}` : name),
      h("span", { class: "fold-sub" }, s.score == null ? "geen score" : `${num(s.score, 0)} punten · netto ${num(s.net?.beforeTax)}% voor belasting · ${VERDICT[s.verdict].toLowerCase()} · zekerheid ${SURE[s.confidence]}`)), box);
  if (local.open.has(c.iso)) draw();
  return el;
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
  fill("estate-body",
    h("div", { class: "panel" }, h("h1", { class: "flush" }, "Vastgoed"),
      h("p", { class: "flush" }, "Deze agent leert 40 Europese landen kennen, zodat jij goed kunt beslissen wanneer jij wilt. Hij koopt niets en neemt nooit contact op met een verkoper."),
      h("p", { class: "muted flush" }, busy),
      h("div", { class: "kpis" }, kpi("Klaar om te beslissen", `${d.ready.pct}%`, `${d.ready.sure} van ${d.ready.of} beslissende cijfers van de top 10 staan op twee bronnen`, { pct: d.ready.pct }), kpi("Landen met een score", String(d.ranked.length), `${d.stopped.length} afgevallen, ${d.unknown.length} te weinig bekend`),
        kpi("In zijn geheugen", d.memory.rows.toLocaleString("nl-BE"), d.memory.since ? `cijfers en regels sinds ${day(d.memory.since)}; niets gaat weg` : "nog leeg"), kpi("Vandaag gebruikt", `€${num((s.spentCents ?? 0) / 100, 2)}`, `hoogstens €${((s.capCents ?? 0) / 100).toFixed(2).replace(".", ",")} per dag`)),
      h("button", { type: "button", class: "btn", onclick: () => openDoc("vastgoed-fase-1") }, "Lees het rapport van fase 1")),
    h("div", { class: "panel" }, h("h2", {}, "Rangschikking van de landen"), h("p", { class: "muted flush" }, "Tik op een land voor de uitleg en de bronnen. De code telt de punten, nooit een AI-model. Dit vergelijkt landen; een goede stad of woning kan anders uitvallen."),
      d.ranked.length ? h("div", {}, d.ranked.map((iso, i) => country(by[iso], i + 1))) : empty("Nog geen rangschikking."),
      fold("estate-stop", "Afgevallen landen", String(d.stopped.length), ...d.stopped.map((iso) => country(by[iso]))),
      fold("estate-unknown", "Te weinig bekend voor een score", String(d.unknown.length), ...d.unknown.map((iso) => country(by[iso])))),
    h("div", { class: "panel" }, h("h2", {}, "Wat hij bijleerde"),
      h("h3", {}, "Landen die verschoven"), d.moves.length ? list(d.moves.slice(0, 5).flatMap((m) => m.moves.slice(0, 6).map((x) => h("li", {}, h("strong", {}, `${name(x.iso)}: plaats ${x.from} → ${x.to}`), h("p", { class: "flush muted" }, `${day(m.day)} · ${why(x)}`))))) : h("p", { class: "muted flush" }, "Nog niets verschoven sinds de eerste rangschikking."),
      h("h3", {}, "Nieuws over regels en belasting"), d.news.length ? list(d.news.slice(0, 10).map((n) => h("li", {}, h("strong", {}, `${name(n.iso)}: ${n.title}`), h("p", { class: "flush" }, n.what), h("p", { class: "flush muted" }, `${n.date} · `, site(n.url) ?? "")))) : h("p", { class: "muted flush" }, "Nog geen nieuws gelezen."),
      h("h3", {}, "Bronnen die elkaar tegenspreken"), d.conflicts.length ? list(d.conflicts.slice(0, 10).map((c) => h("li", {}, h("strong", {}, `${name(c.iso)}, ${(FIELD[c.field] ?? c.field).toLowerCase()}`), h("p", { class: "flush" }, `${num(c.a.value, 2)} bij `, site(c.a.url) ?? "", ` en ${num(c.b.value, 2)} bij `, site(c.b.url) ?? "")))) : h("p", { class: "muted flush" }, "Nog geen ruzie tussen bronnen gevonden in zijn eigen rondes."),
      h("h3", {}, "Welke signalen kwamen vroeger uit?"), h("p", { class: "muted flush" }, "Hij kijkt terug: welk signaal stond vóór stijgende prijzen? 1 is altijd, 0 is toeval, onder 0 is omgekeerd."),
      d.backtest.length ? list(d.backtest.map((b) => h("li", {}, h("strong", {}, `${b.label}: ${num(b.correlation, 2)}`), h("p", { class: "flush muted" }, `${b.periods.map((p, i) => `${p}: ${num(b.each[i], 2)}`).join(" · ")} · ${b.countries} landen`)))) : h("p", { class: "muted flush" }, "Nog niet getest.")),
    h("div", { class: "panel" }, h("h2", {}, "Reken zelf een woning na"), ...local.calc));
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
