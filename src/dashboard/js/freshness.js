// "Bijgewerkt om HH:MM" (Jarne, 21 Dec: "everything must have the latest updates of this hour"): every block that shows
// numbers fetched by a job says when they were fetched, in Prague time, and says plainly when they are older than they
// should be. Pure (no DOM), tested in test/freshness.test.ts.

const TZ = "Europe/Prague";
const dayOf = (d) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const clock = (d) => d.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

/**
 * "bijgewerkt om 16:41", "bijgewerkt gisteren om 23:41", "bijgewerkt op 18 dec. om 08:10"; with `staleAfterMin` and
 * data older than that, " · te oud" is added (stale: true). No time: "nog niet bijgewerkt".
 */
export function updatedAt(iso, now = new Date(), staleAfterMin = null) {
  if (!iso) return { text: "nog niet bijgewerkt", stale: true };
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return { text: "nog niet bijgewerkt", stale: true };
  const today = dayOf(now);
  const yesterday = dayOf(new Date(now.getTime() - 86_400_000));
  const d = dayOf(t);
  const when = d === today ? `om ${clock(t)}` : d === yesterday ? `gisteren om ${clock(t)}` : `op ${t.toLocaleDateString("nl-BE", { day: "numeric", month: "short", timeZone: TZ })} om ${clock(t)}`;
  const stale = staleAfterMin != null && now.getTime() - t.getTime() > staleAfterMin * 60_000;
  return { text: `bijgewerkt ${when}${stale ? " · te oud" : ""}`, stale };
}

/**
 * Fresh on every refresh (Jarne, 23 Dec: "ook geen fouten maken"): a failed refresh never hides behind old numbers.
 * `f` is one entry of the server's `freshness` map (lib/freshPolicy.ts freshInfo) or an object with fetchError/fetchErrorAt
 * (a channel or account that kept its last good numbers). Returns "laatste poging mislukt om 18:32 (HTTP 502)", or ""
 * when the last try went well; with `refreshing` and no failure: "wordt nu ververst".
 */
export function failNote(f, now = new Date()) {
  if (!f) return "";
  const at = f.failedAt ?? f.fetchErrorAt ?? null;
  const err = f.error ?? f.fetchError ?? null;
  if (at) {
    const when = updatedAt(at, now).text.replace(/^bijgewerkt /, "");
    const why = err ? ` (${String(err).replace(/\s+/g, " ").slice(0, 120)})` : "";
    return `laatste poging mislukt ${when}${why}; dit zijn de laatste goede cijfers`;
  }
  return f.refreshing ? "wordt nu ververst" : "";
}

/** "bijgewerkt om 18:40" plus the fail note, joined with " · " (one line for a block). */
export function freshLine(iso, f, now = new Date(), staleAfterMin = null) {
  const base = updatedAt(iso, now, staleAfterMin);
  const note = failNote(f, now);
  return { text: note ? `${base.text} · ${note}` : base.text, stale: base.stale, failed: Boolean(f?.failedAt ?? f?.fetchErrorAt) };
}
