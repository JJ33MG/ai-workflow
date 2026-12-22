// RoamGem reset (Jarne, 22 Dec): the line on the Video's page that says how many old videos went private and how many
// new-format videos wait, and whether the stock runs low. Pure, so the server tests can check it.

/** Below this many waiting new-format videos the page warns (about 5 days at 2 a day). */
export const LOW_STOCK = 10;

const day = (iso) => new Date(iso).toLocaleDateString("nl-BE", { timeZone: "Europe/Prague", day: "numeric", month: "short" });

/**
 * status: GET /api/youtube/privatize?channel=roamgem ({ private, restored, firstAt });
 * queue: the RoamGem row of GET /api/videos/upload-queue ({ waiting, planned }) or null.
 */
export function resetSummary(status, queue) {
  const waiting = queue?.waiting ?? 0;
  const planned = queue?.planned ?? 0;
  const started = Boolean(status?.firstAt);
  const headline = started
    ? `Opnieuw gestart op ${day(status.firstAt)}: ${status.private} oude video${status.private === 1 ? "" : "'s"} privé, ${waiting} nieuwe in de wachtrij`
    : `Nieuw formaat: ${waiting} video${waiting === 1 ? "" : "'s"} in de wachtrij`;
  const stock = `${waiting} wachtend, waarvan ${planned} ingepland`;
  const warning = waiting < LOW_STOCK
    ? `Let op: nog maar ${waiting} nieuwe video${waiting === 1 ? "" : "'s"} in voorraad (minder dan ${LOW_STOCK}); maak er bij.`
    : null;
  return { headline, stock, warning, canUndo: (status?.private ?? 0) > 0, restored: status?.restored ?? 0 };
}
