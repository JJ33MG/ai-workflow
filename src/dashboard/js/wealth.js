// "Beleggen" (Jarne, 2 Jan): the new investment agent. First his own situation, then everything else. Server text only as text nodes.
import { api, empty, fill, fold, h, kpi, table, toast } from "./core.js";
import { answer, block, row, score, tabs } from "./calmPage.js";
import { openDoc } from "./docs.js";
import { updatedAt } from "./freshness.js";

const local = { data: null, drawn: "", forms: null, touched: false, open: new Set(), key: "wealth", tab: "plan" };
const KIND = { world: "Wereldaandelen", em: "Opkomende markten", small: "Kleine bedrijven", tech: "Technologie", defensive: "Dividendaandelen", stocks: "Losse bedrijven", reit: "Vastgoedaandelen", bonds: "Obligaties", govt: "Staatsobligaties", linkers: "Obligaties met inflatiebescherming", corp: "Bedrijfsobligaties", cash: "Geldmarkt", gold: "Goud", btc: "Bitcoin", eth: "Andere munten" };
const SLEEVE = { world: "world", em: "em", small: "small", tech: "nasdaq", defensive: "dividend", reit: "reit", govt: "govt", linkers: "linkers", corp: "corp", cash: "cash", gold: "gold", btc: "btc" };
const LABEL = { consider: "Kopen overwegen", weakness: "Wachten op een lagere prijs", hold: "Houden", research: "Eerst verder onderzoeken", avoid: "Niet kopen" };
const VERDICT = { "Strong long-term candidate": "sterk voor de lange termijn", "Attractive at current valuation": "aantrekkelijk geprijsd", "Attractive only below a specified price": "pas goed onder de instapprijs", "Fairly valued": "eerlijk geprijsd", Overvalued: "te duur", Speculative: "speculatief", Avoid: "niet doen" };
const SURE = { High: "hoog", Medium: "gemiddeld", Low: "laag", Insufficient: "te weinig bekend" };
const OPINION = { "good opportunity": "Goede kans", "reasonable but expensive": "Redelijk, maar duur", "too risky": "Te veel risico", "already in the portfolio": "Zit al in je wereld-ETF", "better alternative": "Er is iets beters", "weak thesis": "Zwak idee", wait: "Wachten", "does not fit": "Past niet bij je plan", "not enough known": "Te weinig bekend" };
const RANK = [["etfs", "Wereld-ETF's"], ["stocks", "Bedrijven"], ["dividend", "Dividend"], ["growth", "Groei"], ["undervalued", "Onder onze schatting"], ["technology", "Technologie"], ["ai", "Kunstmatige intelligentie"], ["semis", "Chips"], ["emerging", "Opkomende markten"], ["defensive", "Defensief"]];
const HABIT = { monthly: "Elke maand kopen", quarterly: "Elk kwartaal kopen", dip10: "Wachten op een daling van 10%", dip20: "Wachten op een daling van 20%", half: "De helft elke maand, de helft bij een daling" };
const num = (v, d = 1) => (v == null || !Number.isFinite(Number(v)) ? "onbekend" : Number(v).toLocaleString("nl-BE", { maximumFractionDigits: d }));
const pct = (v, d = 1) => (v == null || !Number.isFinite(Number(v)) ? "onbekend" : `${num(v, d).replace(/^-0$/, "0")}%`);
const signed = (v, d = 0) => (v == null ? "onbekend" : `${v > 0 ? "+" : ""}${num(v, d)}%`);
const eur = (v) => (v == null ? "onbekend" : `${v < 0 ? "-" : ""}€${Math.abs(Math.round(v)).toLocaleString("nl-BE")}`);
const price = (v, c) => (v == null ? "onbekend" : `${num(v, v < 10 ? 2 : v < 1000 ? 1 : 0)} ${c}`);
const day = (s) => new Date(s).toLocaleDateString("nl-BE", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Prague" });
const clock = (s) => new Date(s).toLocaleString("nl-BE", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
const month = (s) => new Date(`${s}-15`).toLocaleDateString("nl-BE", { month: "long", year: "numeric" });
const site = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, x.hostname.replace(/^www\./, "")) : null; } catch { return null; } };
const list = (items) => h("ul", { class: "brein-list" }, items);
const p = (...c) => h("p", { class: "flush" }, ...c), soft = (...c) => h("p", { class: "flush muted" }, ...c);
const panel = (title, ...c) => h("div", { class: "panel" }, h("h2", {}, title), ...c);
/** A row whose inside is only made when it opens: 79 companies with sources would make the phone slow. */
const lazy = (key, title, sub, make, right) => row(local, key, title, sub, make, right);
const post = (path, body) => api(path, { method: "POST", body: JSON.stringify(body) });
const warn = (e) => { if (e.message !== "unauthorized") toast(e.message); };
const fundOf = (kind) => { const s = local.data.sleeves[SLEEVE[kind]]; return s?.isin ? local.data.funds.find((f) => f.isin === s.isin) : null; };
const mixText = (mix) => Object.entries(mix).map(([k, w]) => `${KIND[k]} ${num(w * 100, 0)}%`).join(" · ");
const parts = (s) => list(s.parts.map((x) => h("li", {}, h("strong", {}, `${x.name}: ${x.points == null ? "onbekend" : `${num(x.points)} van ${x.weight}`}`), soft(x.why))));
const sources = (f) => [site(f.url) ?? f.publisher, ...(site(f.url2) ? [" en ", site(f.url2)] : [" · nog maar één bron"]), f.opened ? "" : " · via zoekresultaat, pagina niet geopend"];

