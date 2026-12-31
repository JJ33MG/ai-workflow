// The Crash Explainer page (Jarne, 15 Dec): demos, the offer page, leads, the e-mails to review, orders and Jarne's to-do.
// Phase 1 sends nothing; the page says why sending is off.
import { act, api, empty, fill, h, kpi, stamp, state, toast } from "./core.js";
import { updatedAt } from "./freshness.js";
import { PRIORITY_LABEL, countsLine, priorityOf, rankTodos } from "./todoPriority.js";

const ORDER = { new: "🆕 Nieuw", accepted: "✅ Aanvaard", delivered: "📦 Geleverd", cancelled: "✖ Geannuleerd" };
const DRAFT = { draft: "Concept", pf_draft: "Concept (wacht op de product failure-controle)", in_review: "⏳ Wacht op jou", approved: "✅ Goedgekeurd (in de wachtrij)", rejected: "❌ Afgewezen" };
const ALLOWED = { yes: "✅ ja", "with-conditions": "🟡 onder voorwaarden", no: "⛔ nee", unchecked: "❔ niet nagekeken" };

// ------------------------------------------------------------------ countries (from lib/crashCountries.ts)
function countriesPanel(list) {
  const order = { yes: 0, "with-conditions": 1, unchecked: 2, no: 3 };
  const rows = [...list].sort((a, b) => order[a.allowed] - order[b.allowed] || a.name.localeCompare(b.name));
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Landen"),
    h("p", { class: "muted" }, "Uit de landentabel in de code: alleen ✅ en 🟡 krijgen mails, en alleen die landen kunnen bestellen op de aanbodpagina. Een lead uit een ⛔- of ❔-land wordt nooit geschreven of verstuurd."),
    h("div", { class: "table-wrap" }, h("table", { class: "table" },
      h("thead", {}, h("tr", {}, ...["Land", "Status", "Regel", "Wet", "Voorwaarden", "Onzeker"].map((x) => h("th", {}, x)))),
      h("tbody", {}, ...rows.map((c) => h("tr", {},
        h("td", {}, `${c.name} (${c.code})`),
        h("td", {}, ALLOWED[c.allowed] ?? c.allowed),
        h("td", {}, c.rule),
        h("td", {}, c.law),
        h("td", {}, c.conditions.join(" ")),
        h("td", { class: "muted" }, c.uncertain ?? "")))))));
}

// ------------------------------------------------------------------ sending
function chart(days) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.planned, d.sent)));
  const bar = (n, color) => h("div", { style: `height:${Math.round((n / max) * 120)}px;width:45%;background:${color};border-radius:3px 3px 0 0`, title: String(n) });
  return h("div", {},
    h("div", { style: "display:flex;align-items:flex-end;gap:4px;height:130px;overflow-x:auto;padding-bottom:4px" },
      ...days.map((d) => h("div", { style: `flex:1 0 18px;display:flex;align-items:flex-end;gap:1px;justify-content:center;${d.today ? "outline:1px dashed currentColor;outline-offset:2px" : ""}`, title: `${d.day}: gepland ${d.planned}, verstuurd ${d.sent}` },
        bar(d.planned, "var(--muted, #888)"), bar(d.sent, "var(--accent, #af50ff)")))),
    h("p", { class: "muted flush" }, `Grijs = gepland volgens de opwarmcurve, paars = verstuurd. ${days[0]?.day ?? ""} tot ${days[days.length - 1]?.day ?? ""} (alleen werkdagen; vandaag gestippeld).`));
}

const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : "-");

