// "Uitschieters bij anderen" (16 Dec) on the Video's page: per niche the top 20 videos of the reference channels by
// views ÷ their own channel's median (GET /api/youtube/outliers, read every night at 03:33 through the official YouTube
// API), the reference-channel form per niche, and the latest scored hooks and titles. Server text only through h().
import { $, ago, api, empty, fill, h, table, toast } from "./core.js";

const n = (x) => (x == null ? "–" : Number(x).toLocaleString("nl-BE"));
const len = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
let loaded = 0;

async function send(btn, path, body, done) {
  btn.disabled = true;
  try {
    const r = await api(path, { method: "POST", body: JSON.stringify(body) });
    toast(r.message ?? "Bewaard");
    await done?.(r);
  } catch (e) {
    toast(e.message);
  } finally {
    btn.disabled = false;
  }
}

function refForm(niche, refs) {
  const area = h("textarea", { name: "channels", rows: "3", placeholder: "@kanaalnaam\nhttps://www.youtube.com/@kanaalnaam\nUC… (kanaal-id)" });
  area.value = refs.map((r) => r.input).join("\n");
  const note = h("div", {});
  const form = h("form", { class: "stack" },
    h("label", { class: "field" }, h("span", {}, "Referentiekanalen (één per regel, max 12)"), area),
    h("div", { class: "actions" }, h("button", { class: "btn btn-sm", type: "submit" }, "Bewaren")),
    note);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    send(form.querySelector("button"), "/api/youtube/outliers/channels", { niche, channels: area.value }, (r) => {
      fill(note, r.refused?.length ? h("p", { class: "error-text" }, `Niet herkend (geen handle, kanaal-id of kanaallink): ${r.refused.join(", ")}`) : null,
        h("p", { class: "muted" }, r.checked ? "Nagekeken bij YouTube." : "Wordt vannacht bij YouTube nagekeken."));
      loaded = 0;
      renderOutliers(true);
    });
  });
  return form;
}

function refList(refs) {
  if (!refs.length) return empty("Nog geen referentiekanalen: voeg hieronder kanalen toe (handle zoals @naam, kanaallink of kanaal-id). Er zijn er bewust geen verzonnen.");
  return h("ul", {}, refs.map((r) => h("li", {},
    r.id ? `✓ ${r.title || r.input} (${r.input})` : r.error ? `✗ ${r.input}: ${r.error}` : `… ${r.input}: wacht op controle bij YouTube`)));
}

function hookBlock(sets) {
  if (!sets?.length) return null;
  return h("details", {}, h("summary", {}, `Laatste hooks en titels met score (${sets.length})`),
    ...sets.map((s) => h("div", { class: "stack" },
      h("p", {}, h("strong", {}, s.topic), h("span", { class: "muted" }, ` · ${ago(s.at)}${s.experimentId ? " · bij een testvoorstel" : ""}`)),
      table(["Hook", "Score", "Waarom"], (s.hooks ?? []).map((x) => h("tr", {}, h("td", {}, x.text), h("td", { class: "num" }, String(x.score)), h("td", { class: "muted" }, x.why)))),
      table(["Titel", "Score", "Waarom"], (s.titles ?? []).map((x) => h("tr", {}, h("td", {}, x.text), h("td", { class: "num" }, String(x.score)), h("td", { class: "muted" }, x.why)))))));
}

function scoreForm(niche) {
  const input = h("input", { type: "text", name: "topic", placeholder: "Onderwerp, bv. What if the Moon fell to Earth?" });
  const out = h("div", {});
  const form = h("form", { class: "stack" },
    h("label", { class: "field" }, h("span", {}, "Hooks en titels laten scoren (goedkoop model, binnen de daglimiet van de coach)"), input),
    h("div", { class: "actions" }, h("button", { class: "btn btn-sm", type: "submit" }, "Scoren")),
    out);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    send(form.querySelector("button"), "/api/youtube/outliers/score", { niche, topic: input.value }, (r) => fill(out, hookBlock([r])));
  });
  return form;
}

