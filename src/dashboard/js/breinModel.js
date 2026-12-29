// What "Tweede brein" shows, without the page around it (pure, tested).
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

/** "2026-12-29" as "29 dec", with the year only when it is another one. */
export function dayNl(iso, now = new Date()) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso ?? "");
  if (!m) return "zonder datum";
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}${Number(m[1]) === now.getFullYear() ? "" : ` ${m[1]}`}`;
}

const FROM = { regel: "Jouw regel", besluit: "Besluit", les: "Les van een agent", test: "Test van een agent", gedachte: "Jouw gedachte", taak: "Werklijst", kalender: "Kalender" };
/** Where an answer comes from, in his words. */
export const fromNl = (a) => (a.kind === "besluit" ? (a.said ? "Jouw beslissing" : "Besluit van de agents") : FROM[a.kind] ?? "Notitie");

/** A passage cut out of a longer rule: no loose brackets, quotes or code marks at its edges. */
export function tidy(text) {
  let t = String(text ?? "").replace(/`/g, "").replace(/\[\[([^\]]+)\]\]/g, "$1").trim();
  // Cut inside a quote: a closing quote with nothing that opened it.
  if ((t.match(/"/g)?.length ?? 0) % 2) t = /^[^"]*"\)/.test(t) || !t.includes(' "') ? `"${t.replace(/^"/, "")}` : `${t}"`;
  // Names of our own files and addresses say nothing to him.
  t = t.replace(/\s*\(\/api\/[^\s)]*\)/g, "").replace(/(^|\s)(?:src|test|docs|productions)\/[\w./-]+/g, "$1").replace(/\s+/g, " ").trim();
  const open = t.split("(").length - t.split(")").length;
  if (open > 0) t += ")".repeat(open);
  if (open < 0) t = t.replace(/"\)/, '"');
  return t.replace(/[;,:]+(["”]?\)*)$/, "$1");
}

/** Jarne's open steps for one business, from the dashboard data the page already has. */
export function todosOf(data, business) {
  if (!data || !business) return [];
  const list = (data.jarneTodo ?? []).filter((g) => g.business === business && !g.stopped).flatMap((g) => g.items ?? []);
  const launch = business === "roadgem" ? (data.routify?.items ?? []).filter((i) => i.owner === "jarne" && i.status !== "done" && !i.stopped) : [];
  const seen = new Set();
  return [...list, ...launch].map((i) => i.title).filter((t) => t && !seen.has(t) && seen.add(t));
}

/** "#brein?note=what-if" or "#brein?over=plotflight": what to open. */
export function targetFromHash(hash) {
  const [page, query] = String(hash ?? "").replace(/^#/, "").split("?");
  if (page !== "brein" || !query) return null;
  const p = new URLSearchParams(query);
  return p.get("over") || (p.get("note") ? `n:${p.get("note")}` : null);
}