function mailboxRow(m) {
  const s = m.stats;
  return h("tr", {},
    h("td", {}, h("strong", {}, m.address), h("br"), h("small", { class: "muted" }, m.displayName)),
    h("td", {}, m.warmupStart ? `dag ${m.warmupDay} · ${m.capToday}/dag` : "niet gestart"),
    h("td", {}, String(s.sent7d)),
    h("td", {}, `${s.hard7d} (${pct(s.hard7d, s.sent7d)})`),
    h("td", {}, String(s.soft7d)),
    h("td", {}, String(s.complaints24h)),
    h("td", {}, String(s.errors24h)),
    h("td", {}, m.smtpReady ? "✅" : h("span", { title: m.missingEnv.join(", ") }, `❌ ${m.missingEnv.join(", ")}`), " / IMAP ", m.imapReady ? "✅" : "—"),
    h("td", {}, m.paused ? `⛔ ${m.pausedReason ?? "gepauzeerd"}` : m.enabled ? "✅ actief" : "uit"),
    h("td", {}, m.paused ? resumeButton(m, "btn btn-sm")
      : h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/mailboxes/${encodeURIComponent(m.address)}/pause`, { paused: true }) }, "⏸ Pauzeren")));
}

// 17 Dec: resuming checks every queued address first (free check: syntax, own site, DNS MX, earlier bounces), is logged
// with what was fixed, and restarts the numbers from that moment; the pause thresholds stay the same.
function resumeButton(m, cls = "btn btn-primary") {
  // No prompt(): browser dialogs are blocked in some viewers (core.js confirmInline); the note is a field next to it.
  const note = h("input", { type: "text", value: "adrescontrole voor verzenden staat aan", "aria-label": "Wat is er opgelost (logboek)", style: "min-width:14em" });
  return h("span", { class: "actions" }, note,
    h("button", { class: cls, onclick: (e) => act(e.currentTarget, `/api/crash-explainer/mailboxes/${encodeURIComponent(m.address)}/resume`, { note: note.value },
      `${m.address} hervatten? Eerst worden alle goedgekeurde adressen opnieuw nagekeken (wie faalt gaat uit de wachtrij); daarna telt de veiligheidsrem opnieuw vanaf nu, met dezelfde grenzen.`) }, "▶ Nakijken en hervatten"));
}

const EVENT = { hard_bounce: "⛔ harde bounce", soft_bounce: "🟡 zachte bounce", complaint: "🚩 spamklacht", resume: "▶ hervat", pause: "⏸ gepauzeerd" };
// 22 Dec: a hard bounce shows its class (address does not exist / refused by policy), a resume whether it was automatic.
const eventLabel = (ev) => ev.kind === "hard_bounce" && ev.classNl ? `${EVENT.hard_bounce} (${ev.classNl})`
  : ev.kind === "resume" && ev.auto ? "▶ vanzelf hervat" : EVENT[ev.kind] ?? ev.kind;
const selfResumes = (reason) => /harde bounces/.test(reason ?? "") && !/spamklacht|reputatie|fouten|door Jarne/i.test(reason ?? "");

/** Why sending stopped, in plain sight (17 Dec: until now only in the API). */
function stoppedBlock(sd) {
  const paused = sd.mailboxes.filter((m) => m.paused);
  const events = sd.events ?? [];
  if (!paused.length && !sd.config.globalPause && !events.length) return null;
  return h("div", { class: "stack" },
    ...paused.map((m) => h("div", { class: "banner s-error", style: "display:block" },
      h("p", { class: "flush" }, h("strong", {}, `⛔ ${m.address} verstuurt niet`), m.pausedAt ? ` sinds ${stamp(m.pausedAt)}` : "", `: ${m.pausedReason ?? "gepauzeerd"}.`),
      h("p", { class: "muted flush" }, "De veiligheidsrem (sinds 22 dec) pauzeert bij een spamklacht, 3 fouten van de provider, 3 weigeringen om beleid/reputatie in 48 uur, of adressen die niet bestaan: minstens 4 én meer dan 3% in 7 dagen, meer dan 10% na 20 mails, of 3 in 24 uur."),
      selfResumes(m.pausedReason) ? h("p", { class: "flush" }, "▶ Deze pauze heft zichzelf op zodra de inbox gelezen is, de gebouncete adressen geblokkeerd zijn en de regel niet meer aanslaat (wachtrij wordt eerst nagekeken).") : null,
      h("div", { class: "actions" }, resumeButton(m)))),
    events.length ? h("div", {},
      h("h3", {}, "Laatste bounces, klachten en hervattingen"),
      h("div", { class: "table-wrap" }, h("table", { class: "table" },
        h("thead", {}, h("tr", {}, ...["Wanneer", "Wat", "Domein", "Reden van de provider / notitie"].map((x) => h("th", {}, x)))),
        h("tbody", {}, ...events.map((ev) => h("tr", {},
          h("td", {}, stamp(ev.at)), h("td", {}, eventLabel(ev)), h("td", {}, ev.domain || ev.mailbox || "alles"), h("td", { class: "muted" }, ev.detail || "—"))))))) : null,
    bounceSourcesBlock(sd.bounceSources));
}

// 22 Dec (prevention): which address sources bounce, per mail provider, from our own mails of the last 90 days.
const SOURCE_NL = { mailto: "mailto-link", "footer-mailto": "mailto in voettekst", text: "zichtbare tekst", jsonld: "JSON-LD", "footer-text": "voettekst-tekst", hidden: "verborgen", unknown: "onbekend" };
/** 29 Dec: what really came in (inbox and spam) and what the receivers say they took in. */
function postPanel(p) {
  if (!p) return null;
  const people = p.items.filter((i) => i.kind === "person"), auto = p.items.filter((i) => i.kind === "auto_reply"), out = p.items.filter((i) => i.kind === "unsubscribe"), n = p.received.reduce((a, r) => a + r.count, 0), ok = p.received.reduce((a, r) => a + r.pass, 0);
  const line = (i) => h("details", {}, h("summary", {}, `${stamp(i.at)} · ${i.from} · ${i.subject || "(geen onderwerp)"}${i.folder === "spam" ? " · in de spammap" : ""}`), h("p", { style: "white-space:pre-wrap;overflow-wrap:anywhere" }, i.text));
  return h("div", { class: "panel" }, h("h2", { class: "flush" }, "Postvak: wie schreef ons?"),
    h("p", { class: "muted" }, p.readAt ? `Alles van de laatste 30 dagen, gelezen of niet: ${p.folders.inbox ?? 0} in de inbox, ${p.folders.spam ?? 0} in de spammap. ${updatedAt(p.readAt)}` : "Nog niet gelezen met de nieuwe controle."),
    people.length ? [h("h3", {}, `Van mensen (${people.length})`), people.map(line)] : h("p", {}, "Geen enkel bericht van een mens."),
    auto.length ? h("details", {}, h("summary", {}, `Automatische antwoorden (${auto.length}): onze mail kwam daar aan`), auto.map(line)) : null,
    out.length ? h("details", {}, h("summary", {}, `Afmeldingen (${out.length})`), out.map(line)) : null,
    p.received.length ? h("p", {}, `Ontvangende mailservers melden zelf ${n} mails van ons, ${ok} daarvan bewezen echt van ons: ${p.received.map((r) => `${r.org} ${r.count}`).join(", ")}. Niet elke server stuurt zo'n verslag.`) : null);
}

function bounceSourcesBlock(rows) {
  if (!rows?.length) return null;
  return h("div", {},
    h("h3", {}, "Welke adressen bouncen (90 dagen)"),
    h("p", { class: "muted flush" }, "Adressen uit een slechte groep (5+ verstuurd, 20%+ bestond niet) gaan achteraan; een Microsoft 365-info@ die alleen in JSON-LD of tekst staat, wacht tot de mailbox opgewarmd is."),
    h("div", { class: "table-wrap" }, h("table", { class: "table" },
      h("thead", {}, h("tr", {}, ...["Mailprovider", "Waar gevonden", "Verstuurd", "Bestond niet"].map((x) => h("th", {}, x)))),
      h("tbody", {}, ...rows.map((b) => {
        const [host, kind] = b.key.split("|");
        return h("tr", {}, h("td", {}, host === "?" ? "onbekend" : host), h("td", {}, SOURCE_NL[kind] ?? kind), h("td", {}, String(b.sent)), h("td", {}, `${b.bounced} (${pct(b.bounced, b.sent)})`));
      })))));
}

function mailboxForm() {
  const input = (name, label, hint, value = "") => h("label", { class: "field" }, h("span", {}, label), h("input", { type: "text", name, value }), hint ? h("small", { class: "muted" }, hint) : null);
  const form = h("form", { class: "stack" },
    input("address", "Adres", "bv. jarne@getcrashexplainer.com"),
    input("displayName", "Afzendernaam", "bv. Jarne at Crash Explainer"),
    input("smtpHostEnv", "Naam variabele SMTP-host", "Alleen de NAAM, bv. CRASH_SMTP_HOST (waarde smtp.gmail.com op Railway)", "CRASH_SMTP_HOST"),
    input("smtpPortEnv", "Naam variabele SMTP-poort", "bv. CRASH_SMTP_PORT (waarde 465)", "CRASH_SMTP_PORT"),
    input("smtpUserEnv", "Naam variabele gebruiker", "bv. CRASH_MB1_USER"),
    input("smtpPassEnv", "Naam variabele app-wachtwoord", "bv. CRASH_MB1_PASS. Nooit het wachtwoord zelf hier!"),
    input("imapHostEnv", "Naam variabele IMAP-host (optioneel)", "bv. CRASH_IMAP_HOST (waarde imap.gmail.com)", "CRASH_IMAP_HOST"),
    input("imapUserEnv", "Naam variabele IMAP-gebruiker (optioneel)", "meestal dezelfde als de SMTP-gebruiker"),
    input("imapPassEnv", "Naam variabele IMAP-wachtwoord (optioneel)", "meestal dezelfde als het SMTP-app-wachtwoord"),
    input("warmupStart", "Eerste opwarmdag (JJJJ-MM-DD)", "Leeg = verstuurt niets. Pas invullen na SPF, DKIM en DMARC."),
    h("div", { class: "actions" }, h("button", { class: "btn btn-primary", type: "submit" }, "Mailbox bewaren")));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    act(form.querySelector("button"), "/api/crash-explainer/mailboxes", Object.fromEntries(new FormData(form).entries()));
  });
  return form;
}

