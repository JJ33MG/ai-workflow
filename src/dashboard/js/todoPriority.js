// To-do priority (Jarne, 22 Dec: "zet op elke to-do-lijst ... altijd de prioriteit van hoogst naar laag, zodat ik zie wat
// dringend is en wat minder"). One pure ranking, used by the server (lib/jarneTodo.ts, routifyLaunch.ts, crash view) and
// by every dashboard list (Mijn to-do, Vandaag, RoamGem, Crash Explainer): explicit priority first, then revenue impact
// (0-3, higher first), then the order the list came in. No DOM here, so the tests run it on plain data.

/** dringend: blocks revenue or is broken now · deze-week: brings money or reach this week · later: can wait. */
export const PRIORITIES = ["dringend", "deze-week", "later"];

export const PRIORITY_LABEL = { dringend: "🔴 Dringend", "deze-week": "🟠 Deze week", later: "⚪ Later" };

/** An item without a known priority ranks as "later": nothing unlabelled jumps ahead of what really blocks money. */
export function priorityOf(item) {
  return PRIORITIES.includes(item?.priority) ? item.priority : "later";
}

const impactOf = (item) => (Number.isFinite(item?.impact) ? item.impact : 0);

/** A new array, highest priority first; within a level the bigger revenue impact first; otherwise the given order. */
export function rankTodos(items) {
  return (items ?? [])
    .map((item, n) => ({ item, n }))
    .sort((a, b) => PRIORITIES.indexOf(priorityOf(a.item)) - PRIORITIES.indexOf(priorityOf(b.item)) || impactOf(b.item) - impactOf(a.item) || a.n - b.n)
    .map((x) => x.item);
}

/** How many items per level. */
export function priorityCounts(items) {
  const out = { dringend: 0, "deze-week": 0, later: 0 };
  for (const i of items ?? []) out[priorityOf(i)]++;
  return out;
}

/** "🔴 2 dringend · 🟠 4 deze week · ⚪ 5 later" (levels with 0 left out; "" when the list is empty). */
export function countsLine(items) {
  const c = priorityCounts(items);
  return PRIORITIES.filter((p) => c[p] > 0).map((p) => `${PRIORITY_LABEL[p].split(" ")[0]} ${c[p]} ${PRIORITY_LABEL[p].split(" ").slice(1).join(" ").toLowerCase()}`).join(" · ");
}
