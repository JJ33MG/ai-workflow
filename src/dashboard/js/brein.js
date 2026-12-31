// "Tweede brein" (Jarne, 29 Dec): say what you think, ask what you decided, see what belongs together. Every text goes in
// as a text node. The page keeps what he types: the 30-second refresh does not touch it.
import { $, api, empty, fill, h, state, toast } from "./core.js";
import { dayNl, fromNl, targetFromHash, tidy, todosOf } from "./breinModel.js";
import { attachDictation } from "./dictate.js";
import { openDoc } from "./docs.js";

const local = { data: null, built: false, open: null, seq: 0, asked: "", research: "", researchTimer: 0, openResearch: new Set() };

const failed = (err) => { if (err.message !== "unauthorized") toast(`Mislukt: ${err.message}`); };
const btn = (label, onclick, cls = "") => h("button", { type: "button", class: `btn ${cls}`, onclick }, label);

/** A text box with a microphone. */
function box({ id, label, hint, rows, button, send }) {
  const text = h("textarea", { id, rows, placeholder: hint });
  const mic = btn("🎙️ Inspreken", undefined, "brein-mic");
  const status = h("p", { class: "muted flush brein-listening", "aria-live": "polite" });
  attachDictation(text, mic, { lang: "nl-BE", onState: (s) => { status.textContent = s === "listening" ? "Ik luister…" : s.startsWith("error:") ? "Inspreken lukte niet. Typ het gerust." : ""; } });
  const go = btn(button, async () => {
    const value = text.value.trim();
    if (!value) { toast("Schrijf of spreek eerst iets in"); text.focus(); return; }
    go.disabled = true;
    try { await send(value, text); } catch (err) { failed(err); } finally { go.disabled = false; }
  }, "btn-primary");
  if (rows === "1" || rows === "2") text.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go.click(); } });
  return [h("h2", {}, h("label", { for: id }, label)), text, h("div", { class: "actions brein-actions" }, go, mic), status];
}

// ---------- a. a thought ----------

const where = (l) => (l.note ? h("button", { type: "button", class: "link-btn", onclick: () => show(`n:${l.note}`) }, l.title) : h("a", { href: l.link }, l.title));

function thought(t, fresh = false) {
  const card = h("article", { class: `brein-thought${fresh ? " is-new" : ""}`, "data-id": t.id });
  const redraw = (n) => card.replaceWith(thought(n, fresh));
  const post = (path, message, body) => async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try { const n = await api(`/api/brein/thoughts/${t.id}/${path}`, { method: "POST", body: JSON.stringify(body ?? {}) }); redraw(n); toast(n.note ?? message); refresh(); } catch (err) { b.disabled = false; failed(err); }
  };
  const pick = h("select", { id: `brein-b-${t.id}`, onchange: async (e) => {
    try { redraw(await api(`/api/brein/thoughts/${t.id}/business`, { method: "POST", body: JSON.stringify({ businessId: e.target.value }) })); refresh(); } catch (err) { failed(err); }
  } }, h("option", { value: "", selected: !t.businessId }, "Alles samen"), (local.data?.choices ?? []).map((b) => h("option", { value: b.id, selected: b.id === t.businessId }, b.name)));
  card.append(
    h("p", { class: "flush brein-words" }, t.text),
    h("p", { class: "flush muted" }, dayNl(t.at), t.statusText ? ` · ${t.statusText}` : ""),
    h("div", { class: "brein-file" }, h("label", { for: `brein-b-${t.id}` }, "Hoort bij"), pick),
    ...(t.links?.length ? [h("details", { open: fresh }, h("summary", {}, `Past bij ${t.links.length === 1 ? "1 ding" : `${t.links.length} dingen`} van vroeger`),
      h("ul", { class: "brein-links" }, t.links.map((l) => h("li", {}, where(l), h("span", { class: "muted" }, ` · ${dayNl(l.date)}`), h("br"), tidy(l.quote)))))] : fresh ? [h("p", { class: "flush muted" }, "Hier zei je nog niets over.")] : []),
    h("div", { class: "actions brein-actions" },
      ...(t.status === "open" ? [btn("Maak er een regel van", post("rule", "Claude zet het bij je vaste regels"), "btn-sm"), btn("Taak voor Claude", post("task", "Staat op Claudes lijst"), "btn-sm")] : []),
      btn("Wis", async (e) => { const b = e.currentTarget; b.disabled = true; try { await api(`/api/brein/thoughts/${t.id}`, { method: "DELETE" }); card.remove(); refresh(); } catch (err) { b.disabled = false; failed(err); } }, "btn-sm btn-ghost")),
  );
  return card;
}