function sendingConfigForm(c) {
  const num = (name, label, value) => h("label", { class: "field" }, h("span", {}, label), h("input", { type: "number", name, value: String(value) }));
  const form = h("form", { class: "stack" },
    num("dailyTarget", "Doel per dag (alle mailboxen)", c.dailyTarget),
    num("startPerMailbox", "Dag 1 per mailbox", c.startPerMailbox),
    num("capPerMailbox", "Plafond per mailbox (max 50)", c.capPerMailbox),
    num("rampDays", "Plafond bereikt op werkdag", c.rampDays),
    num("workStartHour", "Werkuren ontvanger: van (uur)", c.workStartHour),
    num("workEndHour", "tot (uur)", c.workEndHour),
    num("minGapMin", "Tussenpoos min (minuten)", c.minGapMin),
    num("maxGapMin", "Tussenpoos max (minuten)", c.maxGapMin),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, "Bewaren")));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const body = Object.fromEntries([...new FormData(form).entries()].map(([k, v]) => [k, Number(v)]));
    act(form.querySelector("button"), "/api/crash-explainer/sending", body);
  });
  return form;
}

function sendingPanel(v) {
  const sd = v.sending;
  const c = sd.config;
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Verzenden en opwarmen"),
    h("div", { class: "kpis" },
      kpi("Vandaag", `${sd.sentToday}/${sd.plannedToday}`, "verstuurd / gepland"),
      kpi("Wachtrij", String(sd.queueTotal), `goedgekeurde mails, ${sd.queueFree ?? "?"} mogen vertrekken`),
      kpi("Mailboxen", String(sd.mailboxes.length), `${sd.mailboxes.filter((m) => m.paused).length} gepauzeerd`),
      kpi("Poort", sd.gate.ok ? "open" : "dicht", sd.gate.ok ? "" : `${sd.gate.reasons.length} reden(en)`)),
    sd.gate.ok ? h("p", {}, "✅ De poort is open: de planner verstuurt elke 5 minuten volgens de curve.")
      : h("div", {}, h("p", { class: "flush" }, h("strong", {}, "Waarom er niets vertrekt:")), h("ul", {}, ...sd.gate.reasons.map((r) => h("li", {}, r)))),
    stoppedBlock(sd),
    c.globalPause ? h("div", { class: "actions" },
      h("button", { class: "btn btn-primary", onclick: (e) => act(e.currentTarget, "/api/crash-explainer/sending", { globalPause: false }, "Alles hervatten? Kijk eerst naar de bounces per mailbox.") }, "▶ Alles hervatten")) : null,
    h("h3", {}, "Opwarmcurve: gepland tegen verstuurd"),
    chart(sd.chart),
    h("h3", {}, "Gezondheid per mailbox (7 dagen; klachten en fouten 24 uur)"),
    sd.mailboxes.length ? h("div", { class: "table-wrap" }, h("table", { class: "table" },
      h("thead", {}, h("tr", {}, ...["Mailbox", "Opwarmen", "Verstuurd", "Hard", "Zacht", "Klachten", "Fouten", "Variabelen", "Status", ""].map((x) => h("th", {}, x)))),
      h("tbody", {}, ...sd.mailboxes.map(mailboxRow)))) : empty("Nog geen mailbox. Volg STEPS-JARNE.md (2 domeinen, 3 mailboxen) en voeg ze hieronder toe.", true),
    sd.domains.length ? h("p", { class: "muted" }, "Per domein: ", ...sd.domains.map((d) => `${d.domain}: ${d.stats.sent7d} verstuurd, ${d.stats.hard7d} hard, ${d.stats.complaints24h} klachten · `)) : null,
    h("p", { class: "muted" }, "Automatische pauze: harde bounces boven 3%, een spamklacht in 24 uur of 3 fouten van de provider pauzeren die mailbox (en het hele domein bij dezelfde cijfers); alle bounces samen boven 5% pauzeren alles. Alleen een pauze komt meteen op Telegram."),
    h("div", { class: "actions" },
      h("button", { class: "btn", onclick: (e) => act(e.currentTarget, "/api/crash-explainer/inbox", null) }, "📥 Bounces/antwoorden verwerken")),
    h("p", { class: "muted flush" }, "Leest de inbox van elke mailbox met IMAP-variabelen; zonder variabelen gebeurt er niets. Antwoorden lees je zelf; de AI-antwoordstap staat uit."),
    h("div", { class: "actions" },
      h("button", { class: "btn", onclick: (e) => act(e.currentTarget, "/api/crash-explainer/verify", null) }, "🔎 Adressen in de wachtrij nakijken")),
    h("p", { class: "muted flush" }, `Elk adres wordt vóór het concept en vlak vóór verzenden gratis nagekeken: geldig, op de eigen site van het kantoor gezien, het domein heeft een mailserver (MX), geen eerdere bounce op dat domein. Nooit een SMTP-test of betaalde dienst. Afgekeurd tot nu: ${sd.invalidAddresses ?? 0}.`),
    sd.targets ? h("p", { class: "muted flush" }, `Vannacht: ${sd.targets.need} mails gepland voor de volgende werkdag, dus tot ${sd.targets.gather} nieuwe kantoren zoeken en ${sd.targets.draft} concepten schrijven.`) : null,
    h("h3", {}, "Wachtrij vandaag"),
    sd.queue.length ? h("div", { class: "table-wrap" }, h("table", { class: "table" },
      h("thead", {}, h("tr", {}, ...["Kantoor", "Adres", "Land", "Lokale tijd", "Nu in werkuren", "Adrescontrole", "Geblokkeerd"].map((x) => h("th", {}, x)))),
      h("tbody", {}, ...sd.queue.map((q) => h("tr", {},
        h("td", {}, q.kind === "followup" ? `${q.firm} (opvolgmail)` : q.firm), h("td", {}, q.to), h("td", {}, q.country), h("td", {}, `${q.local} (${q.timeZone})`),
        h("td", {}, q.workingNow ? "✅" : "—"), h("td", {}, q.check === "ok" ? (q.address ? `✅ ${q.address}` : "✅ (plek op site nog na te kijken)") : q.check ?? "nog niet"), h("td", {}, q.blocked ?? "")))))) : empty("Geen goedgekeurde mails in de wachtrij.", true),
    h("details", {}, h("summary", {}, "Mailbox toevoegen of wijzigen"), mailboxForm()),
    h("details", {}, h("summary", {}, "Opwarm- en tempo-instellingen"), sendingConfigForm(c)));
}

