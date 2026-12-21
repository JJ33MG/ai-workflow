// The calendar (Jarne, 9 Dec): per day what every business did and what is planned. Videos and sales count by
// themselves; Claude and the nightly jobs write the rest. A month grid on a computer, a list on a phone.
import { api, empty, fill, h } from "./core.js";

const BIZ = {
  "black-box-files": ["✈️", "Black Box Files"], whatif: ["🔴", "What If"], "cartoon-content": ["🎨", "The Sticks"],
  clipping: ["🎬", "Clipping"], games: ["🎮", "Games"], roadgem: ["🧭", "RoamGem"], "etsy-pod": ["🛍️", "Etsy"],
  "kdp-coloring": ["🖍️", "Kleurboeken"], "copy-trade": ["📈", "Copy-trade"], beleggen: ["💶", "Beleggen"],
  dropshipping: ["📦", "Dropshipping"], company: ["🧠", "Brain"],
};
// What runs every night by itself (Prague time).
const NIGHTLY = [
  ["01:11–06:11", "🎬", "Clips maken: elk uur 1 voor YouTube clipzss (max 5 per dag), 01:41–03:41 3 voor Instagram"],
  ["—", "✈️", "Black Box: geen nieuwe afleveringen (Jarne, 21 dec): eerst de voorraad uploaden, oudste eerst (wachtrij op Video's)"],
  ["03:23", "🔴", "What If: 3 nieuwe Shorts; online na de controle van de tweede agent · elke week één lange compilatie (21 dec)"],
  ["04:47", "🧭", "RoamGem: 2 nieuwe reels"],
  ["06:47", "📅", "Kalender bijwerken met wat er die nacht gemaakt is"],
  ["07:00", "🧠", "Ochtendbriefing op Telegram"],
  ["07:10–07:55", "📈", "Copy-trade: overzicht, uitstappen en patronen (op papier)"],
  ["08:00", "💡", "Scout: 3 nieuwe bedrijfsideeën"],
  ["08:13", "🪙", "Crypto-update op Telegram (+ aandelen-signalen op werkdagen)"],
  ["08:45", "🎬", "Nieuwe Content Rewards-campagnes zoeken"],
  ["12:45 · 17:30 · 18:00 · 19:45 · 20:30", "✈️", "YouTube, vanzelf na de controle (autonomie 12 dec): What If 12:45, 17:30 en 20:30 (3 per dag sinds 21 dec), Black Box 18:00, The Sticks 19:45"],
  ["12:15 · 19:45", "📣", "RoamGem-Shorts en -reels online, vanzelf na de controle"],
  ["18:31", "🎬", "Overzicht clips om in te dienen"],
  ["20:00", "📈", "Copy-trade dagrapport"],
  ["Doorlopend", "🔁", "Elke 5 min wallets, elk half uur gezondheidscheck, elk uur nog Etsy-bestellingen (winkel gestopt 15 dec), elk uur YouTube- en RoamGem-cijfers, om de 2 uur Instagram en Facebook"],
  ["Wekelijks", "🗓️", "Ma: AI-zichtbaarheid, marketingreview, virale research · zo: aandelenradar en crypto-backtest · 3 nieuwe spellen per week"],
];
const DOW = ["ma", "di", "wo", "do", "vr", "za", "zo"];
const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
let month = null; // "YYYY-MM"

const pad = (n) => String(n).padStart(2, "0");
const todayStr = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Prague" });

function item(i) {
  const [icon, name] = BIZ[i.business] ?? ["•", i.business];
  return h("li", { class: `cal-item${i.kind === "planned" ? " is-planned" : ""}`, title: name },
    h("span", { class: "cal-icon", "aria-hidden": "true" }, icon),
    h("span", {}, i.kind === "planned" ? `Gepland: ${i.text}` : i.text, h("span", { class: "sr-only" }, ` (${name})`)));
}

function dayCell(d, today) {
  const n = Number(d.date.slice(8));
  const dow = (new Date(`${d.date}T12:00:00Z`).getUTCDay() + 6) % 7;
  return h("div", { class: `cal-day${d.date === today ? " is-today" : ""}${d.items.length ? "" : " is-empty"}` },
    h("div", { class: "cal-date" }, h("span", { class: "cal-dow" }, DOW[dow]), ` ${n}`),
    d.items.length ? h("ul", { class: "cal-items" }, d.items.map(item)) : null);
}

export async function renderCalendar() {
  const root = document.getElementById("calendar-body");
  if (!root) return;
  const today = todayStr();
  month ??= today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const from = `${month}-01`;
  // Past and today: what happened; the rest of the month shows only what is planned.
  const to = `${month}-${pad(last)}`;
  fill(root, h("p", { class: "muted" }, "Laden…"));
  let data;
  try {
    data = await api(`/api/calendar?from=${from}&to=${to}`);
  } catch (err) {
    fill(root, empty(`Kalender laden mislukt: ${err.message}`));
    return;
  }
  const shift = (k) => { const d = new Date(Date.UTC(y, m - 1 + k, 1)); month = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; renderCalendar(); };
  const lead = (new Date(`${from}T12:00:00Z`).getUTCDay() + 6) % 7;
  fill(root,
    h("div", { class: "cal-head" },
      h("button", { class: "btn btn-sm", onclick: () => shift(-1), "aria-label": "Vorige maand" }, "←"),
      h("h2", { class: "flush" }, `${MONTHS[m - 1]} ${y}`),
      h("button", { class: "btn btn-sm", onclick: () => shift(1), "aria-label": "Volgende maand" }, "→"),
      month !== today.slice(0, 7) ? h("button", { class: "btn btn-sm", onclick: () => { month = today.slice(0, 7); renderCalendar(); } }, "Vandaag") : null),
    h("div", { class: "cal-grid" },
      DOW.map((d) => h("div", { class: "cal-dowhead" }, d)),
      Array.from({ length: lead }, () => h("div", { class: "cal-pad", "aria-hidden": "true" })),
      data.days.map((d) => dayCell(d, today))),
    h("div", { class: "panel" },
      h("h3", { class: "flush" }, "Wat er elke dag gebeurt"),
      h("ul", { class: "cal-nightly" }, NIGHTLY.map(([t, icon, text]) => h("li", {}, h("strong", {}, t), ` ${icon} ${text}`)))));
}
