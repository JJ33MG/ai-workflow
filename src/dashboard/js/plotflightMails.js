// PlotFlight → block "Mails" (25 Dec): is the outreach on, what it still waits for, today's budget, the drafts Claude
// read, and every answer or unknown message from hello@plotflight.com. Mail text is from strangers: only through h().
import { act, ago, fold, h, stamp, state, statusPill, table, toast } from "./core.js";

const API = "/api/plotflight/outreach";
const MAIL = { draft: "Concept: nog na te lezen", held: "Vastgehouden", approved: "Klaar om te vertrekken" };
const IN = { customer: "Klant", reply: "Antwoord", unknown: "Onbekend", auto_reply: "Automatisch antwoord" };
const button = (label, path, body, confirm, cls = "btn btn-sm") => h("button", { class: cls, onclick: (e) => act(e.currentTarget, `${API}/${path}`, body, confirm) }, label);

function status(v) {
  if (v.status === "on") return statusPill("ok", "Aan");
  if (v.status === "waiting") return statusPill("warn", "Wacht");
  return statusPill("off", "Uit");
}

const half = (x) => `${x.sent} verstuurd, ${x.replies} ${x.replies === 1 ? "antwoord" : "antwoorden"}`;

/** What the nightly finder did last (lib/plotFeed.ts) and why the other firms fell off. */
function feedPart(f) {
  const drops = Object.entries(f?.drops ?? {}).sort((a, b) => b[1] - a[1]);
  return h("div", {},
    h("h3", { style: "margin-top:18px" }, "Gevonden vannacht"),
    h("p", { class: "flush" }, f
      ? `${f.added} van ${f.target} gezochte concepten klaargezet, ${f.checked} sites bekeken, €${(f.costCents / 100).toFixed(3)} · ${stamp(f.at)}${f.stopped ? ` · gestopt: ${f.stopped}` : ""}`
      : "Er is nog niet gezocht. Dat gebeurt op werkdagen om 01:23."),
    drops.length ? fold("pf-feed", `Waarom ${drops.reduce((n, [, x]) => n + x, 0)} andere kantoren afvielen`, "", h("ul", {}, ...drops.map(([why, n]) => h("li", {}, `${why}: ${n}`)))) : null,
    h("div", { class: "actions" }, button("🔎 Zoek er nu 10", "find", { max: 10 })));
}