// ---------- his situation ----------
const CHOICE = { reaction: [["buy", "Gewoon verder kopen"], ["wait", "Niets doen"], ["sell", "Verkopen"]], jobSure: [["sure", "Zeker"], ["unsure", "Minder zeker"]], residency: [["CZ", "Tsjechië"], ["BE", "België"], ["unsure", "Weet ik niet zeker"]], backToBelgium: [["no", "Nee"], ["maybe", "Misschien"], ["yes", "Ja"]], pension: [["none", "Nee"], ["state", "Alleen het wettelijk pensioen"], ["private", "Ook een eigen pensioenplan"]] };
const PAIR = { debts: [["name", "Naam"], ["amountEur", "Bedrag €"], ["ratePct", "Rente %"]], holdings: [["name", "Naam"], ["kind", "Soort"], ["valueEur", "Waarde €"]] };
const input = (name, value, o = {}) => h("input", { name, type: "text", inputmode: o.text ? "text" : "decimal", autocomplete: "off", value: value == null ? "" : String(value).replace(".", ",") });
function rows(id, have) {
  const box = h("div", { class: "stack" }), none = h("input", { type: "checkbox", checked: Array.isArray(have) && !have.length });
  const add = (v = {}) => { none.checked = false; box.append(h("div", { class: "wealth-row" }, ...PAIR[id].map(([k, label]) => h("label", { class: "estate-field" }, h("span", {}, label), k === "kind" ? h("select", { name: k }, Object.entries(KIND).map(([id2, t]) => h("option", { value: id2, selected: v.kind === id2 }, t))) : input(k, v[k], { text: k === "name" }))), h("button", { type: "button", class: "btn", onclick: (e) => e.currentTarget.parentNode.remove() }, "Weg"))); };
  (have ?? []).forEach(add);
  return { el: h("div", { class: "stack" }, box, h("div", { class: "wealth-line" }, h("button", { type: "button", class: "btn", onclick: () => add() }, "Toevoegen"), h("label", { class: "wealth-check" }, none, id === "debts" ? "Ik heb geen schulden" : "Ik heb nog niets"))),
    read: () => { const l = [...box.children].map((r) => Object.fromEntries([...r.querySelectorAll("input,select")].map((i) => [i.name, i.value]))).filter((r) => r.name?.trim()); return l.length || none.checked ? l : undefined; } };
}
function situation(d) {
  const v = d.profile, lists = {};
  const field = (q) => {
    const control = PAIR[q.id] ? (lists[q.id] = rows(q.id, v[q.id])).el : CHOICE[q.id] ? h("select", { name: q.id }, h("option", { value: "" }, "Kies"), CHOICE[q.id].map(([k, t]) => h("option", { value: k, selected: v[q.id] === k }, t)))
      : q.id === "bigExpense" ? h("div", { class: "wealth-two" }, h("label", { class: "estate-field" }, h("span", {}, "Bedrag € (0 = nee)"), input("bigExpense", v.bigExpense)), h("label", { class: "estate-field" }, h("span", {}, "Over hoeveel jaar"), input("bigExpenseYears", v.bigExpenseYears)))
        : input(q.id, v[q.id], { text: q.id === "broker" });
    return h(PAIR[q.id] || q.id === "bigExpense" ? "div" : "label", { class: "wealth-q" }, h("strong", {}, q.ask), h("span", { class: "muted" }, q.why), control);
  };
  const form = h("form", { class: "stack", oninput: () => { local.touched = true; }, onsubmit: async (e) => {
    e.preventDefault(); const b = Object.fromEntries(new FormData(e.currentTarget)); for (const k of ["name", "amountEur", "ratePct", "kind", "valueEur"]) delete b[k];
    for (const [k, l] of Object.entries(lists)) { const x = l.read(); if (x) b[k] = x; }
    try { await post("/api/wealth/profile", b); local.touched = false; local.forms = null; local.drawn = ""; toast("Bewaard"); await renderWealth(); } catch (err) { warn(err); }
  } }, ...d.questions.map(field), h("button", { class: "btn btn-primary", type: "submit" }, "Bewaar mijn situatie"), soft("Dit blijft in onze eigen database. Het gaat nooit naar een AI-model, een logboek of een bericht. Leeg laten mag."));
  return form;
}
function advice(d) {
  const a = d.advice; if (!a) return [soft("De eerste zeven vragen en het land waar je belasting betaalt zijn nodig. De rest mag leeg blijven.")];
  return [h("h3", {}, "Je volgorde"), h("ol", { class: "brein-list" }, a.steps.map((s) => h("li", {}, s))), ...a.warnings.map((w) => p(h("strong", {}, "Let op: "), w)),
    h("h3", {}, "Je verdeling"), table(["Deel", "Aandeel", "Fonds als voorbeeld"], Object.entries(a.mix).map(([k, w]) => h("tr", {}, h("td", {}, KIND[k]), h("td", {}, pct(w * 100, 0)), h("td", {}, fundOf(k) ? `${fundOf(k).name} (${fundOf(k).ticker})` : "munt op een beurs")))),
    soft(`Zakken de beurzen 40%, dan zakt deze verdeling ongeveer ${num(a.fallPct, 0)}%.`), h("h3", {}, "Waarom niet meer aandelen"), list(a.equityCap.map((c) => h("li", {}, `Hoogstens ${num(c.pct, 0)}% aandelen: ${c.why}.`))),
    d.drift.length ? h("div", {}, h("h3", {}, "Waar je nu afwijkt"), list(d.drift.map((x) => h("li", {}, `${KIND[x.kind]}: nu ${pct(x.nowPct, 0)}, doel ${pct(x.targetPct, 0)}. ${x.nowPct > x.targetPct ? "Even niet bijkopen." : "Hier eerst bijkopen."}`)))) : null];
}

