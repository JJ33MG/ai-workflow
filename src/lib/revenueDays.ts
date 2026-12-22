// Days without revenue (22 Dec, audit: the digest said 47 and the status 48, computed at two moments and rounded down on
// hours). One shared function for every place: whole Prague calendar days between the last sale (or the first cost) and
// now, so the number is the same all day long. Pure.

const pragueDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export function daysWithoutRevenue(since: Date, now: Date): number {
  return Math.max(0, Math.round((Date.parse(pragueDay(now)) - Date.parse(pragueDay(since))) / 86_400_000));
}
