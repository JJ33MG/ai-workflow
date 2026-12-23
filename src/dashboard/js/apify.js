// The Datawinkel page (Jarne, 15 Dec): every Apify Actor with its status, price, Store text (README), the zip to put
// on Apify and Jarne's steps. Status comes from the Apify API once the Brain has a token, else from actors.json.
import { act, ago, api, empty, fill, h, table } from "./core.js";
import { freshLine, updatedAt } from "./freshness.js";

const STATUS = {
  building: ["🛠️ In de maak", "Nog niet klaar."],
  waiting: ["⏳ Klaar: wacht op jou om te publiceren", "Gebouwd en getest; volg de stappen hieronder."],
  live: ["🟢 Live in de Apify Store", ""],
  paused: ["⏸️ Gepauzeerd", ""],
};

// Light formatting, like the Werklijst page: headings, lists and text, all as text nodes.
function text(md) {
  return md.split("\n").map((line) => {
    if (/^#{1,4} /.test(line)) return h("h3", { class: "flush" }, line.replace(/^#+ /, ""));
    if (!line.trim()) return h("div", { class: "doc-gap" });
    return h("p", { class: "flush doc-line" }, line);
  });
}

// Store visibility (17 Dec, GET-USERS.md): daily check whether the Actor shows up in the Store's default search (the
// one AI agents use too). The line is the server's; here only an icon and the date.
const VIS_ICON = { visible: "🟢", hidden: "🔴", not_found: "🟠", not_public: "⚪", error: "⚠️" };

function visibilityLine(x, at) {
  if (!x) return null;
  return h("p", { class: "flush" }, h("strong", {}, "Vindbaarheid in de Store: "), `${VIS_ICON[x.state] ?? ""} ${x.line}`,
    x.previous ? ` (laatste gelukte controle: ${x.previous.line})` : "", h("span", { class: "muted" }, ` · ${updatedAt(at, new Date(), 13 * 60).text}`));
}

function visibilityBlock(vis, f) {
  const head = h("h2", { class: "flush" }, "Vindbaarheid in de Store-zoekfunctie");
  if (!vis) return h("div", { class: "panel" }, head, empty("Nog niet gecontroleerd: dat gebeurt om 07:43, 13:43 en 19:43."));
  const days = [...new Set(vis.history.map((r) => r.date))].slice(-7);
  const slugs = [...new Set(vis.actors.map((a) => a.slug))];
  const cell = (slug, d) => {
    const r = vis.history.find((x) => x.slug === slug && x.date === d);
    if (!r) return "-";
    if (r.state === "visible") return `${VIS_ICON.visible} ${r.rank}`;
    if (r.state === "hidden") return `${VIS_ICON.hidden} verborgen${r.rankAll ? ` (${r.rankAll})` : ""}`;
    return `${VIS_ICON[r.state] ?? ""} ${{ not_found: "niet in top 100", not_public: "niet publiek", error: "fout" }[r.state] ?? r.state}`;
  };
  return h("div", { class: "panel" }, head,
    h("p", { class: "muted flush" }, "Drie keer per dag (07:43, 13:43, 19:43) zoekt de Brain onze Actors op in de openbare Store-zoekfunctie (dezelfde die AI-agents gebruiken) en nog eens met verborgen Actors erbij. Alleen in die tweede lijst = verborgen, meestal omdat de identiteitscontrole (KYC) nog niet gedaan is."),
    ...vis.actors.map((a) => h("p", { class: "flush" }, h("strong", {}, `${a.slug}: `), `${VIS_ICON[a.state] ?? ""} ${a.line}`)),
    days.length ? table(["Actor", ...days], slugs.map((s) => h("tr", {}, h("td", {}, s), ...days.map((d) => h("td", {}, cell(s, d)))))) : null,
    h("p", { class: "muted flush" }, `Beste plaats over de zoektermen; tussen haakjes de plaats met verborgen Actors erbij. Laatste controle: ${freshLine(vis.at, f, new Date(), 13 * 60).text} (07:43, 13:43, 19:43, en als je kijkt na een uur).`));
}

function card(a, vis) {
  const [st, note] = STATUS[a.status] ?? [a.status, ""];
  const price = a.priceUsdPer1000 != null ? `$${a.priceUsdPer1000.toFixed(2)} per 1.000 ${a.unit === "sight" ? "bezienswaardigheden" : a.unit === "place" ? "plekken" : "resultaten"}` : "prijs nog te kiezen";
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, a.title),
    h("p", { class: "muted flush" }, `${a.slug} · ${price}${a.added ? ` · gebouwd ${a.added}` : ""} · ${a.tests} testen`),
    h("p", {}, h("strong", {}, st), note ? ` ${note}` : "", a.statusSource === "apify" ? " (live gegevens van Apify)" : ""),
    vis ? visibilityLine(vis.actors.find((x) => x.slug === a.slug), vis.at) : null,
    a.live ? h("p", { class: "flush" }, `Gebruikers (30 dagen): ${a.live.users30d ?? "?"} · runs totaal: ${a.live.totalRuns ?? "?"}`) : null,
    h("p", { class: "flush" }, a.description),
    a.note ? h("p", { class: "muted flush" }, a.note) : null,
    h("div", { class: "actions" },
      a.live?.storeUrl ? h("a", { class: "btn btn-primary", href: a.live.storeUrl, target: "_blank", rel: "noopener" }, "▶ Open in de Store") : null,
      a.zip ? h("a", { class: "btn", href: a.zip, download: "" }, "⬇ Zip (code)") : null,
      a.logo ? h("a", { class: "btn", href: a.logo, download: "" }, "⬇ Logo voor de Store") : null,
      a.status !== "live" ? h("a", { class: "btn", href: "https://console.apify.com/actors", target: "_blank", rel: "noopener" }, "📤 Apify Console") : null),
    a.readme ? h("details", {}, h("summary", {}, "Store-tekst (README)"), h("div", { class: "doc-text" }, text(a.readme))) : null);
}