function sitesForm(countries) {
  const served = countries.filter((c) => c.served);
  const form = h("form", { class: "stack" },
    h("label", { class: "field" }, h("span", {}, "Websites van kantoren (één per regel)"), h("textarea", { name: "sites", rows: "4", placeholder: "smithinjurylaw.com\nhttps://www.example-llp.co.uk" })),
    h("label", { class: "field" }, h("span", {}, "Land"), h("select", { name: "country" }, ...served.map((c) => h("option", { value: c.code }, c.name)))),
    h("label", { class: "field" }, h("span", {}, "Staat/provincie (optioneel, voor de tijdzone)"), h("input", { type: "text", name: "region", placeholder: "TX, ON ..." })),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, "🔎 Sites nakijken")));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    act(form.querySelector("button"), "/api/crash-explainer/sites", Object.fromEntries(new FormData(form).entries()));
  });
  return form;
}

function waitlistPanel(list) {
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Wachtlijst andere landen"),
    h("p", { class: "muted" }, "Alleen met aangevinkte toestemming op de aanbodpagina. Eén mail wanneer we in dat land openen, daarna wissen."),
    list.length ? h("ul", {}, ...list.map((w) => h("li", {}, `${w.email} · ${w.country} · ${stamp(w.createdAt)} `,
      h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/waitlist/${encodeURIComponent(w.id)}/delete`, null, "Dit adres wissen?") }, "🗑 Wissen")))) : empty("Niemand op de wachtlijst.", true));
}

function settingsForm(s) {
  const input = (name, label, value, hint) =>
    h("label", { class: "field" }, h("span", {}, label), h("input", { type: "text", name, value: value ?? "" }), hint ? h("small", { class: "muted" }, hint) : null);
  const form = h("form", { class: "stack" },
    input("postalAddress", "Postadres in elke mail (CAN-SPAM)", (s.postalAddress), "Straat, postbus of een geregistreerde private mailbox (bv. iPostal1 / Anytime Mailbox)."),
    input("fromEmail", "Verzendadres (apart domein)", s.fromEmail, "Pas invullen als het domein klaar en opgewarmd is."),
    ...(s.packages ?? []).map((p) => h("fieldset", { class: "stack" },
      h("legend", {}, `Pakket: ${p.name}`),
      input(`pkg_${p.id}_name`, "Naam op de pagina", p.name),
      p.id === "single" ? null : input(`pkg_${p.id}_cases`, "Aantal zaken", String(p.cases)),
      input(`pkg_${p.id}_price`, "Prijs in dollar", String(p.priceUsdCents / 100), p.cases > 1 ? `= $${Math.round(p.priceUsdCents / p.cases) / 100} per zaak` : ""),
      input(`paymentLink${p.id === "single" ? "Single" : p.id === "pack3" ? "Pack3" : "Pack5"}`, "Stripe-betaallink", p.id === "single" ? s.paymentLinkSingle : p.id === "pack3" ? s.paymentLinkPack3 : s.paymentLinkPack5,
        "https://buy.stripe.com/... (leeg = de knop gaat naar het bestelformulier met dit pakket gekozen)"))),
    input("areas", "OpenStreetMap-gebieden buiten de VS", (s.areas ?? []).join(", "), "bv. GB, IE, CA-ON (alleen landen die de landentabel toelaat; IE en GB alleen LLP/Ltd-kantoren)"),
    h("label", { class: "check" }, h("input", { type: "checkbox", name: "sending", checked: s.sending }), " Verzenden aan (de poort hieronder beslist nog altijd)"),
    h("div", { class: "actions" }, h("button", { class: "btn btn-primary", type: "submit" }, "Bewaren")));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(form).entries());
    body.sending = form.querySelector('input[name="sending"]').checked;
    body.areas = String(body.areas ?? "").split(/[\s,]+/).filter(Boolean);
    body.packages = (s.packages ?? []).map((p) => ({ id: p.id, name: body[`pkg_${p.id}_name`], cases: body[`pkg_${p.id}_cases`] ?? p.cases, priceUsd: body[`pkg_${p.id}_price`] }));
    for (const k of Object.keys(body)) if (k.startsWith("pkg_")) delete body[k];
    act(form.querySelector('button[type="submit"]'), "/api/crash-explainer/settings", body,
      body.sending && !s.sending ? "Verzenden aanzetten? Er vertrekken pas mails als ook de rest van de poort open is." : undefined);
  });
  return form;
}

function draftCard(d) {
  return h("div", { class: "panel" },
    h("p", { class: "flush" }, d.productFailure ? h("strong", {}, "🛠 Product failure · ") : null, h("strong", {}, d.firm), ` · ${d.to} · ${d.country ?? "US"} · ${DRAFT[d.status] ?? d.status}${d.kind === "followup" ? " · opvolgmail" : ""}`),
    h("p", { class: "muted flush" }, "Gevonden op: ", h("a", { href: d.source, target: "_blank", rel: "noopener" }, d.source)),
    h("p", {}, h("strong", {}, "Onderwerp: "), d.subject),
    h("pre", { class: "game-submit" }, d.body),
    d.issues.length ? h("p", { class: "muted" }, `Let op: ${d.issues.join("; ")}`) : null);
}

const FILES = { none: "niet gedownload (staat in de link van het kantoor)", encrypted: "🔒 versleuteld bewaard", purged: "🗑 gewist" };
const yes = (b) => (b ? "✅" : "❌");

// Downloads go through fetch with the admin token (a plain link would not carry it); every read is logged on the server.
// Files are kept per case (packages, 15 Dec).
async function downloadFile(caseId, name) {
  try {
    const res = await fetch(`/api/crash-explainer/cases/${encodeURIComponent(caseId)}/files/${encodeURIComponent(name)}`, { headers: { authorization: `Bearer ${state.token}` } });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
    const url = URL.createObjectURL(await res.blob());
    const a = h("a", { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  } catch (err) { toast(`Mislukt: ${err.message}`); }
}

async function uploadFile(caseId, input) {
  const file = input.files?.[0];
  if (!file) return;
  try {
    const res = await fetch(`/api/crash-explainer/cases/${encodeURIComponent(caseId)}/files`, {
      method: "POST", body: file,
      headers: { authorization: `Bearer ${state.token}`, "content-type": "application/octet-stream", "x-file-name": encodeURIComponent(file.name) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
    toast(body.message ?? "Bewaard");
    await state.onReload();
  } catch (err) { toast(`Mislukt: ${err.message}`); }
  input.value = "";
}

function filesBlock(c, keyOk) {
  const f = c.files ?? { status: c.filesStatus, names: [] };
  const id = encodeURIComponent(c.id);
  const when = f.status === "purged" ? ` op ${stamp(f.purgedAt)}` : f.status === "encrypted" ? ` sinds ${stamp(f.storedAt)}` : "";
  const upload = h("input", { type: "file", hidden: true, onchange: (e) => uploadFile(c.id, e.currentTarget) });
  return h("div", {},
    h("p", { class: "flush" }, h("strong", {}, "Dossierbestanden: "), `${FILES[f.status] ?? f.status}${when}`,
      f.purgeDueAt ? ` · automatisch gewist op ${stamp(f.purgeDueAt)}` : ""),
    f.names?.length ? h("div", { class: "actions" }, ...f.names.map((n) => h("button", { class: "btn btn-sm", onclick: () => downloadFile(c.id, n) }, `⬇ ${n}`))) : null,
    f.status === "purged" ? null : h("div", { class: "actions" },
      keyOk ? h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/cases/${id}/fetch-files`, null) }, "🔒 Uit de link downloaden (versleuteld)") : null,
      keyOk ? h("button", { class: "btn btn-sm", onclick: () => upload.click() }, "⬆ Bestand opladen (versleuteld)") : null,
      upload,
      h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/cases/${id}/purge`, null, "Alle bestanden, de werkmap en de feiten van deze zaak nu wissen? Dit kan niet ongedaan.") }, "🗑 Bestanden nu wissen")),
    keyOk ? null : h("p", { class: "muted flush" }, "Downloaden en opladen staan uit: CRASH_FILES_KEY ontbreekt (zie boven)."));
}

function caseBlock(c, keyOk, still) {
  return h("div", { class: "panel" },
    h("p", { class: "flush" }, h("strong", {}, `Zaak ${c.n}`), ` · ${ORDER[c.status] ?? c.status} · binnengekomen ${stamp(c.createdAt)}`,
      still ? "" : c.dueAt ? ` · leveren vóór ${stamp(c.dueAt)} (72 uur na Aanvaard)` : c.status === "new" ? " · 72 uur starten bij Aanvaard (na betaling)" : "",
      c.deliveredAt ? ` · geleverd ${stamp(c.deliveredAt)}` : ""),
    h("pre", { class: "game-submit" }, c.summary),
    c.filesLink ? h("p", {}, "Link van het kantoor: ", h("a", { href: c.filesLink, target: "_blank", rel: "noopener noreferrer" }, c.filesLink)) : null,
    still ? null : filesBlock(c, keyOk),
    h("div", { class: "actions" }, ...["accepted", "delivered", "cancelled"].filter((s) => s !== c.status).map((s) =>
      h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/cases/${encodeURIComponent(c.id)}`, { status: s }) }, ORDER[s]))));
}