function nichePanel(niche, refs, s, hooks) {
  const top = s?.top ?? [];
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, `Uitschieters bij anderen · ${niche.label}`),
    s?.channels?.length ? h("p", { class: "muted" }, s.channels.map((c) => `${c.title}: ${c.videos} video's${c.medianShort ? `, mediaan Short ${n(c.medianShort)}` : ""}${c.medianLong ? `, mediaan lang ${n(c.medianLong)}` : ""}${c.error ? ` (fout: ${c.error})` : ""}`).join(" · ")) : null,
    top.length
      ? table(["Ratio", "Video", "Weergaven", "Mediaan kanaal", "Leeftijd"], top.map((v) => h("tr", {},
        h("td", { class: "num" }, h("strong", {}, `${v.ratio}x`)),
        h("td", {}, h("a", { href: v.url, target: "_blank", rel: "noopener" }, v.title || v.id),
          h("div", { class: "muted" }, `${v.channelTitle} · ${v.format === "short" ? "Short" : "Lange video"} · ${len(v.seconds)}`)),
        h("td", { class: "num" }, n(v.views)),
        h("td", { class: "num" }, n(v.median)),
        h("td", { class: "num" }, `${v.ageDays} d`))))
      : (refs.length ? empty("Nog geen uitschieters (vanaf 3x de mediaan van het kanaal): de Brain leest de kanalen elke nacht om 03:33.") : null),
    h("h3", {}, "Referentiekanalen"),
    refList(refs),
    h("details", {}, h("summary", {}, "Kanalen toevoegen of wijzigen"), refForm(niche.id, refs)),
    hookBlock(hooks),
    h("details", {}, h("summary", {}, "Een onderwerp laten scoren"), scoreForm(niche.id)));
}

const dmy = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" });
/** 29 Dec: the study behind Black Box's new subject (GET /api/youtube/odds). No scores while it runs. */
export function oddsPanel(o) {
  const done = o && o.state !== "loopt";
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Welk onderwerp heeft de beste kans?"),
    h("p", { class: "muted" }, "Studie voor het nieuwe onderwerp van Black Box. Elke dag volgen we jonge kanalen met lange video's vanaf het begin, ook die niemand bekijkt. " +
      "Na 30 dagen lezen we precies dezelfde video's opnieuw. Verdwenen video's tellen als mislukt. Lukt = de helft haalt 5.000 views."),
    !o ? empty("Kon de studie niet laden.") : !o.at ? empty("De eerste kanalen komen erbij bij de eerstvolgende ronde (elke dag om 09:24).") : [
      h("p", {}, done
        ? (o.state === "winnaar" ? `Uitslag: ${o.winners[0]} wint duidelijk.` : o.state === "gelijkspel" ? `Uitslag: geen duidelijke winnaar. Dicht bij elkaar: ${o.winners.join(", ")}.` : `Uitslag: te weinig kanalen bij ${o.winners.join(", ")}.`)
        : `Loopt tot ${dmy(o.end)}. Tussenstanden tonen we bewust niet: die wijzen snel een toevalswinnaar aan.`),
      h("p", { class: "muted" }, `Bijgewerkt ${ago(o.at)}. Nieuwe kanalen tot ${dmy(o.enrolUntil)}; minstens ${o.minimum} per onderwerp nodig.`),
      h("ul", {}, o.topics.map((t) => h("li", {}, h("strong", {}, t.label), done
        ? `: ${t.pct}% lukt (tussen ${t.low}% en ${t.high}%), ${t.n} kanalen; ${t.also.map((x) => `${x.pct}% haalt ${x.bar.toLocaleString("nl-BE")}`).join(", ")}`
        : `: ${t.enrolled} kanalen gevolgd${t.unclear ? `, ${t.unclear} twijfelgevallen` : ""}`)))]);
}

export async function renderOutliers(force = false) {
  if (!$("videos-outliers")) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const [v, odds] = await Promise.all([api("/api/youtube/outliers"), api("/api/youtube/odds").catch(() => null)]);
    const body = v.study?.body;
    const scan = h("button", { class: "btn btn-sm", onclick: (e) => send(e.currentTarget, "/api/youtube/outliers/scan", {}) }, "Nu lezen");
    fill("videos-outliers", oddsPanel(odds),
      h("div", { class: "panel" },
        h("h2", { class: "flush" }, "Uitschieters bij anderen"),
        h("p", { class: "muted" }, "Per niche de video's van andere kanalen die ver boven de mediaan van hun eigen kanaal scoren (views ÷ mediaan): een bewezen onderwerp of verpakking. " +
          "Gelezen via de officiële YouTube-API (alleen lezen, enkele quota-eenheden per kanaal), elke nacht om 03:33; de bewezen (10x+) gaan als bewijs naar de YouTube-coaches. Hier wordt niets gepost."),
        h("p", { class: "muted" }, body ? `Laatst gelezen ${ago(v.study.at)} (versie ${v.study.version}). ${body.method}` : "Nog nooit gelezen."),
        v.access ? h("p", { class: "muted" }, `Toegang: ${v.access}.`) : h("p", { class: "error-text" }, "Geen YouTube-toegang: koppel een kanaal (Video's → YouTube koppelen) of zet YOUTUBE_API_KEY in Railway."),
        h("div", { class: "actions" }, scan)),
      ...v.niches.map((niche) => nichePanel(niche, v.refs?.[niche.id] ?? [], body?.niches?.[niche.id], v.hooks?.[niche.id])));
  } catch (e) {
    fill("videos-outliers", empty(`Kon de uitschieters niet laden: ${e.message}`));
  }
}