// The Datawinkel agent (15 Dec): the weekly Store study, proposals with their evidence, ours against the leaders,
// lessons and today's cost. All numbers come from the server; text goes in as text nodes.
const eurc = (c) => `€${(c / 100).toFixed(2).replace(".", ",")}`;
const pct = (x) => (x == null ? "?" : `${Math.round(x * 100)}%`);
const usd = (x) => (x == null ? "?" : `$${x}`);
const FLAG = { crowded: "druk", open: "open niche", dying: "krimpt", growing: "groeit" };

function clusterRow(c, labels) {
  const lead = c.leaders[0];
  return h("tr", {},
    h("td", {}, labels?.[c.key]?.label ?? c.label),
    h("td", {}, String(c.actors)),
    h("td", {}, c.users30d.toLocaleString("nl-BE")),
    h("td", {}, String(c.good)),
    h("td", {}, pct(c.top3Share)),
    h("td", {}, usd(c.medianPricePer1000)),
    h("td", {}, `$${c.revenueLow.toLocaleString("nl-BE")}-${c.revenueHigh.toLocaleString("nl-BE")}`),
    h("td", {}, c.flags.map((f) => FLAG[f] ?? f).join(", ") || "-"),
    h("td", {}, lead ? h("a", { href: lead.url, target: "_blank", rel: "noopener" }, `${lead.title} (${lead.users30d}/maand)`) : "-"));
}

function marketBlock(m) {
  if (!m) return h("div", { class: "panel" }, h("h2", { class: "flush" }, "Marktkaart"), empty("Nog geen Store-studie: die draait elke maandag om 04:37."));
  const head = ["Cluster", "Actors", "Gebruikers/maand", "Goede", "Top 3", "Mediaanprijs /1.000", "Geschatte omzet/maand (cluster)", "Signaal", "Leider"];
  const part = (title, list) => list.length ? [h("h3", { class: "flush" }, title), table(head, list.map((c) => clusterRow(c, m.labels)))] : [];
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, `Marktkaart Apify Store (${m.week})`),
    h("p", { class: "muted flush" }, `${m.read.toLocaleString("nl-BE")} actieve Actors gelezen van ${m.total?.toLocaleString("nl-BE") ?? "?"} in de Store, ${m.users30d.toLocaleString("nl-BE")} gebruikers per maand samen · ${ago(m.at)}`),
    m.summary ? h("p", {}, m.summary) : null,
    ...part("Open niches (vraag, weinig goede Actors)", m.open),
    ...part("Groeit", m.growing),
    ...part("Krimpt", m.dying),
    ...part("Grootste clusters", m.top),
    h("details", {}, h("summary", {}, "Waarom de leiders verkopen"), ...Object.entries(m.labels ?? {}).map(([k, l]) => h("p", { class: "flush" }, h("strong", {}, `${l.label}: `), l.whySell))),
    h("p", { class: "muted flush" }, `Omzet is een schatting, geen echte cijfers: ${m.formula}`));
}