function orderRow(o, keyOk) {
  const cr = o.creditsInfo ?? { total: 1, used: (o.cases ?? []).length, left: 0 };
  // 31 Dec: the short preview form: only an e-mail and a few lines, no terms, so no order to work on yet.
  const still = o.previewRequested && !o.confirmTerms;
  return h("div", { class: "panel" },
    h("p", { class: "flush" }, h("strong", {}, o.firmName), ` · ${o.email} · ${o.country ?? ""} · ${ORDER[o.status] ?? o.status} · ${stamp(o.createdAt)}`),
    still ? h("p", { class: "flush" }, h("strong", {}, "🎁 Gratis beeld gevraagd (kort formulier)"), " · geen bestelling, geen bestanden: mail binnen 24 uur een still. Wil het kantoor daarna de animatie, dan bestelt het met het gewone formulier.",
      h("span", { class: "muted" }, ` · nummer: ${o.id}`)) : h("p", { class: "flush" }, h("strong", {}, o.packageName ?? o.package), ` · zaken gebruikt ${cr.used} van ${cr.total} · nog ${cr.left}`,
      cr.total > 1 && o.creditsExpireAt ? (cr.expired ? ` · verlopen op ${stamp(o.creditsExpireAt)}` : ` · in te sturen tot ${stamp(o.creditsExpireAt)}`) : ""),
    still ? null : h("p", { class: "flush" },
      o.paidAt ? `💳 Betaald (aangeduid op ${stamp(o.paidAt)})` : "💳 Nog niet betaald",
      o.previewRequested ? " · 🎁 Gratis preview gevraagd (eerste bestelling): stuur binnen 24 uur een still uit hun zaak met de betaallink" : "",
      h("span", { class: "muted" }, ` · Stripe-referentie (client_reference_id): ${o.id}`)),
    o.addUrl && cr.left > 0 ? h("p", { class: "muted flush" }, "Link om zaken toe te voegen (zet hem in je antwoord): ", h("a", { href: o.addUrl, target: "_blank", rel: "noopener noreferrer" }, o.addUrl)) : null,
    still ? h("p", { class: "muted flush" }, "Bevestigd: werkt voor een advocatenkantoor in een land dat we bedienen, en liet namen en medische gegevens weg.") : h("p", { class: "muted flush" },
      `Bevestigd: ${yes(o.confirmAuthorised)} mag delen · ${yes(o.confirmMinimised)} medisch + onnodige gegevens verwijderd · ${yes(o.confirmTerms)} voorwaarden`,
      ` · versie ${o.termsVersion ?? "— (oud formulier)"}${o.termsAcceptedAt ? ` op ${stamp(o.termsAcceptedAt)}` : ""}`),
    h("div", { class: "stack" }, ...(o.cases ?? []).map((c) => caseBlock(c, keyOk, still))),
    h("div", { class: "actions" },
      still ? null : o.paidAt
        ? h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/orders/${encodeURIComponent(o.id)}/paid`, { paid: false }, "Deze bestelling terug op 'niet betaald' zetten?") }, "Niet betaald")
        : h("button", { class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/orders/${encodeURIComponent(o.id)}/paid`, { paid: true }, "Staat de betaling van deze bestelling in Stripe (zelfde client_reference_id)?") }, "💳 Betaald"),
      ...["delivered", "cancelled"].filter((s) => s !== o.status).map((s) =>
        h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/orders/${encodeURIComponent(o.id)}`, { status: s }, `Hele bestelling op ${ORDER[s]} zetten? Alle open zaken krijgen die status.`) }, `Hele bestelling: ${ORDER[s]}`)),
      h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/orders/${encodeURIComponent(o.id)}/purge`, null, "Bestanden en feiten van ALLE zaken van deze bestelling nu wissen? Dit kan niet ongedaan.") }, "🗑 Alles van deze bestelling wissen")));
}