const older = (list) => (list.length ? list.map((t) => thought(t)) : [empty("Nog geen gedachten. Zeg hierboven je eerste.")]);

// ---------- b. a question ----------

/** The whole rule, fetched when he opens it. */
function whole(note, name) {
  const body = h("p", { class: "flush brein-full" }, "Laden…");
  let done = false;
  return h("details", { ontoggle: async (e) => {
    if (!e.currentTarget.open || done) return;
    done = true;
    try { body.textContent = (await api(`/api/brein/rule?note=${encodeURIComponent(note)}&name=${encodeURIComponent(name)}`)).text; } catch (err) { done = false; body.textContent = `Laden mislukt: ${err.message}`; }
  } }, h("summary", {}, "Lees de hele regel"), body);
}

function answer(a) {
  return h("article", { class: `brein-answer${a.said ? "" : " by-agent"}` },
    h("p", { class: "flush brein-from" }, h("strong", {}, dayNl(a.date)), ` · ${fromNl(a)}${a.businessNames?.length ? ` · ${a.businessNames.join(", ")}` : ""}${a.replaced ? " · vervangen door een nieuwere" : ""}`),
    h("h3", {}, a.title),
    a.quotes.map((x) => h("p", { class: "flush" }, tidy(x))),
    a.note ? whole(a.note, a.title) : h("p", { class: "flush" }, h("a", { href: a.link }, "Openen")));
}

async function askNow(q) {
  local.asked = q;
  fill("brein-answers", h("p", { class: "muted flush" }, "Zoeken…"));
  let answers;
  try { ({ answers } = await api(`/api/brein/ask?q=${encodeURIComponent(q)}`)); } catch (err) { fill("brein-answers"); throw err; }
  if (local.asked !== q) return;
  if (!answers.length) return fill("brein-answers", empty("Daar vond ik niets over. Probeer het met andere woorden."));
  const out = h("div", { "aria-live": "polite" });
  const sum = btn("Vat samen", async () => {
    sum.disabled = true;
    out.replaceChildren(h("p", { class: "muted flush" }, "Lezen…"));
    try { const r = await api("/api/brein/summary", { method: "POST", body: JSON.stringify({ q }) }); out.replaceChildren(h("p", { class: "brein-summary" }, r.text)); sum.hidden = true; } catch (err) { out.replaceChildren(); sum.disabled = false; failed(err); }
  }, "btn-sm");
  fill("brein-answers", h("div", { class: "actions" }, sum, h("span", { class: "muted" }, "in een paar zinnen (kost minder dan een cent)")), out, answers.map(answer));
}

// ---------- a question for the web: de Onderzoeker (31 Dec) ----------

const STATE = { bevestigd: "✓ Bevestigd", onbevestigd: "? Niet bevestigd", tegengesproken: "✕ Klopt niet" };
const source = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, x.hostname.replace(/^www\./, "")) : null; } catch { return null; } };