// ---------- forms that keep what he typed ----------
const fields = (l) => l.map(([k, label, v]) => h("label", { class: "estate-field" }, h("span", {}, label), input(k, v)));
function forms(d) {
  const mOut = h("div", { class: "stack", "aria-live": "polite" }), cOut = h("div", { class: "stack", "aria-live": "polite" }), model = h("select", { name: "model" }, d.advice ? h("option", { value: "" }, "Mijn eigen verdeling") : null, d.models.map((m) => h("option", { value: m.id }, m.name)));
  const monthForm = h("form", { class: "estate-form", onsubmit: async (e) => { e.preventDefault(); try {
    const r = await post("/api/wealth/month", Object.fromEntries(new FormData(e.currentTarget)));
    mOut.replaceChildren(table(["Koop", "Bedrag", "Waarom"], r.buys.map((b) => h("tr", {}, h("td", {}, KIND[b.kind], fundOf(b.kind) ? h("p", { class: "flush muted" }, `bv. ${fundOf(b.kind).ticker}`) : null), h("td", {}, eur(b.eur)), h("td", {}, b.why)))), soft(`${r.personal ? "Volgens je eigen verdeling" : "Een algemeen voorbeeld, niet op jou afgestemd"}. ${r.counted ? "Wat je al hebt is meegeteld." : "We rekenen alsof je nog niets hebt."} Jij plaatst de aankoop zelf.`));
  } catch (err) { warn(err); } } }, ...fields([["amount", "Bedrag deze maand €", d.profile.monthly ?? 500]]), h("label", { class: "estate-field" }, h("span", {}, "Verdeling"), model), h("button", { class: "btn btn-primary", type: "submit" }, "Verdeel"));
  const calc = h("form", { class: "estate-form", onsubmit: async (e) => { e.preventDefault(); try {
    const r = await post("/api/wealth/project", Object.fromEntries(new FormData(e.currentTarget))), c = r.chosen;
    cOut.replaceChildren(h("div", { class: "kpis" }, kpi("Eindbedrag", eur(c.final), `na ${r.plan.years} jaar`), kpi("Zelf ingelegd", eur(c.contributed), `groei ${eur(c.gains)}`), kpi("In geld van nu", eur(c.real), `bij ${pct(r.plan.inflationPct)} inflatie per jaar`)),
      table(["Rendement per jaar", "Eindbedrag", "In geld van nu"], r.rates.map((x) => h("tr", {}, h("td", {}, pct(x.annualPct, 0)), h("td", {}, eur(x.final)), h("td", {}, eur(x.real))))), fold("wealth-path", "Jaar per jaar", "", table(["Jaar", "Ingelegd", "Waarde"], r.path.map((x) => h("tr", {}, h("td", {}, String(x.year)), h("td", {}, eur(x.contributed)), h("td", {}, eur(x.final)))))));
  } catch (err) { warn(err); } } }, ...fields([["initial", "Beginbedrag €", d.profile.startCapital ?? 0], ["monthly", "Per maand €", d.profile.monthly ?? 500], ["years", "Jaren", d.profile.years ?? 20], ["annualPct", "Rendement % per jaar", 6], ["feePct", "Kosten % per jaar", 0.2], ["inflationPct", "Inflatie % per jaar", 2], ["taxPct", "Belasting op winst %", 0]]), h("button", { class: "btn btn-primary", type: "submit" }, "Reken uit"));
  const ask = h("form", { class: "stack", onsubmit: async (e) => { e.preventDefault(); const f = e.currentTarget; try { await post("/api/wealth/ask", Object.fromEntries(new FormData(f))); f.reset(); toast("Hij zoekt het uit; het antwoord staat hier binnen een paar minuten"); } catch (err) { warn(err); } } }, h("label", { class: "wealth-q" }, h("strong", {}, "Jouw idee"), h("span", { class: "muted" }, "Zet er geen bedragen of persoonlijke gegevens in: deze vraag gaat wel naar een AI-model."), h("textarea", { name: "question", rows: 3, maxlength: 400 })), h("button", { class: "btn btn-primary", type: "submit" }, "Vraag een eerlijk oordeel"));
  return { situation: situation(d), month: [monthForm, mOut], calc: [calc, cOut], ask };
}