// Failure Exhibit Boards (Jarne, 22 Dec: live): status, the page, and the quote requests. Outreach stays off until he says so.
const PF_LEAD = { pf_new: "nieuw", pf_drafted: "concept", in_review: "bij Jarne", approved: "in de wachtrij", sent: "verstuurd", invalid_address: "adres afgekeurd", country_blocked: "land geblokkeerd", unsubscribed: "afgemeld" };

// 22 Dec (Jarne: "elke dag mails, zowel voor Crash Explainer als voor de product failure exhibits"): the second stream's
// numbers, all from the data: leads by status, drafts waiting, sent, and today's split of the shared warm-up.
function pfOutreachBlock(o) {
  if (!o) return h("p", { class: "muted flush" }, "Cijfers van de mails naar verdedigers niet geladen.");
  const leads = Object.entries(o.leads.byStatus).map(([k, n]) => `${PF_LEAD[k] ?? k}: ${n}`).join(" · ") || "nog geen";
  return h("div", {},
    h("div", { class: "kpis" },
      kpi("Leads (verdedigers)", String(o.leads.total), leads),
      kpi("Concepten wachten", String(o.draftsWaiting), o.firstReviewDone ? "goede concepten gaan vanzelf" : "eerste reeks gaat als één goedkeuring naar jou"),
      kpi("Verstuurd", String(o.sentToday), `vandaag · ${o.sent7d} in 7 dagen · ${o.approvedWaiting} in de wachtrij`)),
    o.sources ? h("p", { class: "flush" }, `Herkomst van de leads: ${o.sources.openstreetmap} uit OpenStreetMap (elke werkdag 02:32, vanzelf) · ${o.sources.handFed} uit kantoorsites die Claude aanleverde.`) : null,
    h("p", { class: "flush" }, `Vandaag: ${o.split.injury} letselschade, ${o.split.pf} product failure (van ${o.split.total} in de opwarming; verstuurd ${o.split.injurySent} + ${o.split.pfSent}).`),
    o.gate.ok ? null : h("p", { class: "muted flush" }, `Product failure-mails versturen nu niet: ${o.gate.reasons.join(" · ")}.`),
    h("p", { class: "muted flush" }, updatedAt(o.updatedAt).text));
}