function research(r) {
  const card = h("details", { class: "brein-thought brein-research", "data-id": r.id, open: local.openResearch.has(r.id), ontoggle: (e) => local.openResearch[e.currentTarget.open ? "add" : "delete"](r.id) },
    h("summary", {}, h("strong", {}, r.q), h("span", { class: "muted" }, ` · ${r.auto ? `${local.data?.choices?.find((b) => b.id === r.businessId)?.name ?? "het Brain"} · ` : "jouw vraag · "}${dayNl(r.at)} · ${r.status === "bezig" ? "bezig met zoeken…" : r.status}`)));
  if (r.status === "bezig") card.append(h("p", { class: "muted flush" }, "Dit duurt een paar minuten. Je mag deze pagina sluiten."));
  if (r.error) card.append(h("p", { class: "flush" }, r.error));
  if (r.why) card.append(h("p", { class: "muted flush" }, `Waarom: ${r.why}`));
  if (r.answer) card.append(h("p", { class: "brein-summary" }, r.answer));
  if (r.options?.length) card.append(h("ul", { class: "brein-list" }, r.options.map((o) => h("li", {}, h("strong", {}, o.name, o.price ? ` · ${o.price}` : ""), h("p", { class: "flush" }, `Goed: ${o.good}`), h("p", { class: "flush" }, `Minder: ${o.bad}`)))));
  if (r.points?.length) card.append(h("h3", {}, "Feiten en bronnen"), h("ul", { class: "brein-list" }, r.points.map((p) => {
    const links = [p.url, p.url2].filter(Boolean).map(source).filter(Boolean);
    return h("li", { class: `is-${p.state}` }, h("p", { class: "flush brein-from" }, h("strong", {}, STATE[p.state])), h("p", { class: "flush" }, p.claim), p.note && p.state !== "bevestigd" ? h("p", { class: "flush muted" }, p.note) : null,
      links.length ? h("p", { class: "flush muted" }, ...links.flatMap((a, i) => (i ? [" · ", a] : [a]))) : null);
  })));
  if (r.missing?.length) card.append(h("h3", {}, "Nog niet zeker"), h("ul", {}, r.missing.map((m) => h("li", {}, m))));
  if (r.improvement) card.append(h("h3", {}, "Wat we ermee doen"), h("p", { class: "flush" }, h("strong", {}, r.improvement.title), `: ${r.improvement.how}`),
    h("p", { class: "flush muted" }, r.outcome ? `${r.outcome.status === "done" ? "Uitgevoerd" : "Niet gedaan"}: ${r.outcome.note}` : `Staat op de Verbeterlijst. We meten: ${r.improvement.metric}.`));
  if (r.next) card.append(h("p", { class: "flush" }, h("strong", {}, "Mijn advies: "), r.next));
  if (r.status !== "bezig") card.append(h("div", { class: "actions brein-actions" }, r.costCents ? h("span", { class: "muted" }, `kostte ${Math.max(1, Math.round(r.costCents))} cent`) : null, btn("Wis", async () => { try { await api(`/api/brein/research/${r.id}`, { method: "DELETE" }); card.remove(); } catch (err) { failed(err); } }, "btn-sm")));
  return card;
}