// ---------- the market ----------
function modelCard(m) {
  const s = m.past.short, l = m.past.long, e = m.expected;
  return lazy(`m-${m.id}`, m.name, m.what, () => [
    p(`Kost ${pct(m.costPct, 2)} per jaar. Zakken de beurzen 40%, dan zakt deze verdeling ${num(Math.abs(m.stress.find((x) => x.id === "eq40").pct), 0)}%.`), soft(m.for), table(["Deel", "Aandeel", "Fonds"], Object.entries(m.weights).map(([id, w]) => { const x = local.data.sleeves[id], f = local.data.funds.find((y) => y.isin === x.isin); return h("tr", {}, h("td", {}, x.name), h("td", {}, pct(w, 0)), h("td", {}, f ? `${f.ticker} · ${f.isin}` : "munt op een beurs")); })),
    h("h3", {}, "Wat er vroeger gebeurde"), ...[l, s].filter(Boolean).map((x) => p(`${month(x.from)} tot ${month(x.to)}: ${pct(x.cagrPct)} per jaar in euro, slechtste twaalf maanden ${signed(x.worst12Pct)}, grootste val ${pct(x.maxDrawdownPct, 0)}${x.recoveredAt == null ? ", nog niet hersteld" : `, hersteld na ${x.recoveredAt - x.fellFrom} maanden`}.`)), !l ? soft("Een deel bestond vroeger niet, dus er is alleen een korte geschiedenis. Die zegt weinig.") : null,
    h("h3", {}, "Waar je op kunt rekenen"), p(`Voorzichtig ${pct(e.low)}, midden ${pct(e.mid)}, gunstig ${pct(e.high)} per jaar, voor kosten. €500 per maand wordt na 20 jaar ${m.example.map((x) => eur(x.final)).join(", ")} (ingelegd: €120.000).`), soft("Onze eigen aannames, in euro. Geen belofte."),
    h("h3", {}, "Wat er echt in zit"), p(m.look.companies.slice(0, 6).map((c) => `${c.name} ${pct(c.pct)}`).join(" · ") || "Geen bedrijven."), p(m.look.countries.slice(0, 6).map((c) => `${c.name} ${pct(c.pct, 0)}`).join(" · ")), ...m.flags.map((f) => p(h("strong", {}, "Let op: "), f)),
    h("h3", {}, "Als het misgaat"), table(["Wat er gebeurt", "Gevolg"], m.stress.map((x) => h("tr", {}, h("td", {}, x.label), h("td", {}, signed(x.pct))))), m.score ? fold(`w-s-${m.id}`, "Hoe de punten zijn geteld", "", parts(m.score)) : null], m.score?.score != null ? score(m.score.score) : null);
}
function fundCard(f) {
  const v = (k) => f.facts[k]?.value;
  return lazy(`f-${f.isin}`, f.name, `${f.ticker} · ${v("ter_pct") == null ? "kosten via je broker" : `kost ${pct(v("ter_pct"), 2)} per jaar`}`, () => [p(`${f.index}. ${f.domicile}. ${f.distribution === "acc" ? "Herbelegt dividend" : "Keert dividend uit"}. ${f.hedged ? "Wisselkoers afgedekt." : ""}`), soft(`ISIN ${f.isin} · `, site(f.page) ?? ""),
    table(["Cijfer", "Waarde", "Bron"], [["ter_pct", "Kosten per jaar", (x) => pct(x, 2)], ["aum_eur_m", "Grootte", (x) => `€${num(x, 0)} miljoen`], ["holdings", "Aantal beleggingen", (x) => num(x, 0)], ["top10_weight_pct", "Aandeel van de 10 grootste", pct], ["xetra_return_1y_pct", "Laatste jaar", signed], ["xetra_return_5y_cum_pct", "Laatste 5 jaar samen", signed], ["max_drawdown_5y_pct", "Grootste val in 5 jaar", signed]].filter(([k]) => f.facts[k]).map(([k, t, fmt]) => h("tr", {}, h("td", {}, t), h("td", {}, fmt(v(k))), h("td", {}, site(f.facts[k].url) ?? "", h("p", { class: "flush muted" }, f.facts[k].period))))), ...f.scored.critical.map((c) => p(h("strong", {}, "Groot risico: "), c)), parts(f.scored)], score(f.scored.score));
}
function stockCard(r, prefix = "") {
  const v = r.valuation, x = r.figures, c = r.committee, now = r.now, pt = (l) => list(l.map((q) => h("li", {}, q.text, " ", site(q.url) ?? "")));
  return lazy(`${prefix}s-${r.symbol}`, `${r.name}`, `${LABEL[r.label]}${r.score.critical.length ? " · groot risico" : ""}`, () => [
    p(`Ons oordeel: ${VERDICT[r.score.verdict]}. Zekerheid ${SURE[r.score.confidence]}.`),
    p(`Koers ${price(now?.value ?? v.price, now?.currency ?? v.currency)} (${day(now?.at ?? r.priceAt)}). Onze schatting: voorzichtig ${price(v.bear, v.currency)}, midden ${price(v.base, v.currency)}, gunstig ${price(v.bull, v.currency)}.${v.entry ? ` Instapprijs: onder ${price(v.entry, v.currency)}.` : ""}`), ...r.score.critical.map((t) => p(h("strong", {}, "Groot risico: "), t)),
    c ? h("div", {}, h("h3", {}, "Het beleggingscomité"), p(c.business), p(c.thesis), h("strong", {}, "Voor"), pt(c.bull), h("strong", {}, "Tegen"), pt(c.bear), p(h("strong", {}, "Wat het geld voorgoed kan laten verdwijnen: "), c.permanent.text, " ", site(c.permanent.url) ?? ""), h("strong", {}, "Dan hadden we ongelijk"), list(c.wrongWhen.map((t) => h("li", {}, t))), c.newer.length ? h("div", {}, h("strong", {}, "Nieuw"), pt(c.newer)) : null, soft(`Besproken op ${day(c.at)}. ${c.why}`)) : soft("Nog niet door het comité besproken. Tot dan is dit alleen een berekening."),
    h("h3", {}, "Cijfers"), p(`Omzet groeide ${pct(x.growth5)} per jaar in vijf jaar. Winstmarge voor rente en belasting ${pct(x.operatingMargin)}. Koers is ${num(v.pe)} keer de winst. Dividend ${pct(v.dividendYieldPct)}.`), soft(`Jaarcijfers tot ${day(x.asOf)}, zelf nagerekend uit `, site(r.source) ?? "", "."), parts(r.score)], score(r.score.score));
}
const factList = (facts, keep) => list(Object.entries(facts).filter(([k, f]) => f.text && (!keep || keep(k))).map(([, f]) => h("li", {}, f.text, h("p", { class: "flush muted" }, ...sources(f)))));
function stocksPanel(d) {
  const box = h("div", {}), q = h("input", { type: "search", "aria-label": "Zoek een bedrijf", placeholder: "Zoek een bedrijf", oninput: () => show() }), pick = h("select", { "aria-label": "Soort oordeel", onchange: () => show() }, h("option", { value: "" }, "Alle oordelen"), Object.entries(LABEL).filter(([k]) => d.stocks.some((r) => r.label === k)).map(([k, t]) => h("option", { value: k }, t)));
  const risky = (r) => (r.score.critical.length ? 1 : 0), sorted = [...d.stocks].sort((a, b) => risky(a) - risky(b) || (b.score.score ?? -1) - (a.score.score ?? -1));
  const show = (all) => { const s = q.value.trim().toLowerCase(), l = sorted.filter((r) => (!pick.value || r.label === pick.value) && (!s || `${r.name} ${r.symbol}`.toLowerCase().includes(s))), part = all ? l : l.slice(0, 15); box.replaceChildren(...part.map((r) => stockCard(r)), ...(part.length < l.length ? [h("button", { type: "button", class: "btn", onclick: () => show(true) }, `Toon alle ${l.length}`)] : []), ...(l.length ? [] : [empty("Niets gevonden.")])); };
  show(); return [h("div", { class: "wealth-two" }, q, pick), box];
}
const STAGE = { early: "nog pril", growing: "groeit", mature: "volwassen", overheated: "oververhit", declining: "krimpt" };
function theme(t) {
  const e = t.etf_check;
  return lazy(`t-${t.id}`, t.name_nl, `${STAGE[t.stage] ?? t.stage} · zekerheid ${{ high: "hoog", medium: "gemiddeld", low: "laag" }[t.certainty] ?? "onbekend"}`, () => [p(t.what_nl), h("h3", {}, "Wat drijft het?"), p(t.driver_nl), h("h3", {}, "Wie verdient eraan?"), p(t.chain_nl), h("h3", {}, "Wat kan misgaan?"), p(t.risk_nl), h("h3", {}, "Zit het al in je wereld-ETF?"), p(t.already_nl), h("h3", {}, "Hoe lang?"), p(t.horizon_nl), h("h3", {}, "In welke fase?"), p(t.stage_why_nl),
    e?.r5 != null || e?.r3 != null ? p(`Voorbeeldfonds ${e.name}: ${e.r5 != null ? `${signed(e.r5)} in vijf jaar, een wereldfonds ${signed(e.world_r5)}` : `${signed(e.r3)} in drie jaar, een wereldfonds ${signed(e.world_r3)}`}.`) : null, h("h3", {}, "Bronnen"), list(t.sources.map((x) => h("li", {}, x.publisher, ": ", site(x.url) ?? "", soft(`${x.period ?? x.date ?? ""}${x.forecast ? " · verwachting" : ""}${x.opened ? "" : " · via zoekresultaat"}`))))]);
}
async function openReport(r, box) {
  try {
    const b = (await api(`/api/wealth/report/${r.id}`)).body, s = b.story, line = (x) => h("li", {}, `${x.name}: `, x.verdict ? VERDICT[x.verdict] ?? x.why : x.why);
    box.replaceChildren(h("h3", {}, `Verslag van ${month(r.period)}`), p(s.summary), ...[["Markten", s.markets], ["Economie en rente", s.economy], ["Bedrijven", s.stocks], ["Crypto", s.crypto], ["Goud", s.gold]].flatMap(([t, x]) => [h("h3", {}, t), p(x)]),
      h("h3", {}, "Rente en inflatie"), list(b.rates.map((x) => h("li", {}, x.text, " ", site(x.url) ?? ""))), h("h3", {}, "ETF's vooraan"), list(b.ranks.etfs.map(line)), h("h3", {}, "Bedrijven vooraan"), list(b.ranks.stocks.map(line)),
      h("h3", {}, "Oordelen die veranderden"), b.moved.length ? list(b.moved.map((m) => h("li", {}, `${m.symbol}: van ${VERDICT[m.was]} naar ${VERDICT[m.is]}`))) : soft("Geen, of dit is het eerste verslag."),
      b.results ? h("div", {}, h("h3", {}, "De voorbeelden vergeleken"), table(["Voorbeeld", "Per jaar", "Grootste val"], b.results.map((m) => h("tr", {}, h("td", {}, m.name), h("td", {}, pct((m.long ?? m.short)?.cagrPct)), h("td", {}, pct((m.long ?? m.short)?.maxDrawdownPct, 0)))))) : null,
      h("h3", {}, "Je verdeling, maandbedrag en risico"), soft("Die staan bovenaan deze pagina, met je eigen cijfers; ze gaan niet in het verslag."), h("h3", {}, "Wat eraan komt"), list(b.calendar.map((c) => h("li", {}, `${day(c.date)}: ${c.what}`))), h("h3", {}, "Besluit"), list(s.conclusions.map((c) => h("li", {}, c))));
    box.scrollIntoView({ block: "start" });
  } catch (err) { warn(err); }
}
function timing() {
  const box = h("div", { class: "stack" });
  api("/api/wealth/timing").then((t) => box.append(soft(`Nagerekend op wereldaandelen in euro, ${month(t.from)} tot ${month(t.to)}.`), table(["Spreiden over", "Alles ineens was beter", "Gemiddeld verschil"], t.spread.map((s) => h("tr", {}, h("td", {}, `${s.overMonths} maanden`), h("td", {}, pct(100 - s.wonPct, 0)), h("td", {}, `spreiden: ${signed(s.medianVsNowPct, 1)}`)))), soft("Spreiden kost gemiddeld iets, maar maakt een slechte start minder erg."),
    table(["Gewoonte, 10 jaar lang", "Tegenover elke maand kopen", "Hoe vaak beter"], t.habits.map((x) => h("tr", {}, h("td", {}, HABIT[x.habit]), h("td", {}, x.habit === "monthly" ? "0%" : signed(x.medianVsMonthlyPct, 1)), h("td", {}, x.habit === "monthly" ? "" : pct(x.betterPct, 0))))))).catch(warn);
  return box;
}