function productFailurePanel(pf) {
  const st = pf.settings;
  const url = `https://crashexplainer.com${pf.path}`;
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Failure Exhibit Boards (verdedigers van fabrikanten)"),
    h("p", { class: "flush" }, `Pagina: ${st.page ? "✅ live" : "⏸ verborgen"} · Mails naar kantoren: ${st.outreach ? `aan (max ${st.dailyLimit} per dag, binnen de opwarming)` : "uit (wacht op Jarne)"} · Prijs: $${st.priceFromUsd.toLocaleString("nl-BE")}-${st.priceToUsd.toLocaleString("nl-BE")} per set`),
    h("div", { class: "actions" }, st.page ? h("a", { class: "btn btn-primary", href: url, target: "_blank", rel: "noopener" }, "🌐 Pagina openen") : null),
    pfOutreachBlock(pf.outreach),
    pf.quotes.length
      ? h("ul", {}, ...pf.quotes.slice().reverse().map((q) => h("li", {}, `${q.at.slice(0, 10)} · ${q.firmName} (${q.email})${q.deadline ? ` · nodig: ${q.deadline}` : ""}: ${q.matter}`)))
      : empty("Nog geen offerteaanvragen.", true));
}

// 22 Dec (Verbeterlijst crash:no-replies): the measured A/B of the first e-mail, per arm, from the data (lib/crashAb.ts).
const AB_STATUS = { running: "loopt", kept: "beslist: B (gratis preview) gewonnen, iedereen krijgt nu B", dropped: "beslist: A blijft, iedereen krijgt nu A" };
function abPanel(ab) {
  if (!ab) return null;
  const arm = (k) => {
    const a = ab.arms[k];
    return h("tr", {}, h("td", {}, k === "A" ? `A · ${ab.variants.A}` : `B · ${ab.variants.B}`), h("td", {}, String(a.sent)), h("td", {}, `${a.matured}/${ab.minPerArm}`),
      h("td", {}, String(a.replies)), h("td", {}, a.per100 == null ? "-" : String(a.per100)), h("td", {}, String(a.positive)), h("td", {}, String(a.orders)));
  };
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "Mailtest: huidige mail (A) tegen gratis preview vooraan (B)"),
    h("p", { class: "flush" }, ab.exists ? `Status: ${AB_STATUS[ab.status] ?? ab.status}${ab.startedAt ? ` · gestart ${String(ab.startedAt).slice(0, 10)}` : ""}` : "Start bij de volgende conceptronde (02:47)."),
    h("div", { class: "table-wrap" }, h("table", { class: "table" },
      h("thead", {}, h("tr", {}, ...["Variant", "Verstuurd", "≥3 dagen oud", "Antwoorden", "Per 100", "Positief", "Bestellingen"].map((t) => h("th", {}, t)))),
      h("tbody", {}, arm("A"), arm("B")))),
    h("p", { class: "flush" }, ab.verdict ?? ab.decision.why),
    h("details", {}, h("summary", {}, "Beslisregel"), h("ul", {}, ...ab.conditions.map((c) => h("li", {}, c)))));
}