function proposalsBlock(v) {
  const rows = v.proposals.map((p) => h("div", { class: "doc-gap" },
    h("p", { class: "flush" }, h("strong", {}, p.title), ` · ${p.cluster} · score ${p.total} · ${p.idea ? ({ new: "wacht op jou", build: "ja", done: "gebouwd", no: "nee", later: "later" }[p.idea.status] ?? p.idea.status) : "?"}`),
    h("p", { class: "flush" }, p.concept?.oneLiner ?? ""),
    p.whyNot ? h("p", { class: "muted flush" }, `Waarom niet: ${p.whyNot}`) : null,
    p.idea?.feedback ? h("p", { class: "muted flush" }, `Jouw reden: ${p.idea.feedback}`) : null));
  const cands = v.candidates.map((c) => h("tr", {}, h("td", {}, c.title), h("td", {}, c.cluster), h("td", {}, String(c.total)), h("td", {}, c.verdict === "proposed" ? "voorgesteld" : (c.gates ?? []).join("; ") || "-")));
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Voorstellen voor nieuwe Actors"),
    h("p", { class: "muted flush" }, `Laatste 4 weken: ${v.scoreboard.proposed} voorgesteld, ${v.scoreboard.yes} ja, ${v.scoreboard.no} nee, ${v.scoreboard.open} open. Niets wordt gebouwd of gepubliceerd zonder jouw Ja.`),
    ...(rows.length ? rows : [empty("Nog geen voorstellen.")]),
    cands.length ? h("details", {}, h("summary", {}, `Alle kandidaten van de laatste run (${cands.length})`), table(["Kandidaat", "Cluster", "Score", "Uitkomst"], cands)) : null);
}

function oursBlock(v) {
  const items = v.postMortem?.items ?? [];
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Onze Actors tegen de leiders van hun cluster"),
    ...(items.length ? items.map((p) => {
      const hist = (v.own ?? []).filter((o) => o.slug === p.slug).slice(-6);
      return h("div", { class: "doc-gap" },
        h("h3", { class: "flush" }, `${p.slug} · ${p.clusterLabel}`),
        h("p", { class: "flush" }, `Weken: ${hist.map((o) => `${o.week} ${o.isPublic ? `${o.users30d ?? "?"} gebr.` : "niet publiek"}`).join(" · ") || "nog geen cijfers"}`),
        p.leaders.length ? table(["Leider", "Gebruikers/maand", "Totaal", "Score", "Prijs /1.000"], p.leaders.slice(0, 3).map((l) => h("tr", {},
          h("td", {}, h("a", { href: l.url, target: "_blank", rel: "noopener" }, l.title)), h("td", {}, String(l.users30d)), h("td", {}, String(l.totalUsers)),
          h("td", {}, l.rating != null ? `${l.rating}★ (${l.reviews})` : "-"), h("td", {}, usd(l.pricePer1000))))) : null,
        h("ul", {}, p.fixes.map((f) => h("li", {}, f))));
    }) : [empty("Nog geen vergelijking: die komt met de Store-studie van maandag.")]));
}

