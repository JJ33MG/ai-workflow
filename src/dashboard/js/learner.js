// The learning trader (Jarne, 12 Dec) on the Beleggen and Copy-trade pages: what it is doing now, its own decisions
// against copying everything and against BTC per week, how far it is from the €100 rule, the lessons that hold, today's
// post-mortems, its worst moment and the big winners it skipped, and the latest signals it judged. Paper only. All server text goes in through h() as text nodes.
import { ago, api, empty, fill, h, stamp, table, until } from "./core.js";

const pc = (x) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}%`);
const pct0 = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const tone = (x) => (x == null ? "" : x > 0 ? "inv-ok" : x < 0 ? "inv-risk" : "");
const DOMAIN = { trade: "trades", crypto: "crypto", stock: "aandelen", swing: "swing", portfolio: "portefeuille" };
const JOB = { retrain: "Model en lessen", postmortem: "Post-mortem 's nachts", postmortem_light: "Post-mortem 's middags", scoreboard: "Weekscorebord", advice_review: "Adviezen nakijken",
  sources_fast: "Bronnen (trending, boosts)", sources_news: "Bronnen (nieuws)", sources_social: "Bronnen (Reddit, Telegram)", sources_x: "Bronnen (Grok: X + web)", sources_research: "Grok-onderzoeksvraag", research_web: "Eigen webonderzoek (2 bronnen)", methods: "Nieuwe methodes (mini-brein)", retro: "Retro-studie gemiste winnaars", levers: "Zelfverbetering (hefbomen)" };
const TONE = { positief: "inv-ok", negatief: "inv-risk", neutraal: "" };
/** Only plain web links from the server become clickable (never javascript: or data:). */
const link = (url, text) => (/^https?:\/\//.test(url ?? "") ? h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, text) : text);
const DECISION = { enter: "instappen", skip: "overslaan", doubt: "twijfel" };
const ADVICE = { kopen: "geleidelijk kopen", wachten: "wachten", niet: "niet kopen" };

function activityBlock(a) {
  return h("div", {},
    h("h3", {}, a.busy ? `Nu bezig met: ${a.now}` : `Nu: ${a.now}`),
    h("p", { class: "muted" }, `${a.busy ? "Gestart" : "Sinds"} ${ago(a.since)}. Laatste signaal beoordeeld: ${a.lastSignalAt ? ago(a.lastSignalAt) : "nog geen"}. ` +
      `Vandaag ${a.today.signalsScored} signalen beoordeeld (${Object.entries(a.today.decisions).map(([k, v]) => `${v}× ${k}`).join(", ")}), ` +
      `${a.today.lessonsAdded} les(sen) erbij, ${a.today.lessonsDropped} vervallen, ${a.today.candidates} nieuwe kandidaat-les(sen) in de test.`),
    table(["Werk", "Laatst", "Wat eruit kwam", "Volgende keer"], Object.entries(JOB).map(([k, label]) => h("tr", {},
      h("td", {}, label), h("td", {}, a.last[k] ? ago(a.last[k].at) : "nog niet"), h("td", {}, a.last[k]?.summary ?? "–"), h("td", {}, a.next[k] ? until(a.next[k]) : "–")))),
    a.feed.length
      ? h("details", {}, h("summary", {}, `Logboek (${a.feed.length} laatste regels)`),
          h("ul", { class: "lt-feed" }, a.feed.map((l) => h("li", {}, h("span", { class: "muted" }, `${stamp(l.at)} · `), l.message))))
      : null);
}

function scoreboardBlock(s) {
  const r = s.readiness;
  const bar = h("div", { class: "inv-bar" }, h("span", { style: `width:${Math.round((r.streak / r.needed) * 100)}%` }));
  return h("div", {},
    h("h3", {}, `Klaar voor de €100? ${r.streak} van ${r.needed} weken op rij beter dan BTC`),
    bar,
    h("p", { class: r.ready ? "inv-ok" : "muted" }, r.ready
      ? `Ja: ${r.weeksInRow} weken op rij beter dan BTC, na kosten.${s.notifiedAt ? ` Jarne kreeg het bericht ${ago(s.notifiedAt)}.` : ""} Jij beslist; de Brain handelt nooit zelf met echt geld.`
      : `Regel van Jarne: 3 afgesloten weken (maandag–zondag, Praagse tijd) op rij een hoger rendement dan BTC die week, na kosten, met minstens ${s.minTrades} eigen trades per week. Tot dan alleen papier.`),
    s.weeks.length
      ? table(["Week", "Eigen oordeel (per trade)", "Trades", "Alles kopiëren", "BTC die week", "Beter dan BTC?"], s.weeks.slice().reverse().map((w) => h("tr", {},
          h("td", {}, `${w.key}${w.complete ? "" : " (loopt)"}`), h("td", { class: tone(w.brain.ret) }, pc(w.brain.ret)), h("td", {}, w.brain.n ? `${w.brain.n} (${w.brain.wins} winst)` : "0"),
          h("td", { class: tone(w.copyAll.ret) }, `${pc(w.copyAll.ret)}${w.copyAll.n ? ` (${w.copyAll.n})` : ""}`), h("td", { class: tone(w.btc) }, pc(w.btc)),
          h("td", {}, w.beat == null ? "loopt nog" : w.beat ? "ja ✓" : w.brain.n < s.minTrades ? "nee (te weinig trades)" : "nee"))))
      : empty("Nog geen afgesloten trades: het scorebord vult zich vanzelf."));
}

function modelBlock(m) {
  if (!m) return h("p", { class: "muted" }, "Nog geen model: het eerste wordt getraind bij de volgende ronde (om de 4 uur).");
  if (!m.ready) return h("p", { class: "muted" }, `Model: nog te weinig gesloten trades om te leren (${m.n} van de 100). Tot dan is elk signaal "twijfel" en koopt het eigen oordeel niets.`);
  const t = m.test;
  return h("div", {},
    h("p", {}, `Model getraind ${ago(m.at)} op ${m.n} gesloten trades. Getest op de nieuwste ${t.n} trades die het bij het trainen niet zag: ` +
      `"instappen" ${t.enterN}× met gemiddeld ${pc(t.enterMean)} per trade (${pct0(t.enterWinRate)} winst), tegen ${pc(t.baseMean)} voor alles samen (${pct0(t.baseWinRate)} winst). ` +
      `Rangschikking: ${t.auc == null ? "–" : `${Math.round(t.auc * 100)}/100 (50 = toeval)`}.`),
    h("p", { class: "muted" }, `Wat de kans op winst verhoogt: ${m.plus.map((x) => x.label).join(", ") || "nog niets duidelijk"}. Wat ze verlaagt: ${m.min.map((x) => x.label).join(", ") || "nog niets duidelijk"}.`));
}

function lessonsBlock(lessons, counts) {
  const kept = lessons.filter((l) => l.status === "kept");
  const dropped = lessons.filter((l) => l.status === "dropped");
  const n = (status) => counts.filter((c) => c.status === status).reduce((a, c) => a + c.n, 0);
  return h("div", {},
    h("h3", {}, `Lessen die standhouden (${kept.length})`),
    h("p", { class: "muted" }, `Een les telt pas als ze op latere trades die ze niet kende nog klopt (minstens 20), en zeker genoeg is na correctie voor alle geteste lessen. ${n("candidate")} kandidaat-les(sen) worden nog getest.`),
    kept.length
      ? table(["Waar", "Les", "Effect", "Nieuwe trades", "Winst-trades (gemiddeld)", "Mediaan", "Sinds", "Herkomst"], kept.map((l) => h("tr", {},
          h("td", {}, DOMAIN[l.domain] ?? l.domain), h("td", {}, h("strong", {}, l.label), l.why ? h("div", { class: "muted" }, l.why) : null),
          h("td", { class: l.direction === "win" ? "inv-ok" : "inv-risk" }, l.direction === "win" ? "beter dan gemiddeld" : "slechter dan gemiddeld"),
          h("td", {}, String(l.n)), h("td", {}, `${pct0(l.winRate)} (${pct0(l.baseWinRate)})`), h("td", {}, pc(l.median)),
          h("td", {}, l.keptAt ? ago(l.keptAt) : "–"), h("td", {}, l.origin))))
      : empty("Nog geen les die standhoudt. Dat is eerlijk: liever geen les dan een verhaal op toeval."),
    dropped.length
      ? h("details", {}, h("summary", {}, `Vervallen deze week (${dropped.length})`), table(["Les", "Waarom vervallen"], dropped.map((l) => h("tr", {}, h("td", {}, l.label), h("td", {}, l.verdict ?? "–")))))
      : null);
}

function postmortemBlock(pms) {
  if (!pms.length) return h("div", {}, h("h3", {}, "Post-mortems van vandaag"), empty("Nog geen: elke nacht om 03:31 en elke middag om 15:31."));
  const GROUP = { winnaar: "🟢", verliezer: "🔴", steekproef: "⚪", "slechtste moment": "📉", "gemiste winnaar": "💎" };
  return h("div", {}, h("h3", {}, "Post-mortems van vandaag"),
    ...pms.map((p) => h("details", { open: p === pms[0] },
      h("summary", {}, `${p.kind === "nacht" ? "Nacht" : "Middag"} · ${stamp(p.at)} · ${p.trades.length} trades · ${p.lessons.filter((l) => l.accepted).length} kandidaat-les(sen)`),
      p.error ? h("p", { class: "inv-risk" }, `Uitleg lukte niet: ${p.error}. De fiches staan er zonder uitleg.`) : null,
      h("ul", {}, p.trades.map((t) => h("li", {}, `${GROUP[t.group] ?? ""} ${t.label} ${pc(t.ret)}: ${t.why || "geen uitleg"}${t.feature ? ` (telde: ${t.feature})` : ""}`))),
      p.lessons.length ? h("p", {}, "Kandidaat-lessen (worden eerst getest op nieuwe trades):") : null,
      p.lessons.length ? h("ul", {}, p.lessons.map((l) => h("li", { class: l.accepted ? "" : "muted" }, `${l.label} → ${l.direction === "win" ? "beter" : "slechter"}: ${l.why}${l.accepted ? "" : ` (${l.note ?? "weggelaten"})`}`))) : null)));
}

const euro = (x) => `€${Math.abs(x).toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const shareList = (xs, vs) => xs.length
  ? h("ul", {}, xs.map((x) => h("li", {}, `${x.label}: ${x.count}× (${pct0(x.share)}), tegen ${pct0(x.baseShare)} ${vs}`)))
  : h("p", { class: "muted" }, "Niets dat duidelijk vaker voorkwam.");
const candList = (ls) => ls.length
  ? h("div", {}, h("p", {}, "Kandidaat-lessen hieruit (alleen bewaard als ze op latere trades standhouden):"),
      h("ul", {}, ls.map((l) => h("li", { class: l.accepted ? "" : "muted" }, `${l.label} → ${l.direction === "win" ? "beter" : "slechter"}: ${l.why}${l.accepted ? "" : ` (${l.note ?? "weggelaten"})`}`))))
  : null;

/** The worst moment of its own picks (7 and 30 days) and why it happened (Jarne, 12 Dec). */
function worstBlock(w) {
  const title = "Slechtste moment van het eigen oordeel";
  if (!w || (!w.d7 && !w.d30)) return h("div", {}, h("h3", {}, title), empty("Nog geen: pas als er genoeg trades vooraf beoordeeld zijn (minstens 20 in de periode) en de eigen keuzes ooit daalden."));
  const period = (m, label) => m ? h("div", {},
    h("h4", {}, `${label}: −${euro(m.drop)} bij €10 per trade, van ${stamp(m.from)} tot ${stamp(m.to)}`),
    h("p", { class: "muted" }, `${m.n} trades in die daling (${m.losers} met verlies), van de ${m.picks} eigen keuzes in de periode.`),
    table(["Coin", "Gesloten", "Resultaat na kosten", "€"], m.trades.map((t) => h("tr", {},
      h("td", {}, `${t.label}${t.side === "short" ? " (short)" : ""}`), h("td", {}, t.day), h("td", { class: tone(t.ret) }, pc(t.ret)), h("td", { class: tone(t.eur) }, `${t.eur < 0 ? "−" : "+"}${euro(t.eur)}`)))),
    h("p", {}, "Wat deze trades vaker hadden dan alle eigen keuzes:"),
    shareList(m.common, "van alle eigen keuzes")) : null;
  return h("div", {}, h("h3", {}, title),
    h("p", { class: "muted" }, `Bekeken ${ago(w.at)}: de grootste val van de lopende winst van zijn eigen keuzes ("instappen", vooraf beoordeeld zonder de uitkomst te kennen).`),
    w.why ? h("p", {}, h("strong", {}, "Oorzaak volgens de post-mortem: "), w.why) : null,
    period(w.d7, "Laatste 7 dagen"),
    period(w.d30, "Laatste 30 dagen"),
    candList(w.lessons ?? []));
}

/** The big winners it skipped, why, and what set them apart from the skipped losers (Jarne, 12 Dec). */
function missedBlock(m) {
  const title = "Gemiste winnaars (overgeslagen, toch boven +50%)";
  if (!m) return h("div", {}, h("h3", {}, title), empty("Nog geen: pas als er genoeg trades vooraf beoordeeld zijn (minstens 20 in 30 dagen)."));
  return h("div", {}, h("h3", {}, title),
    h("p", { class: "muted" }, `Bekeken ${ago(m.at)}, laatste ${m.days} dagen: ${m.winners} van de ${m.skipped} overgeslagen of twijfel-trades sloten boven +50% na kosten, tegen ${m.losers} die verlies maakten.`),
    m.why ? h("p", {}, h("strong", {}, "Waarom gemist volgens de post-mortem: "), m.why) : null,
    m.top.length
      ? table(["Coin", "Resultaat na kosten", "Oordeel vooraf", "Waarom overgeslagen (model)", "Uitleg"], m.top.map((t) => h("tr", {},
          h("td", {}, `${t.label}${t.side === "short" ? " (short)" : ""}`), h("td", { class: tone(t.ret) }, pc(t.ret)),
          h("td", {}, `${DECISION[t.decision] ?? t.decision}${t.score == null ? "" : ` (${Math.round(t.score)})`}`), h("td", {}, t.reason || "–"), h("td", {}, t.why || "–"))))
      : empty("Geen grote winnaar overgeslagen in deze periode.", true),
    m.top.length ? h("p", {}, "Wat de gemiste winnaars vaker hadden dan de overgeslagen verliezers (zichtbaar bij instap):") : null,
    m.top.length ? shareList(m.distinguishing, "van de overgeslagen verliezers") : null,
    h("p", { class: "muted" }, "Een les die meer laat instappen wordt alleen bewaard als ze op latere trades na kosten wint, niet vaker verliest en niet dieper daalt dan alle trades samen."),
    candList(m.lessons ?? []));
}

/** Which free outside sources are connected, when they were last fetched, the latest headlines and what trends now (Jarne, 12 Dec). */
function sourcesBlock(v) {
  const title = "Bronnen: gratis buiteninformatie";
  if (!v) return h("div", {}, h("h3", {}, title), empty("Nog geen bronnen opgehaald."));
  const m = v.market;
  return h("div", {}, h("h3", {}, title),
    h("p", { class: "muted" }, "Openbare bronnen zonder sleutel of kosten. Elk signaal krijgt alleen wat de Brain vóór de instap al had opgehaald (geen kijken in de toekomst); " +
      "die kenmerken gaan mee in het model en in het zoeken naar lessen (ook in combinatie met de andere kenmerken)."),
    table(["Bron", "Hoe vaak", "Laatst opgehaald", "Stand", "Items"], v.sources.map((s) => h("tr", {},
      h("td", {}, link(s.url, s.name)), h("td", {}, s.every), h("td", {}, s.at ? ago(s.at) : "nog niet"),
      h("td", { class: s.ok == null ? "" : s.ok ? "inv-ok" : "inv-risk" }, s.ok == null ? (s.note ?? "nog niet geprobeerd") : s.ok ? `verbonden${s.note ? ` (${s.note})` : ""}` : `niet bereikbaar${s.error ? `: ${s.error}` : ""}${s.okAt ? ` (laatst gelukt ${ago(s.okAt)})` : ""}`),
      h("td", {}, String(s.count))))),
    h("p", { class: "muted" }, `Bewaard: ${v.counts.news ?? 0} nieuwskoppen (${v.counts.news24h ?? 0} in de laatste 24 uur), ${v.counts.cg_trending ?? 0} trending-momentopnames, ` +
      `${(v.counts.dex_boosts_latest ?? 0) + (v.counts.dex_boosts_top ?? 0)} boost-momentopnames, ${v.counts.dex_profiles ?? 0} profiel-momentopnames.` +
      (m && m.mcapChange24h != null ? ` Hele cryptomarkt: ${m.mcapChange24h >= 0 ? "+" : "−"}${Math.abs(m.mcapChange24h).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}% in 24 uur${m.btcDominance != null ? `, BTC ${Math.round(m.btcDominance)}% van de markt` : ""}.` : "")),
    grokBlock(v),
    h("h4", {}, `Nu trending op CoinGecko${v.trendingAt ? ` (${ago(v.trendingAt)})` : ""}`),
    v.trending.length ? h("p", {}, v.trending.map((t) => `${t.symbol}${t.rank ? ` (#${t.rank})` : ""}`).join(", ")) : empty("Nog geen trending-lijst.", true),
    v.boosts.length ? h("p", { class: "muted" }, `Geboost op DexScreener: ${v.boosts.map((b) => `${b.chain} ${b.address.length > 12 ? `${b.address.slice(0, 4)}…${b.address.slice(-4)}` : b.address}${b.total ? ` (${b.total})` : ""}`).join(", ")}`) : null,
    h("h4", {}, "Laatste nieuwskoppen"),
    v.headlines.length
      ? table(["Wanneer", "Kop", "Bron", "Coins", "Toon"], v.headlines.map((x) => h("tr", {},
          h("td", {}, ago(x.at)), h("td", {}, link(x.link, x.title)), h("td", {}, x.feed), h("td", {}, x.coins.join(", ") || "–"), h("td", { class: TONE[x.tone] ?? "" }, x.tone))))
      : empty("Nog geen nieuws opgehaald (elk uur).", true));
}

const eur = (c) => `€${(c / 100).toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const hours = (xs, min) => (xs.length ? xs.map((x) => `${String(x).padStart(2, "0")}:${min}`).join(", ") : "geen");

/** Grok (X + the whole web): the schedule and today's spend, the latest warnings and web findings, and its ideas (Jarne, 12 Dec). */
function grokBlock(v) {
  const g = v.grok;
  if (!g) return null;
  return h("div", {},
    h("h4", {}, "Grok: X en het hele web"),
    h("p", {}, g.text),
    h("p", { class: "muted" }, `${g.configured ? "" : "Wacht op de xAI-sleutel (XAI_API_KEY). "}Vandaag uitgegeven: ${eur(g.spentTodayCents)} van ${eur(g.settings.capCents)}. ` +
      `Marktvragen om ${hours(g.marketHours, "14")}, onderzoeksvraag om ${hours(g.researchHours, "31")} (Praag). Eerst waarschuwingen over open posities en coins in overweging, dan vermeldingen, dan onderzoek; ` +
      "een vraag wordt overgeslagen als er minder dan haar verwachte kosten over is. Instelling learner.grok, alleen door de beheerder te wijzigen."),
    h("h4", {}, "Laatste waarschuwingen (X) en webberichten"),
    v.warnings?.length
      ? table(["Bekend", "Coin", "Wat", "Bron"], v.warnings.map((w) => h("tr", {},
          h("td", {}, ago(w.knownAt)), h("td", {}, w.coin),
          h("td", { class: w.kind === "x_warning" ? "inv-risk" : "" }, `${w.kind === "x_warning" ? "waarschuwing op X" : `web${w.type ? ` (${w.type})` : ""}`}: ${w.text}`),
          h("td", {}, w.url ? link(w.url, "open") : "–"))))
      : empty("Nog geen waarschuwingen of webberichten.", true),
    h("h4", {}, "Ideeën van Grok (nog niet getest)"),
    h("p", { class: "muted" }, "Nooit vanzelf toegepast. Een idee dat bij een bestaand kenmerk past, staat als kandidaat-les (oorsprong grok) in de walk-forward-test en telt pas als het op latere trades standhoudt."),
    v.ideas?.length
      ? h("ul", {}, v.ideas.map((x) => h("li", {}, h("strong", {}, x.idea), x.why ? ` – ${x.why}` : "",
          h("div", { class: "muted" }, `${ago(x.at)}${x.testableAs ? ` · test: ${x.testableAs}${x.tested ? " (kandidaat-les)" : " (geen bestaand kenmerk)"}` : " · niet als kenmerk te testen"}`, x.url ? " · " : "", x.url ? link(x.url, "bron") : null))))
      : empty("Nog geen ideeën.", true));
}

const FOCUS = { positie: "open positie", signaal: "nieuw signaal", les: "les bijna beslist", bronnen: "nieuwe bronnen en methodes" };
const FTYPE = { warning: "waarschuwing", positive: "positief", context: "context", method: "methode", source: "bron" };
const MSTATUS = { running: "in de test", kept: "behouden", dropped: "losgelaten" };
const MORIGIN = { onderzoek: "eigen onderzoek", collega: "collega in Overleg", "eigen gat": "eigen gat" };

/**
 * The trader's own web research and its mini-brain (Jarne, 16 Dec): research budget used today, the last findings with
 * their two sources (or "onbevestigd"), and the methods on trial with their status. Folded; all text through h().
 */
function researchBlock(r, m) {
  const title = "Eigen webonderzoek en nieuwe methodes";
  if (!r && !m) return null;
  const s = r?.settings;
  return h("details", {},
    h("summary", {}, r ? `${title}: vandaag ${eur(r.spentTodayCents)} van ${eur(s.capCents)} onderzoeksbudget, ${r.last24h.confirmed} bevestigd en ${r.last24h.unconfirmed} onbevestigd (24 u)` : title),
    r ? h("p", { class: "muted" }, `${r.configured ? "" : "Wacht op de Claude-sleutel. "}${s.enabled ? `Elk uur van ${String(s.fromHour).padStart(2, "0")}:27 tot ${String(s.toHour).padStart(2, "0")}:27 (Praag)` : "Staat uit"} één gerichte vraag met hoogstens ${s.maxSearches} zoekopdrachten; vandaag ${r.questionsToday} vraag/vragen. ` +
      `Eigen daglimiet ${eur(s.capCents)} binnen het dagbudget van de Brain: een vraag gaat alleen door als ze er nog zeker in past. Een bevinding telt pas als twee onafhankelijke websites hetzelfde zeggen; ` +
      "met één bron blijft ze onbevestigd en wordt nooit een les, kenmerk of papieren trade. Instelling learner.research.") : null,
    r?.findings?.length
      ? table(["Bekend", "Waarover", "Bevinding", "Bronnen"], r.findings.map((f) => h("tr", {},
          h("td", {}, ago(f.at)), h("td", {}, `${FOCUS[f.focus] ?? f.focus ?? "–"}${f.coin ? ` · ${f.coin}` : ""}`),
          h("td", { class: f.type === "warning" ? "inv-risk" : f.type === "positive" ? "inv-ok" : "" }, `${FTYPE[f.type] ?? f.type}: ${f.claim}${f.testableAs ? ` (test: ${f.testableAs})` : ""}`),
          h("td", {}, f.confirmed
            ? h("span", {}, ...f.sources.flatMap((u, i) => [i ? " · " : "", link(u, `bron ${i + 1}`)]))
            : h("span", { class: "muted" }, "onbevestigd", ...(f.sources[0] ? [" (", link(f.sources[0], "1 bron"), ")"] : []))))))
      : empty("Nog geen bevindingen (elk uur van 07:27 tot 23:27).", true),
    h("h4", {}, m ? `Nieuwe methodes: ${m.counts.running} in de test, ${m.counts.kept} behouden, ${m.counts.dropped} losgelaten` : "Nieuwe methodes"),
    h("p", { class: "muted" }, "Elke ochtend (08:37) één nieuwe methode, 7 dagen op papier naast de huidige aanpak op signalen die ze nog niet zag; behouden als ze na kosten beter doet. " +
      "Methodes kiezen alleen welke signalen, nooit de inzet: een grote, goed onderbouwde papieren inzet blijft mogelijk."),
    m?.trials?.length
      ? table(["Methode", "Waar vandaan", "Stand", "Uitkomst"], m.trials.map((t) => h("tr", {},
          h("td", {}, t.label), h("td", {}, MORIGIN[t.origin] ?? t.origin),
          h("td", { class: t.status === "kept" ? "inv-ok" : t.status === "dropped" ? "inv-risk" : "" }, t.status === "running" ? `${MSTATUS.running}, oordeel ${until(t.endsAt)}` : MSTATUS[t.status] ?? t.status),
          h("td", {}, t.verdict ?? "–"))))
      : empty("Nog geen methodes geprobeerd.", true));
}

/** The retro study: per missed winner what we would have known then and what we know only now, and the conclusion (Jarne, 12 Dec). */
function retroBlock(r) {
  const title = "Retro-studie: wat hadden we kunnen weten?";
  if (!r) return h("div", {}, h("h3", {}, title), empty("Nog niet gedaan: elke nacht om 02:51."));
  const diffRow = (d) => h("tr", {}, h("td", {}, d.label), h("td", {}, `${d.winners} (${pct0(d.wShare)})`), h("td", {}, `${d.losers} (${pct0(d.lShare)})`), h("td", {}, d.sure ? "ja" : "kan toeval zijn"));
  const DIFF = ["Kenmerk", "Bij gemiste winnaars", "Bij overgeslagen verliezers", "Zeker genoeg?"];
  return h("div", {}, h("h3", {}, title),
    h("p", { class: "muted" }, `Bekeken ${ago(r.at)}, laatste ${r.days} dagen. Overgeslagen of twijfel (vooraf beoordeeld, zonder de uitkomst te kennen): ${r.skipped}; ` +
      `daarvan ${r.winners} boven +50% na kosten en ${r.losers} met verlies. "Toen" = wat bij instap bekend was (dagboek, momentopnames van vóór de instap, de vaste aanmaaktijd van het paar); ` +
      `"nu" = wat DexScreener vandaag zegt (kan later veranderd zijn, dus nooit een les).${r.pairs?.asked ? ` DexScreener vond ${r.pairs.found} van ${r.pairs.asked} coins.` : ""}`),
    h("p", {}, h("strong", {}, "Conclusie: "), r.conclusion),
    r.top.length
      ? table(["Coin", "Resultaat", "Oordeel vooraf", "Toen bekend", "Pas nu bekend"], r.top.map((t) => h("tr", {},
          h("td", {}, t.label), h("td", { class: tone(t.ret) }, pc(t.ret)), h("td", {}, `${DECISION[t.decision] ?? t.decision}${t.score == null ? "" : ` (${Math.round(t.score)})`}: ${t.reason || "–"}`),
          h("td", {}, t.then.join("; ")), h("td", { class: "muted" }, t.now.join("; ")))))
      : null,
    r.then.length ? h("div", {}, h("h4", {}, "Toen bekend: wat de winnaars van de verliezers scheidde"), table(DIFF, r.then.map(diffRow))) : null,
    r.now.length ? h("details", {}, h("summary", {}, "Pas nu bekend (niet bruikbaar als les)"), table(DIFF, r.now.map(diffRow))) : null,
    candList(r.candidates ?? []),
    afterBlock(r.after));
}

/** Do promoted or mentioned coins keep rising after the first hour, or dump? Per source (Jarne, 12 Dec). */
function afterBlock(a) {
  if (!a) return null;
  return h("div", {}, h("h4", {}, "Na het signaal: doorstijgen of dumpen? (per bron)"),
    h("p", { class: "muted" }, `Koers 1 en 24 uur na het signaal (marktprijs, vóór kosten; GeckoTerminal en Hyperliquid). Gemeten: ${a.measured} van ${a.candidates} signalen met gegevens over promotie of vermeldingen. Dumpen = 30% of meer lager na 24 uur.`),
    h("p", {}, h("strong", {}, "Antwoord: "), a.conclusion),
    a.groups.length
      ? table(["Bron bij instap", "Signalen", "Hoger na 1 uur", "Mediaan 1 uur", "Daarvan nog hoger na 24 uur", "Dumpt na 24 uur", "Mediaan 24 uur"], a.groups.map((g) => h("tr", {},
          h("td", {}, g.group), h("td", {}, String(g.n)), h("td", {}, `${g.up1} (${g.n ? pct0(g.up1 / g.n) : "–"})`), h("td", { class: tone(g.median1) }, pc(g.median1)),
          h("td", {}, `${g.keptRising} van ${g.up1}`), h("td", { class: g.dumped ? "inv-risk" : "" }, `${g.dumped} van ${g.n24}`), h("td", { class: tone(g.median24) }, pc(g.median24)))))
      : empty("Nog niets gemeten.", true));
}

function signalsBlock(signals) {
  return h("div", {}, h("h3", {}, "Laatste signalen en het eigen oordeel"),
    signals.length
      ? table(["Wanneer", "Coin", "Markt", "Score", "Oordeel", "Waarom", "Uitkomst (kopiëren)"], signals.map((s) => h("tr", {},
          h("td", {}, ago(s.at)), h("td", {}, `${s.label}${s.side === "short" ? " (short)" : ""}`), h("td", {}, s.market ?? "–"), h("td", {}, s.score == null ? "–" : String(Math.round(s.score))),
          h("td", { class: s.decision === "enter" ? "inv-ok" : s.decision === "skip" ? "inv-risk" : "" }, DECISION[s.decision] ?? "–"), h("td", {}, s.reason ?? "–"),
          h("td", { class: tone(s.ret) }, s.closedAt ? pc(s.ret) : "nog open"))))
      : empty("Nog geen signalen beoordeeld."));
}

function adviceBlock(advice) {
  const NAME = { crypto: "Crypto (tegen BTC)", stock: "Aandelen (tegen een wereld-ETF)" };
  return h("div", {}, h("h3", {}, "Beleggingsadviezen nagekeken"),
    h("p", { class: "muted" }, "Elke dag krijgt elke munt en elk bedrijf op de radar een advies (geleidelijk kopen, wachten of niet kopen). Na 1 en na 4 weken kijkt de Brain of het klopte: kopen klopt als het beter deed dan de maatstaf, niet kopen als het slechter deed. Geen advies om blind te volgen: jij beslist."),
    ...advice.map((d) => h("div", {}, h("h4", {}, `${NAME[d.domain] ?? d.domain}: ${d.logged} adviezen, ${d.today} vandaag`),
      table(["Advies", "Na 1 week: klopte", "Gemiddeld t.o.v. maatstaf", "Na 4 weken: klopte", "Gemiddeld t.o.v. maatstaf"], ["kopen", "wachten", "niet"].map((a) => {
        const w = d.card.find((c) => c.advice === a && c.horizon === "1w");
        const m = d.card.find((c) => c.advice === a && c.horizon === "4w");
        const cell = (x) => (x.n ? (x.right == null ? `${x.n} (geen oordeel)` : `${pct0(x.right)} van ${x.n}`) : "nog niets");
        return h("tr", {}, h("td", {}, ADVICE[a]), h("td", {}, cell(w)), h("td", { class: tone(w.meanExcess) }, pc(w.meanExcess)), h("td", {}, cell(m)), h("td", { class: tone(m.meanExcess) }, pc(m.meanExcess)));
      })))));
}

const leverEur = (x) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}€${Math.abs(x).toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const runText = (m) => (m ? `${leverEur(m.netEur)} · ${m.n} trades · ${pct0(m.winRate)} winst · daling €${m.maxDdEur.toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "–");

/** The self-improvement loop (Jarne, 14 Dec): every lever with its value now, the last night's test, and every change with its effect since. */
function leversBlock(v) {
  if (!v) return null;
  const l = v.last;
  return h("div", {},
    h("h3", {}, "Zelfverbetering: hefbomen (papier)"),
    h("p", { class: "muted" }, v.rules),
    table(["Hefboom", "Nu", "Waar het vandaan komt", "Kandidaten", "Laatst gewijzigd"], v.levers.map((x) => h("tr", {},
      h("td", {}, x.label), h("td", {}, x.current), h("td", {}, x.origin), h("td", {}, x.candidates.join(" · ")), h("td", {}, x.lastChange ? ago(x.lastChange) : "–")))),
    l
      ? h("div", {},
          h("h4", {}, `Laatste test ${ago(l.at)}: ${l.trades} trades van ${l.days} dagen (${l.withPaths} met koersverloop na de instap)`),
          h("p", { class: "muted" }, `Huidige instellingen: oudere twee derde ${runText(l.base.sel)}; nieuwste derde ${runText(l.base.conf)}. ` +
            (l.promote ? `Gewijzigd: ${l.promote.label} van ${l.promote.from} naar ${l.promote.to} (${l.promote.verdict}).` : "Die nacht niets gewijzigd.")),
          table(["Hefboom", "Nu (nieuwste derde)", "Beste kandidaat", "Kandidaat (nieuwste derde)", "Oordeel"], l.levers.map((x) => h("tr", {},
            h("td", {}, x.label), h("td", { class: tone(x.cur?.netEur) }, runText(x.cur)), h("td", {}, x.best ? x.best.value : "–"),
            h("td", { class: x.best?.passes ? "inv-ok" : tone(x.best?.conf?.netEur) }, x.best ? runText(x.best.conf) : "–"), h("td", {}, x.verdict)))),
          l.combos.length
            ? h("details", {}, h("summary", {}, `Willekeurige combinaties (de beste ${l.combos.length}; alleen ter info, nooit zelf ingevoerd)`),
                table(["Combinatie", "Nieuwste derde", "Oordeel"], l.combos.map((c) => h("tr", {}, h("td", {}, c.text), h("td", { class: tone(c.conf.netEur) }, runText(c.conf)), h("td", {}, c.verdict)))))
            : null)
      : h("p", { class: "muted" }, "Nog geen test: de eerste is vannacht om 03:51."),
    v.changes.length
      ? table(["Wanneer", "Wijziging", "Waarom", "Ervoor → erna (nieuwste derde)", "Effect sindsdien (nieuw tegen oud)"], v.changes.map((c) => h("tr", {},
          h("td", {}, stamp(c.at)), h("td", {}, `${c.kind === "revert" ? "Teruggedraaid: " : ""}${c.text}`), h("td", {}, c.verdict),
          h("td", {}, c.before && c.after ? `${runText(c.before)} → ${runText(c.after)}` : "–"),
          h("td", { class: c.effect ? tone(c.effect.newV.netEur - c.effect.oldV.netEur) : "" }, c.effect ? `${leverEur(c.effect.newV.netEur)} tegen ${leverEur(c.effect.oldV.netEur)} (${c.effect.newV.n} tegen ${c.effect.oldV.n} trades)${c.reviewedAt ? (c.worse ? " · na een week slechter" : " · na een week bevestigd") : ""}` : "nog niet gemeten"))))
      : h("p", { class: "muted" }, "Nog geen wijzigingen."));
}

const CAUSE_TONE = { "systeemfout (opgelost)": "muted", systeemfout: "inv-risk", "berekend risico": "inv-ok", "eigen oordeel": "inv-risk" };
const LESSON_STATUS = { candidate: "in de test", kept: "houdt stand", dropped: "vervallen" };

/**
 * "Fouten van de portefeuille" (Jarne, 16 Dec): the paper portfolio's own mistakes of the last days, each with its
 * numbers, why it was wrong, what prevents it, the lesson it became and the levers the self-improvement tests for it.
 * A system fault is labelled as such: it teaches the guard, not a market lesson. Not less risk: calculated risk.
 */
function portfolioBlock(p) {
  const title = "Fouten van de portefeuille";
  if (!p) return h("details", {}, h("summary", {}, title), empty("Nog niet nagekeken: dat gebeurt bij elke post-mortem (03:31 en 15:31)."));
  const card = (f) => h("details", { open: f === p.findings[0] },
    h("summary", {}, h("span", { class: CAUSE_TONE[f.cause] ?? "" }, `[${f.cause}] `), f.title),
    h("ul", {}, f.facts.map((x) => h("li", {}, x))),
    h("p", {}, h("strong", {}, "Waarom fout: "), f.why),
    h("p", {}, h("strong", {}, "Wat het voorkomt: "), f.prevent),
    f.lesson
      ? h("p", {}, h("strong", {}, "Les: "), f.lesson.label, f.lesson.stored
          ? ` (${LESSON_STATUS[f.lesson.status] ?? "in de test"}${f.lesson.verdict ? `: ${f.lesson.verdict}` : ""})`
          : " (niet bewaard: geen bekend kenmerk)")
      : h("p", { class: "muted" }, "Geen nieuwe les: de bestaande regels en hefbomen dekken dit."),
    f.levers.length
      ? h("p", { class: "muted" }, `Hefbomen (op papier getest): ${f.levers.map((l) => `${l.label}: nu ${l.current}${l.verdict ? ` (laatste test: ${l.verdict})` : ""}`).join(" · ")}`)
      : null);
  return h("details", {},
    h("summary", {}, `${title} (${p.findings.length}, laatste ${p.days} dagen)`),
    h("p", { class: "muted" }, `Nagekeken ${ago(p.at)}. Een grote, bewuste inzet op sterk bewijs is geen fout (berekend risico); fout is een toevallige of te grote inzet op zwak bewijs, of te klein inzetten op een sterk signaal dat gelijk kreeg. ` +
      "Een systeemfout leert de bewaking, geen marktles. Alleen papier."),
    p.explanation ? h("p", {}, h("strong", {}, "Uitleg van de post-mortem: "), p.explanation) : null,
    p.findings.length ? h("div", {}, p.findings.map(card)) : empty("Geen fouten gevonden in deze periode.", true));
}

/** The whole section, loading on its own; `invest` adds the review of the daily investment calls. */
export function learnerSection({ invest = false } = {}) {
  const title = "Lerende trader (papier): eigen oordeel, lessen en scorebord";
  const box = h("div", { class: "panel" }, h("h2", {}, title), h("p", { class: "muted" }, "Laden…"));
  api("/api/learner").then((r) => {
    const j = (d, k) => r.journal.filter((x) => x.domain === d && (!k || x.kind === k)).reduce((a, x) => a + x.n, 0);
    fill(box,
      h("h2", {}, title),
      h("p", { class: "muted" }, `Dagboek: ${j("trade", "signal")} signalen sinds de start en ${j("trade", "history")} oudere trades; ${j("crypto")} crypto- en ${j("stock")} aandelenadviezen. ` +
        "Het volgt op papier alleen zijn eigen \"instappen\" (score 60+). Nooit echt geld: de €100 is jouw beslissing als de regel hieronder gehaald is."),
      activityBlock(r.activity),
      scoreboardBlock(r.scoreboard),
      modelBlock(r.model),
      lessonsBlock(r.lessons, r.lessonCounts),
      postmortemBlock(r.postmortems),
      worstBlock(r.insights?.worst),
      missedBlock(r.insights?.missed),
      portfolioBlock(r.portfolio),
      retroBlock(r.retro),
      leversBlock(r.levers),
      sourcesBlock(r.sources),
      researchBlock(r.research, r.methods),
      signalsBlock(r.signals),
      invest ? adviceBlock(r.advice) : null);
  }).catch((e) => fill(box, h("h2", {}, title), empty(`Laden mislukt: ${e.message}`)));
  return box;
}