export async function renderCrash() {
  const root = document.getElementById("crash-body");
  if (!root) return;
  let v;
  try {
    v = await api("/api/crash-explainer");
  } catch (err) {
    fill(root, empty(`Crash Explainer laden mislukt: ${err.message}`));
    return;
  }
  const s = v.settings;
  const pf = await api("/api/crash-explainer/product-failure").catch(() => null);
  const review = v.drafts.filter((d) => d.status === "in_review").length;
  fill(root,
    h("div", { class: "kpis" },
      kpi("Leads", String(v.leads.total), Object.entries(v.leads.byStatus).map(([k, n]) => `${k}: ${n}`).join(" · ") || "nog geen"),
      kpi("Te controleren", String(review), "conceptmails"),
      kpi("Bestellingen", String(v.orders.length), (() => {
        const n = v.orders.flatMap((o) => o.cases ?? []).filter((c) => c.status === "new").length;
        const unpaid = v.orders.filter((o) => !o.paidAt && !(o.previewRequested && !o.confirmTerms) && o.status !== "cancelled").length;
        const previews = v.orders.filter((o) => o.previewRequested && !o.paidAt && o.status !== "cancelled").length;
        return [n ? `${n} nieuwe zaak/zaken wachten` : "", unpaid ? `${unpaid} niet betaald` : "", previews ? `${previews} preview(s) te sturen` : ""].filter(Boolean).join(" · ");
      })()),
      kpi("Verzenden", v.sending?.gate.ok ? "aan" : "uit", v.sending?.gate.ok ? "" : (v.sending?.gate.reasons ?? s.canSend.reasons).join(" · "))),
    h("div", { class: "panel" },
      // To-do priority (Jarne, 22 Dec): highest first, the level on every line, the count per level on top.
      h("h2", { class: "flush" }, "Jouw to-do"),
      v.todo.length ? h("p", { class: "prio-counts" }, countsLine(v.todo)) : null,
      v.todo.length
        ? h("ul", {}, ...rankTodos(v.todo).map((t) => typeof t === "string" ? h("li", {}, t) : h("li", {},
            h("span", { class: `prio prio-${priorityOf(t)}` }, PRIORITY_LABEL[priorityOf(t)]), t.title,
            t.link ? h("span", {}, " · ", h("a", { href: t.link, target: "_blank", rel: "noopener noreferrer" }, t.link.replace(/^https?:\/\//, "").replace(/\/$/, ""))) : null)))
        : empty("Niets meer voor jou.", true),
      h("p", { class: "muted flush" }, "Volledige lijst met prijzen en links: docs/crash-explainer/STEPS-JARNE.md (Werklijst-pagina).")),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Aanbodpagina en demo's"),
      h("div", { class: "actions" },
        h("a", { class: "btn btn-primary", href: v.pageUrl, target: "_blank", rel: "noopener" }, "🌐 Aanbodpagina openen"),
        ...s.demos.map((d) => h("a", { class: "btn", href: d.url, target: "_blank", rel: "noopener" }, `▶ ${d.title}`))),
      s.demos.length ? null : h("p", { class: "muted" }, "De demo's staan nog niet op de videoserver; zodra ze er zijn, verschijnen ze hier en op de aanbodpagina.")),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Leads en e-mails"),
      h("p", { class: "muted" }, "Leads komen uit OpenStreetMap of een lijst kantoorsites, altijd gecontroleerd op de eigen site van het kantoor (alleen info@/intake@, robots.txt gerespecteerd, bewijs-URL en datum bewaard). De eerste 10 concepten gaan als één goedkeuring naar Telegram; daarna worden goede concepten vanzelf goedgekeurd en volgt de opwarm-planner."),
      h("div", { class: "actions" },
        h("button", { class: "btn", onclick: (e) => act(e.currentTarget, "/api/crash-explainer/leads", { max: 25 }) }, "🔎 25 leads zoeken"),
        h("button", { class: "btn", onclick: (e) => act(e.currentTarget, "/api/crash-explainer/drafts", null, "10 concepten laten schrijven (goedkoop model, een paar cent)?") }, "✍️ 10 concepten schrijven")),
      h("details", {}, h("summary", {}, "Tweede bron: lijst kantoorsites nakijken"), sitesForm(v.countries ?? []))),
    abPanel(v.ab),
    ...(v.drafts.length ? v.drafts.map(draftCard) : [empty("Nog geen conceptmails.")]),
    pf ? productFailurePanel(pf) : null,
    postPanel(v.post),
    v.sending ? sendingPanel(v) : null,
    v.countries ? countriesPanel(v.countries) : null,
    v.waitlist ? waitlistPanel(v.waitlist) : null,
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Bestellingen en dossierbestanden"),
      h("p", { class: "muted" }, "Bestanden blijven in de link van het kantoor. Alleen als het moet, kopieert de Brain ze versleuteld (AES-256-GCM) naar een map per bestelling; elke toegang wordt gelogd, nooit naar een AI-model, en 30 dagen na levering automatisch gewist. De video bevat nooit namen van cliënten."),
      v.filesKey?.ok ? h("p", { class: "flush" }, "🔑 Sleutel CRASH_FILES_KEY: in orde.") : h("p", { class: "flush" }, h("strong", {}, "⚠️ "), v.filesKey?.reason ?? "CRASH_FILES_KEY ontbreekt."),
      h("div", { class: "actions" },
        ...["terms", "confidentiality", "privacy"].map((d) => h("a", { class: "btn btn-sm", href: `/crash-explainer/${d}`, target: "_blank", rel: "noopener" }, `📄 ${d}`))),
      h("p", { class: "muted flush" }, `Versie van de documenten: ${v.termsVersion}.`)),
    ...(v.orders.length ? v.orders.map((o) => orderRow(o, v.filesKey?.ok)) : [empty("Nog geen bestellingen.")]),
    h("div", { class: "panel" }, h("h2", { class: "flush" }, "Instellingen"), settingsForm(s)));
}