function lessonsBlock(v) {
  const li = (l) => h("li", {}, `${l.polarity === "prefer" ? "WEL" : "NIET"}: ${l.rule} (${l.support} voor, ${l.against} tegen${l.kind === "hard" ? ", harde regel" : ""})`);
  const g = v.guidance;
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Wat de Datawinkel-agent geleerd heeft"),
    h("h3", { class: "flush" }, "Gehouden"), h("ul", {}, v.lessons.kept.map(li)),
    v.lessons.candidate.length ? [h("h3", { class: "flush" }, "Kandidaat (wordt gehouden na 2 bevestigingen)"), h("ul", {}, v.lessons.candidate.map(li))] : null,
    v.lessons.dropped.length ? [h("h3", { class: "flush" }, "Vervallen"), h("ul", {}, v.lessons.dropped.map(li))] : null,
    g ? h("details", {}, h("summary", {}, `Richtlijnen versie ${g.version} (${g.reason})`),
      h("p", { class: "flush" }, g.notes?.generator ?? ""), h("p", { class: "flush" }, g.notes?.critic ?? ""),
      h("div", { class: "actions" }, g.history.map((x) => h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/datawinkel/guidance/revert", { version: x.version }, `Terug naar versie ${x.version}?`) }, `↩ versie ${x.version}`)))) : null);
}

function costBlock(v) {
  return h("div", { class: "panel" },
    h("p", { class: "flush" }, `Datawinkel-agent: kost vandaag ${eurc(v.spentTodayCents)} van max ${eurc(v.settings.capCents)} (Claude) · ${v.settings.proposalsPerWeek} voorstel(len) per week · Store-studie ${v.last?.snapshot ? ago(v.last.snapshot.at) : "nog niet gedraaid"}`),
    h("div", { class: "actions" },
      [10, 20, 50].map((c) => h("button", { class: `btn btn-sm ${v.settings.capCents === c ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, "/api/datawinkel/settings", { capCents: c }) }, `max ${eurc(c)}/dag`)),
      [1, 2].map((n) => h("button", { class: `btn btn-sm ${v.settings.proposalsPerWeek === n ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, "/api/datawinkel/settings", { proposalsPerWeek: n }) }, `${n} voorstel/week`))));
}

async function agentView() {
  try {
    return { v: await api("/api/datawinkel"), error: null };
  } catch (err) {
    return { v: null, error: err.message };
  }
}

function agentBlocks({ v, error }) {
  if (!v) return [empty(`Datawinkel-studie laden mislukt: ${error}`)];
  return [costBlock(v), visibilityBlock(v.visibility, v.freshness?.["apify-visibility"]), marketBlock(v.market), proposalsBlock(v), oursBlock(v), lessonsBlock(v)];
}

export async function renderApify() {
  const root = document.getElementById("apify-body");
  if (!root) return;
  try {
    const [v, agent] = await Promise.all([api("/api/apify-store"), agentView()]);
    const vis = agent.v?.visibility ?? null;
    const apiLine = !v.api.configured
      ? "De Brain heeft nog geen Apify-sleutel (Railway-variabele APIFY_TOKEN, stap 6 hieronder): de status komt uit actors.json."
      : v.api.error
        ? `Apify-sleutel staat ingesteld, maar Apify gaf een fout: ${v.api.error}`
        : `Verbonden met Apify als ${v.api.username}.`;
    // Fresh numbers (Jarne, 21 Dec): the users and runs come live from Apify (at most 10 minutes old); say when.
    const liveLine = v.liveAt ? ` Gebruikers, runs en publieke status live van Apify, ${updatedAt(v.liveAt).text}.` : "";
    fill(root,
      h("div", { class: "panel" }, h("p", { class: "flush" }, apiLine + liveLine)),
      ...(v.actors.length ? v.actors.map((a) => card(a, vis)) : [empty("Nog geen Actors.")]),
      ...agentBlocks(agent),
      v.steps ? h("div", { class: "panel" }, h("details", { open: v.actors.some((a) => a.status === "waiting") }, h("summary", {}, "Jouw stappen (account, uitbetaling, sleutel, publiceren)"), h("div", { class: "doc-text" }, text(v.steps)))) : null,
      v.research ? h("div", { class: "panel" }, h("details", {}, h("summary", {}, "Onderzoek: waarom deze niches"), h("div", { class: "doc-text" }, text(v.research)))) : null);
  } catch (err) {
    fill(root, empty(`Datawinkel laden mislukt: ${err.message}`));
  }
}
