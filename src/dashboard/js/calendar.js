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
  ["01:00–06:00", "🎬", "Clips maken en privé uploaden (YouTube clipzss, 3 op Instagram)"],
  ["02:00", "✈️", "Nieuwe Black Box-aflevering + Short"],
  ["03:23", "🔴", "Nieuwe What If-aflevering"],
  ["04:47", "🧭", "Nieuwe RoamGem-reels"],
  ["11:00 · 14:30 · 18:00 · 22:30", "✈️", "Uploadmomenten Black Box"],
  ["12:15 · 19:45", "📣", "Socials (na jouw goedkeuring op Telegram)"],
  ["18:31", "🎬", "Overzicht clips om in te dienen"],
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
      h("h3", { class: "flush" }, "Elke dag vanzelf"),
      h("ul", { class: "cal-nightly" }, NIGHTLY.map(([t, icon, text]) => h("li", {}, h("strong", {}, t), ` ${icon} ${text}`)))));
}