const eur = (c) => `€${(c / 100).toFixed(2).replace(".", ",")}`;
const clock = (s) => new Date(s).toLocaleString("nl-BE", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
/** Are the Onderzoeker and the Drempelzoeker at work, and what stops a payment now (31 Dec). */
async function refreshSteady() {
  try {
    const { agents, barriers: b, gaps } = await api("/api/brein/steady");
    fill("brein-steady", h("ul", { class: "brein-list" }, agents.map((a) => h("li", {}, h("strong", {}, a.name),
      h("p", { class: "flush" }, a.quiet ? `✕ Viel stil: ${a.quiet}. De bewaker start hem opnieuw.` : a.busy ? "Nu bezig met een ronde." : !a.started ? "Start binnen 20 minuten." : `${a.okAt ? `Laatste ronde klaar: ${clock(a.okAt)}. ` : ""}${a.nextAt ? `Volgende ronde vanaf ${clock(a.nextAt)} (${a.reason}).` : "Volgende ronde binnen 20 minuten."}`),
      h("p", { class: "flush muted" }, `Vandaag ${eur(a.spentCents)} gebruikt; eigen rondes tot ${eur(a.capCents)} per dag.`)))),
      h("h3", {}, "Wat een betaling nu tegenhoudt (vermoeden)"),
      b.open.length ? h("ul", { class: "brein-list" }, b.open.map((x) => h("li", {}, h("strong", {}, `${x.name}: ${x.title}`), h("p", { class: "flush" }, x.why), h("p", { class: "flush" }, `Aanpak: ${x.how}`), h("p", { class: "flush muted" }, `Op de pagina staat: "${x.quote}".${x.seen > 1 ? ` ${x.seen} keer gezien.` : ""}`)))) : h("p", { class: "muted flush" }, "Nog geen ronde klaar."),
      h("p", { class: "flush muted" }, `${b.looks} keer gekeken als koper, ${b.solved} drempels weggenomen.${b.pages.some((p) => p.fails > 1) ? ` Let op: ${b.pages.filter((p) => p.fails > 1).map((p) => p.url).join(", ")} laadt niet.` : ""}`),
      h("h3", {}, "Gaten in de Brain zelf"),
      gaps.length ? h("ul", { class: "brein-list" }, gaps.map((g) => h("li", {}, h("strong", {}, g.title), h("p", { class: "flush" }, g.problem)))) : h("p", { class: "flush" }, "✓ Geen gaten gevonden."));
  } catch (err) { if (err.message !== "unauthorized") fill("brein-steady", empty(`Laden mislukt: ${err.message}`)); }
}

async function refreshResearch() {
  clearTimeout(local.researchTimer);
  try {
    const d = await api("/api/brein/research");
    const same = JSON.stringify(d.items);
    // Redrawn only when something changed: a link he is about to tap stays where it is.
    if (same !== local.research) { local.research = same; fill("brein-research", ...(d.items.length ? d.items.map(research) : [empty("Nog niets uitgezocht.")])); }
    if (d.items.some((i) => i.status === "bezig")) local.researchTimer = setTimeout(() => { if (document.visibilityState === "visible" && !$("section-brein").hidden) refreshResearch(); }, 10_000);
    $("brein-research-sum").textContent = d.items.length ? `${d.items.filter((i) => i.status === "klaar").length} onderzoeken klaar, ${d.items.filter((i) => i.outcome?.status === "done").length} verbeteringen uitgevoerd, ${d.items.filter((i) => i.improvement && !i.outcome).length} op de lijst.` : "";
  } catch (err) { if (err.message !== "unauthorized") fill("brein-research", empty(`Laden mislukt: ${err.message}`)); }
}

// ---------- c. what belongs together ----------

function tiles() {
  const d = local.data;
  const tile = (x, n) => h("button", { type: "button", class: "brein-tile", "aria-pressed": String(local.open === x.id), onclick: () => show(x.id) }, h("span", {}, x.name), h("span", { class: "muted" }, n));
  const count = (b) => [b.rules ? `${b.rules} ${b.rules === 1 ? "regel" : "regels"}` : "", b.other ? `${b.other} andere` : ""].filter(Boolean).join(" · ");
  const active = d.businesses.filter((b) => b.active), rest = d.businesses.filter((b) => !b.active);
  return [
    h("div", { class: "brein-tiles" }, active.map((b) => tile(b, count(b)))),
    h("h3", {}, "Onderwerpen"), h("div", { class: "brein-tiles" }, d.themes.map((t) => tile(t, `${t.rules} ${t.rules === 1 ? "regel" : "regels"}`))),
    rest.length ? h("details", {}, h("summary", {}, "Gestopte bedrijven"), h("div", { class: "brein-tiles" }, rest.map((b) => tile(b, count(b))))) : null,
  ];
}

function rule(r) {
  const [first, ...more] = r.parts;
  const part = (p) => [p.quote ? h("p", { class: "flush brein-words" }, `“${p.quote}”`) : null, h("p", { class: `flush${p.quote ? " muted" : ""}` }, p.text)];
  return h("li", { class: r.replaced ? "is-old" : "" }, h("p", { class: "flush brein-from" }, h("strong", {}, dayNl(first.date)), ` · ${r.name}${r.replaced ? " (vervangen)" : ""}`), ...part(first),
    more.length ? h("details", {}, h("summary", {}, `Nog ${more.length} ${more.length === 1 ? "beslissing" : "beslissingen"} hierover`), more.map((p) => h("div", { class: "brein-part" }, h("p", { class: "flush muted" }, dayNl(p.date)), ...part(p)))) : null,
    whole(r.note, r.name));
}

function group(title, list, draw, first = 5) {
  if (!list.length) return null;
  return h("section", { class: "brein-group" }, h("h3", {}, `${title} (${list.length})`), h("ul", { class: "brein-list" }, list.slice(0, first).map(draw)),
    list.length > first ? h("details", {}, h("summary", {}, `Toon er nog ${list.length - first}`), h("ul", { class: "brein-list" }, list.slice(first).map(draw))) : null);
}
const line = (x) => h("li", {}, h("p", { class: "flush brein-from" }, h("strong", {}, dayNl(x.date)), x.status ? ` · ${x.status}` : "", x.by ? ` · ${x.by}` : ""), h("p", { class: "flush" }, x.text), h("a", { href: x.link }, "Openen"));

async function show(id, scroll = true) {
  const seq = ++local.seq;
  local.open = id;
  if (local.data) fill("brein-places", ...tiles());
  fill("brein-about", h("p", { class: "muted flush" }, "Laden…"));
  try {
    const a = await api(`/api/brein/about?id=${encodeURIComponent(id)}`);
    if (seq !== local.seq) return;
    const todos = todosOf(state.data, a.business);
    if (a.id !== local.open) { local.open = a.id; fill("brein-places", ...tiles()); }
    fill("brein-about", h("h2", { id: "brein-about-title", tabindex: "-1" }, a.name),
      ...[
        group("Jouw gedachten", a.thoughts, (t) => h("li", {}, h("p", { class: "flush brein-from" }, h("strong", {}, dayNl(t.at)), t.statusText ? ` · ${t.statusText}` : ""), h("p", { class: "flush brein-words" }, t.text)), 3),
        group("Jouw regels, nieuwste eerst", a.rules, rule),
        group("Wat jij nog moet doen", todos, (t) => h("li", {}, h("a", { href: "#todo" }, t))),
        group("Tests die nu lopen", a.running, line),
        group("Beslissingen", a.decisions, line, 4),
        group("Wat de agents leerden", a.lessons, line, 4),
        group("Documenten", a.docs, (d) => h("li", {}, h("button", { type: "button", class: "link-btn", onclick: () => openDoc(d.id) }, d.title))),
      ].filter(Boolean));
    // Only now: before the text is there the page is too short to scroll to it.
    if (scroll) { $("brein-about").scrollIntoView({ block: "start" }); $("brein-about-title").focus({ preventScroll: true }); }
  } catch (err) {
    if (seq === local.seq) fill("brein-about", empty(`Laden mislukt: ${err.message}`));
  }
}

// ---------- the page ----------

async function refresh() {
  try {
    const d = await api("/api/brein");
    local.data = { ...d, choices: d.businesses };
    fill("brein-places", ...tiles());
    $("brein-count").textContent = d.thoughts.length ? `Je laatste gedachten (${d.thoughts.length})` : "Je laatste gedachten";
    const shown = new Set([...$("brein-new").querySelectorAll("[data-id]")].map((x) => x.dataset.id));
    fill("brein-old", ...older(d.thoughts.filter((t) => !shown.has(t.id)).slice(0, 20)));
  } catch (err) {
    if (err.message !== "unauthorized") fill("brein-places", empty(`Laden mislukt: ${err.message}`));
  }
}

function build() {
  fill("brein-body",
    h("div", { class: "brein-top" },
      h("section", { class: "panel" }, ...box({ id: "brein-say", label: "Zeg wat je denkt", hint: "Bijvoorbeeld: de RoamGem-video's mogen korter", rows: "3", button: "Bewaar",
        send: async (value, text) => { const t = await api("/api/brein/thoughts", { method: "POST", body: JSON.stringify({ text: value }) }); text.value = ""; $("brein-new").prepend(thought(t, true)); await refresh(); } }),
      h("p", { class: "muted flush" }, "Dit is nog geen opdracht. De agents van dat bedrijf lezen het wel mee."),
      h("div", { id: "brein-new", "aria-live": "polite" }),
      h("details", {}, h("summary", { id: "brein-count" }, "Je laatste gedachten"), h("div", { id: "brein-old" }))),
      h("section", { class: "panel" }, ...box({ id: "brein-ask", label: "Vraag het", hint: "Bijvoorbeeld: hoeveel mails per dag?", rows: "2", button: "Zoek", send: askNow }),
        h("p", { class: "muted flush" }, "Zoekt in je eigen regels, beslissingen en wat de agents leerden. Gratis."),
        h("div", { id: "brein-answers", "aria-live": "polite" }))),
    h("section", { class: "panel" }, h("h2", {}, "Altijd aan het werk"), h("div", { id: "brein-steady", "aria-live": "polite" }, h("p", { class: "muted flush" }, "Laden…"))),
    h("section", { class: "panel" }, ...box({ id: "brein-web", label: "Onderzoeker: stel zelf een vraag", hint: "Bijvoorbeeld: hoe krijgen kleine reis-apps hun eerste betalende klanten?", rows: "2", button: "Zoek het uit",
      send: async (value, text) => { const r = await api("/api/brein/research", { method: "POST", body: JSON.stringify({ q: value }) }); text.value = ""; local.openResearch.add(r.id); await refreshResearch(); } }),
      h("p", { class: "muted flush" }, "Zijn enige doel: onze bedrijven en het Brain beter maken. Hij kiest dag en nacht zelf waar het vastloopt, zoekt uit wat elders werkt, kijkt elk feit na op een tweede site en zet de verbetering op de Verbeterlijst. Hoogstens €2 per dag, jouw vragen inbegrepen."),
      h("p", { class: "flush", id: "brein-research-sum" }),
      h("div", { id: "brein-research", "aria-live": "polite" })),
    h("section", { class: "panel" }, h("h2", {}, "Wat hoort hierbij"), h("p", { class: "muted flush" }, "Tik op een bedrijf of onderwerp en zie alles samen."), h("div", { id: "brein-places" }, h("p", { class: "muted flush" }, "Laden…")), h("div", { id: "brein-about" })));
  local.built = true;
}

export async function renderBrein() {
  if (!$("brein-body")) return;
  if (!local.built) build();
  const target = targetFromHash(globalThis.location?.hash);
  refreshResearch();
  refreshSteady();
  await refresh();
  if (target && target !== local.open) show(target);
}