function draw(d) {
  const s = d.steady ?? {}, a = d.assessment, mk = d.market, now = (k) => d.prices?.list?.[k], back = (x) => (100 / (100 - x) - 1) * 100;
  const busy = s.quiet ? `Viel stil: ${s.quiet}. De bewaker start hem opnieuw.` : s.busy ? "Nu bezig met een ronde." : !s.started ? "Start binnen 20 minuten." : `${s.okAt ? `Laatste ronde klaar ${clock(s.okAt)}. ` : ""}${s.nextAt ? `Volgende ronde vanaf ${clock(s.nextAt)}.` : "Volgende ronde binnen 20 minuten."}`;
  local.forms ??= forms(d); const f = local.forms, report = h("div", { class: "stack" });
  const region = ["msci_acwi", "msci_world", "msci_usa", "msci_europe", "msci_em", "msci_japan", "msci_china", "msci_india", "msci_uk", "msci_korea", "msci_taiwan", "msci_australia", "msci_canada", "msci_switzerland", "msci_world_small_cap"], names = ["Hele wereld", "Rijke landen", "Verenigde Staten", "Europa", "Opkomende markten", "Japan", "China", "India", "Verenigd Koninkrijk", "Zuid-Korea", "Taiwan", "Australië", "Canada", "Zwitserland", "Kleine bedrijven, wereld"], mv = (r, k) => mk[`${r}.${k}`]?.value;
  const asset = (id, name) => { const x = d.coins[id]; return lazy(`c-${id}`, name, `${num(Math.abs(x.off), 0)}% onder zijn hoogste maandslot`, () => [p(`In ${num(x.years, 0)} jaar ${pct(x.cagrPct)} per jaar in euro, met een grootste val van ${pct(x.maxDrawdownPct, 0)}.`), ...x.scored.critical.map((t) => p(h("strong", {}, "Groot risico: "), t)), parts(x.scored)], score(x.scored.score)); };
  const needs = a.blocking.length, openForm = () => { const el = document.getElementById("fold-wealth-form"); view.show("plan"); if (el) { el.open = true; el.scrollIntoView({ block: "start" }); } };
  // Every part is a row; the tabs below only say where it stands.
  const sec = {
    models: () => lazy("sec-models", "Andere verdelingen", "van voorzichtig tot veel risico", () => [soft("Algemene voorbeelden. Een hoge winst in het verleden zegt niets zeker over later."), h("h3", {}, "Van rustig naar stevig"), ...d.models.filter((m) => m.group === "risk").map(modelCard), h("h3", {}, "De zeven uit de opdracht"), ...d.models.filter((m) => m.group === "letter").map(modelCard)]),
    ranks: () => lazy("sec-ranks", "Ranglijsten", "wie vooraan staat per soort", () => [soft("De code telt de punten, nooit een AI-model. Bij bedrijven is dit alleen de berekening uit hun jaarcijfers: het comité moet de tegenargumenten nog wegen, en vooraan staan is geen opdracht om te kopen."), ...RANK.map(([k, t]) => lazy(`r-${k}`, t, d.ranks[k].length ? `1. ${d.ranks[k][0].name}` : "niemand voldoet nu", () => d.ranks[k].length ? [h("ol", { class: "brein-list" }, d.ranks[k].map((x) => h("li", {}, h("strong", {}, `${x.name}: ${num(x.score, 0)} punten`), soft(x.verdict ? `${VERDICT[x.verdict]} · ${x.why}` : x.why))))] : [empty("Niemand voldoet nu aan de eisen.")])),]),
    stocks: () => lazy("sec-stocks", "Bedrijven", d.stocks.length ? `${d.stocks.length} nagerekend` : "eerste berekening loopt", () => [d.stocks.length ? soft(`${d.stocks.length} bedrijven van over de hele wereld, met cijfers uit hun eigen jaarverslagen. ${d.scanFailed.length ? `${d.scanFailed.length} konden we deze week niet lezen.` : ""}`) : empty("De eerste berekening loopt nog."), ...(d.stocks.length ? stocksPanel(d) : [])]),
    funds: () => lazy("sec-funds", "ETF's", `${d.funds.length} fondsen`, () => [...d.funds.map(fundCard)]),
    falls: () => lazy("sec-falls", "Wat als het daalt?", "plan per daling, van 5 tot 50%", () => [soft(`Hoe vaak wereldaandelen in euro vielen sinds ${month(d.worldSince)}, op maandcijfers.`), table(["Daling", "Hoe vaak", "Nodig om te herstellen", "Wat je doet"], [["5", "Komt elk jaar voor: niets doen."], ["10", "Gewoon je maandbedrag."], ["15", "Gewoon je maandbedrag."], ["20", "Maandbedrag, en extra geld dat je al klaar had: een derde."], ["30", "Nog een derde van dat extra geld."], ["40", "Het laatste derde."], ["50", "Maandbedrag blijft lopen. Noodpot blijft van jou."]].map(([x, t]) => h("tr", {}, h("td", {}, `-${x}%`), h("td", {}, d.worldFalls.find((w) => w.pct === +x)?.times.length?.toLocaleString("nl-BE") ?? "niet geteld"), h("td", {}, signed(back(+x))), h("td", {}, t)))), lazy("timing", "Ineens of in delen? Wachten op een daling?", "nagerekend", () => [timing()])]),
    calc: () => lazy("sec-calc", "Rekenmachine", "wat wordt je maandbedrag?", () => [...f.calc]),
    ask: () => lazy("sec-ask", "Vraag een eerlijk oordeel", "over jouw idee", () => [f.ask, ...d.answers.map((x, i) => lazy(`a-${x.at}`, x.q, OPINION[x.verdict] ?? x.verdict, () => [p(x.short), h("strong", {}, "Voor"), list(x.forIt.map((y) => h("li", {}, y.text, " ", site(y.url) ?? ""))), h("strong", {}, "Tegen"), list(x.against.map((y) => h("li", {}, y.text, " ", site(y.url) ?? ""))), p(h("strong", {}, "In plaats daarvan: "), x.alternative), soft(x.wouldChange)]))]),
    tax: () => lazy("sec-tax", "Belasting", "Tsjechië en België", () => [p(h("strong", {}, "Laat dit nakijken door een belastingadviseur voor je verkoopt of verhuist."), " Waar je belasting betaalt hangt af van waar je woont, niet van je paspoort."), lazy("tax-cz", "Als je belasting betaalt in Tsjechië", `${Object.keys(d.tax.CZ).length} regels`, () => [factList(d.tax.CZ)]), lazy("tax-be", "Als je belasting betaalt in België", `${Object.keys(d.tax.BE).length} regels`, () => [factList(d.tax.BE)]), lazy("tax-int", "Tussen landen, en Amerikaanse belasting", `${Object.keys(d.tax.INT).length} regels`, () => [factList(d.tax.INT)])]),
    brokers: () => lazy("sec-brokers", "Waar koop je het?", `${d.platforms.length} vergeleken`, () => [...[["Voor ETF's: DEGIRO of XTB", "DEGIRO laat je elke dag gratis kopen via een vaste beurs tegen €1 per keer en wisselt kroon en euro zonder kosten. XTB rekent niets tot een hoge maandomzet, maar stukjes van een ETF vallen daar buiten de bescherming."], ["Voor bedrijven: Interactive Brokers", "Lage kosten bij grotere bedragen en goedkoop wisselen."], ["Voor crypto: een beurs met Europese vergunning", "Kies er een die in Tsjechië mag werken en zet grote bedragen in eigen bewaring."], ["Voor goud: een goudfonds via je broker", "Goedkoper dan kleine baren; een echte munt is handig als je hem wilt vasthouden."]].map(([t, x]) => p(h("strong", {}, `${t}. `), x)), soft("Kijk de kosten na bij de broker zelf voor je een rekening opent."), ...d.platforms.map((x) => lazy(`b-${x.id}`, x.name.replace("Gold: ETC through a broker", "Goudfonds via een broker").replace("Gold: physical dealer in the Czech Republic", "Echt goud bij een handelaar in Tsjechië"), x.czech === "no" ? "niet voor inwoners van Tsjechië" : "ook voor inwoners van Tsjechië", () => [factList(x.facts)]))]),
    market: () => lazy("sec-market", "De markt nu", "rente, prijzen, nieuws, agenda", () => [lazy("mk-val", "Hoe duur is elke regio?", mk["msci_world.trailing_pe"]?.period ?? "", () => [table(["Regio", "Koers/winst", "Verwacht", "Dividend", "10 jaar, per jaar"], region.map((r, i) => h("tr", {}, h("td", {}, names[i]), h("td", {}, num(mv(r, "trailing_pe"))), h("td", {}, num(mv(r, "forward_pe"))), h("td", {}, pct(mv(r, "div_yield"))), h("td", {}, pct(mv(r, "ret_10y_ann")))))), soft("Rendement in dollar, na bronbelasting. Bron: ", site(mk["msci_world.trailing_pe"]?.url ?? "") ?? "MSCI", ".")]), lazy("mk-macro", "Rente, inflatie en economie", "", () => [factList(mk, (k) => /^(fed|ecb|boe|boj|pboc|cnb|inflation|yield|fx|unemployment|gdp)/.test(k))]), lazy("mk-ags", "Goud en crypto", "", () => [factList(mk, (k) => /^(gold|silver|platinum|btc|eth|mica)\./.test(k))]), lazy("mk-exp", "Wat grote huizen verwachten", "verwachtingen, geen feiten", () => [factList(mk, (k) => /^(jpm|vanguard|aqr|blackrock|wgc)/.test(k))]), lazy("mk-ev", "Wat de geschiedenis leert", "", () => [factList(mk, (k) => !/^(fed|ecb|boe|boj|pboc|cnb|inflation|yield|fx|unemployment|gdp|gold|silver|platinum|btc|eth|mica|jpm|vanguard|aqr|blackrock|wgc|msci)/.test(k))]),
      h("h3", {}, "Koersen"), d.prices ? table(["", "Koers", "Maand", "Onder de top van het jaar"], [["ACWI", "Wereldaandelen (fonds in dollar)"], ["GC=F", "Goud per ounce"], ["BTC-USD", "Bitcoin"], ["ETH-USD", "Ether"], ["EURUSD=X", "Euro in dollar"], ["EURCZK=X", "Euro in kroon"]].filter(([k]) => now(k)).map(([k, t]) => h("tr", {}, h("td", {}, t), h("td", {}, price(now(k).value, now(k).currency)), h("td", {}, signed(now(k).monthPct, 1)), h("td", {}, pct(now(k).offTopPct, 0))))) : soft("Nog niet gelezen."), d.prices ? soft(`Koersen ${updatedAt(d.prices.at, new Date(), 16 * 60).text}; drie keer per dag.`) : null,
      h("h3", {}, "Nieuws dat op lange termijn telt"), d.news.length ? list(d.news.map((n) => h("li", {}, h("strong", {}, n.title), p(n.what), n.meaning ? p(n.meaning) : null, soft(`${day(n.date)} · `, site(n.url) ?? "eigen berekening")))) : soft("Nog niets gelezen."), h("h3", {}, "Wat eraan komt"), list(d.calendar.slice(0, 8).map((c) => h("li", {}, `${day(c.date)}: ${c.what} `, site(c.url) ?? "")))]),
    themes: () => lazy("sec-themes", "Thema's", `${d.themes.length} trends`, () => [d.themeStudy ? h("div", {}, h("h3", {}, d.themeStudy.name_nl), p(d.themeStudy.result_nl), p(d.themeStudy.why_nl), d.themeStudy.own_check_nl ? soft(d.themeStudy.own_check_nl) : null) : null, d.themes.length ? h("div", {}, d.themes.map(theme)) : empty("Het onderzoek naar de thema's is nog niet klaar.")]),
    reports: () => lazy("sec-reports", "Verslagen", `${d.reports.length} gemaakt`, () => [soft("Elke maand één, per kwartaal en per jaar uitgebreider."), d.reports.length ? h("div", { class: "wealth-line" }, d.reports.map((r) => h("button", { type: "button", class: "btn", onclick: () => openReport(r, report) }, `${{ month: "Maand", quarter: "Kwartaal", year: "Jaar" }[r.kind]}: ${month(r.period)}`))) : soft("Het eerste verslag komt eraan."), report]),
    doubt: () => lazy("sec-doubt", "Wat hij niet zeker weet", `${d.conflicts.length} tegenspraken`, () => [d.conflicts.length ? list(d.conflicts.map((c) => h("li", {}, h("strong", {}, `${c.asset.split(":")[1] ?? c.asset}, ${c.field}`), p(`${c.a.value} bij `, site(c.a.url) ?? "", ` en ${c.b.value} bij `, site(c.b.url) ?? "")))) : soft("Geen bronnen die elkaar tegenspreken in zijn eigen rondes."), soft(`Geschiedenis: ${d.historySource}`), list(Object.values(d.historyNotes).map((t) => h("li", {}, t)))])
  };
  const view = tabs(local, [
    { id: "plan", label: "Mijn plan", make: () => [panel("Jouw situatie", ...advice(d), fold("wealth-form", a.personal ? "Mijn antwoorden aanpassen" : "Vul je situatie in", `${a.answered} van ${a.of} ingevuld`, f.situation)),
      panel("Wat koop je deze maand?", ...f.month), block("Vooruitkijken", null, sec.calc(), sec.falls())] },
    { id: "choose", label: "Kiezen", make: () => [block("Hoeveel fondsen heb je nodig?", "Algemene voorbeelden. Het cijfer rechts is onze score op 100.", ...d.models.filter((m) => m.group === "etf").map(modelCard)),
      block("Alles vergelijken", null, sec.models(), sec.funds(), sec.stocks(), sec.ranks()), block("Goud en crypto", "Klein houden of weglaten mag altijd.", asset("gold", "Goud"), asset("btc", "Bitcoin"), asset("eth", "Ether"))] },
    { id: "market", label: "Markt", make: () => [block("Wat er nu speelt", null, sec.market(), sec.themes(), sec.reports())] },
    { id: "help", label: "Uitleg", make: () => [block("Goed om te weten", null, sec.brokers(), sec.tax(), sec.ask()),
      h("div", { class: "panel calm-block" }, h("h2", {}, "De strategie"), p("Het hele verhaal in gewone taal: waarom één wereld-ETF de basis is, wat crypto en goud toevoegen en wat we niet zeker weten."), h("button", { type: "button", class: "btn", onclick: () => openDoc("beleggen-strategie") }, "Lees de strategie")),
      block("Hoe zeker is dit?", `${d.ready.sure} van ${d.ready.of} belangrijke cijfers staan op twee bronnen. Hij zoekt elke dag verder, voor hoogstens €${((s.capCents ?? 0) / 100).toFixed(2).replace(".", ",")} per dag; vandaag €${num((s.spentCents ?? 0) / 100, 2)}.`, sec.doubt())] },
  ]);
  fill("wealth-body", answer({ page: "Beleggen", title: a.personal ? "Koop elke maand, volgens je eigen verdeling." : "Vul eerst je situatie in.",
    text: a.personal ? d.advice.steps[0] : `Nog ${needs} ${needs === 1 ? "antwoord" : "antwoorden"}, een paar minuten. Daarna weet je hoeveel je nodig hebt als reserve, wat bij je past en wat je elke maand koopt.`,
    button: a.personal ? null : { label: "Begin met de vragen", go: openForm }, note: `Hij koopt nooit iets zelf. ${busy}` }), view.el);
}

export async function renderWealth() {
  try {
    const d = await api("/api/wealth"), same = JSON.stringify(d);
    if (same === local.drawn) return;
    // Never pull the form from under his fingers.
    if (local.touched && local.data && document.activeElement?.closest?.("#wealth-body form")) return;
    local.drawn = same; local.data = d; draw(d);
  } catch (err) { if (err.message !== "unauthorized" && !local.data) fill("wealth-body", empty(`Laden mislukt: ${err.message}`)); }
}