/** The still of their own land. Through fetch with the admin token: a plain <img> address would not carry it. */
async function showStill(button, x) {
  try {
    const res = await fetch(`${API}/mails/${encodeURIComponent(x.id)}/still`, { headers: { authorization: `Bearer ${state.token}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    button.replaceWith(h("img", { src: URL.createObjectURL(await res.blob()), alt: x.caption, style: "display:block;width:100%;max-width:480px;height:auto" }));
  } catch (err) { toast(`Mislukt: ${err.message}`); }
}

export function mailsBlock(v) {
  const t = v.totals, m = v.mailbox;
  const inbox = v.inbox.filter((x) => x.kind !== "auto_reply" || !x.handledAt);
  return h("div", { class: "panel" },
    h("h2", {}, "Mails ", status(v)),
    h("p", { class: "flush muted" }, `Koude mails van ${m.address} naar grondmakelaars en makelaars in de VS. Claude leest elke mail voor ze vertrekt; er vertrekt er hoogstens één per ronde, in hun werkuren.`),
    v.reasons.length
      ? h("div", {}, h("p", { class: "flush" }, v.status === "off" ? "Staat uit. Ook nodig voor de eerste mail:" : "Wacht op:"), h("ul", {}, ...v.reasons.map((r) => h("li", {}, r))))
      : h("p", { class: "flush" }, v.status === "off" ? "Alles is klaar; alleen de schakelaar staat uit." : "Niets blokkeert het verzenden."),
    table(["Vandaag", "Verstuurd", "Bounces", "Antwoorden", "Afgemeld", "Klachten", "Wachtrij"], [h("tr", {},
      h("td", {}, `${v.today.used} van ${v.today.cap} (opwarmdag ${v.today.day})`), h("td", {}, t.sent), h("td", {}, `${t.hardBounces} hard, ${t.softBounces} zacht`),
      h("td", {}, t.replies), h("td", {}, t.unsubscribes), h("td", {}, t.complaints), h("td", {}, v.queue))]),
    v.ab ? h("p", { class: "flush muted" }, `Met voorbeeldbeeld: ${half(v.ab.still)} · zonder: ${half(v.ab.plain)}${v.ab.own ? ` · met hun eigen perceel: ${half(v.ab.own)}` : ""}. De eerste twee hebben dezelfde tekst; pas na honderden mails zegt het verschil iets.`) : null,
    h("p", { class: "flush muted" }, `Mailbox: ${m.login ? (m.login.ok ? `inloggen lukt (${ago(m.login.at)} getest)` : `inloggen mislukt: ${m.login.error}`) : "nog niet getest"} · inbox gelezen: ${ago(m.inboxReadAt)}${m.inboxError ? ` (${m.inboxError})` : ""} · postadres: ${v.settings.postalAddress || "ontbreekt"}`),
    h("div", { class: "actions" },
      v.settings.enabled ? button("⏹ Uitzetten", "settings", { enabled: false }) : button("▶ Aanzetten", "settings", { enabled: true }, "Mails aanzetten? Er vertrekt pas iets als er niets meer in de lijst hierboven staat."),
      v.paused ? button("▶ Hervatten", "resume", { by: "Jarne" }, `Hervatten? De pauze kwam door: ${v.paused.reason}`) : v.settings.enabled ? button("⏸ Pauzeren", "pause", { note: "via het dashboard" }) : null,
      button("🔌 Inlogtest", "test-login"), button("📥 Inbox nu lezen", "inbox/read")),
    v.unknownResult.length ? h("p", {}, `⚠️ Onbekend of deze vertrokken zijn (niet opnieuw verstuurd, kijk in Verzonden): ${v.unknownResult.map((x) => x.to).join(", ")}`) : null,
    h("h3", { style: "margin-top:18px" }, `Inbox${v.waiting ? ` (${v.waiting} te beantwoorden of te bekijken)` : ""}`),
    inbox.length
      ? h("div", { class: "stack" }, ...inbox.map((x) => h("div", { class: "card" },
        h("p", { class: "flush" }, h("strong", {}, IN[x.kind] ?? x.kind), ` · ${x.from} · ${stamp(x.receivedAt)}${x.orderId ? ` · bestelling ${x.orderId}` : ""}`),
        h("p", { class: "flush" }, x.subject || "(geen onderwerp)"),
        h("p", { class: "flush", style: "white-space:pre-wrap;overflow-wrap:anywhere" }, x.text || "(geen leesbare tekst: open de mail in Gmail)"),
        x.handledAt ? h("p", { class: "flush muted" }, `Afgehandeld ${ago(x.handledAt)}`) : h("div", { class: "actions" }, button("✓ Afgehandeld", `inbox/${encodeURIComponent(x.id)}/handled`)))))
      : h("p", { class: "flush muted" }, "Nog geen antwoorden. Elk bericht dat de Brain niet herkent, komt hier ook en blijft ongelezen in Gmail."),
    feedPart(v.feed),
    fold("pf-mails", `Concepten en wachtrij (${v.mails.length})`, "de tekst, met de bron van elk detail",
      ...(v.mails.length ? v.mails.map((x) => h("div", { class: "card" },
        h("p", { class: "flush" }, h("strong", {}, MAIL[x.status] ?? x.status), ` · ${x.name} · ${x.to} · bij hen ${x.local}`),
        x.issues.length ? h("ul", {}, ...x.issues.map((i) => h("li", {}, i))) : null,
        h("p", { class: "flush" }, h("strong", {}, x.subject)),
        h("p", { class: "flush", style: "white-space:pre-wrap;overflow-wrap:anywhere" }, x.body),
        x.own ? h("div", { class: "actions" }, h("button", { class: "btn btn-sm", onclick: (e) => showStill(e.currentTarget, x) }, "🖼 Bekijk het beeld van hun perceel")) : null,
        x.variant ? h("p", { class: "flush muted" }, x.caption ? `Met beeld, met dit onderschrift: ${x.caption}` : "Zonder beeld (andere helft van de test)") : null,
        h("ul", {}, ...x.details.map((d) => h("li", {}, `${d.inMail}: `, /^https:\/\//.test(d.sourceUrl) ? h("a", { href: d.sourceUrl, target: "_blank", rel: "noopener noreferrer" }, "bron") : "bron ontbreekt"))),
        h("div", { class: "actions" }, button("Niet versturen", `mails/${encodeURIComponent(x.id)}/drop`, null, "Deze mail schrappen?"))))
        : [h("p", { class: "flush muted" }, "Nog geen concepten.")])),
    h("p", { class: "flush muted" }, `bijgewerkt om ${new Date(v.at).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}`));
}
