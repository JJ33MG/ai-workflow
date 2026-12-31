// The Games page (Jarne, 10 Dec): every browser game with a play link, its CrazyGames status and the kit to submit.
import { api, empty, fill, h } from "./core.js";

const STATUS = {
  building: ["🛠️ In de maak", "Nog niet klaar om in te dienen."],
  testing: ["🧪 Proefversie", "Speel het en zeg wat je van het gevoel en de stijl vindt; nog niet indienen."],
  ready: ["✅ Klaar om in te dienen", "Speel het eerst; dien het daarna in op CrazyGames."],
  submitted: ["⏳ Ingediend, wacht op beoordeling", "CrazyGames kijkt het na."],
  live: ["🟢 Live op CrazyGames", ""],
  shelved: ["📦 Aan de kant", "Niet meer indienen; speelbaar blijft het wel."],
  rejected: ["❌ Geweigerd", ""],
};
const label = (u) => u.split("/").pop().replace(/\.(png|mp4)$/, "").replace(/_/g, " ");

function card(g) {
  const [st, note] = STATUS[g.status] ?? [g.status, ""];
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, g.name),
    h("p", { class: "muted flush" }, `${g.kind}${g.added ? ` · ${g.added}` : ""}`),
    h("p", {}, h("strong", {}, st), note ? ` ${note}` : "", g.crazygamesId ? ` (Game ID ${g.crazygamesId})` : ""),
    g.note ? h("p", { class: "muted flush" }, g.note) : null,
    h("div", { class: "actions" },
      g.play ? h("a", { class: "btn btn-primary", href: g.play, target: "_blank", rel: "noopener" }, "▶ Spelen") : null,
      g.zip ? h("a", { class: "btn", href: g.zip, download: "" }, "⬇ Zip voor CrazyGames") : null,
      !["submitted", "live", "testing", "shelved", "rejected"].includes(g.status) ? h("a", { class: "btn", href: "https://developer.crazygames.com/", target: "_blank", rel: "noopener" }, "📤 Indienen op CrazyGames") : null),
    g.screenshots?.length ? h("p", {}, h("strong", {}, "Screenshots: "), ...g.screenshots.flatMap((u, i) => [i ? " · " : "", h("a", { href: u, target: "_blank", rel: "noopener" }, label(u).replace(/^screenshot \d+ /, ""))])) : null,
    g.covers.length ? h("p", {}, h("strong", {}, "Covers: "), ...g.covers.flatMap((u, i) => [i ? " · " : "", h("a", { href: u, download: "" }, label(u))])) : null,
    g.videos.length ? h("p", {}, h("strong", {}, "Previewvideo's: "), ...g.videos.flatMap((v, i) => [i ? " · " : "", h("a", { href: v.url, download: "", target: "_blank", rel: "noopener" }, v.name)])) : null,
    g.submit ? h("details", {}, h("summary", {}, "Antwoorden voor het formulier"), h("pre", { class: "game-submit" }, g.submit)) : null);
}

// What is next first; what CrazyGames refused or we put aside last.
const RANK = { live: 0, submitted: 1, ready: 2, testing: 3, building: 4, rejected: 5, shelved: 6 };
const order = (list) => [...list].sort((a, b) => (RANK[a.status] ?? 4) - (RANK[b.status] ?? 4));

export async function renderGames() {
  const root = document.getElementById("games-body");
  if (!root) return;
  try {
    const list = await api("/api/games");
    fill(root, ...(list.length ? order(list).map(card) : [empty("Nog geen spellen.")]));
  } catch (err) {
    fill(root, empty(`Spellen laden mislukt: ${err.message}`));
  }
}
