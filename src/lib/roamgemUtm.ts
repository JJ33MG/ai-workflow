// RoamGem's links per channel (22 Dec, audit): a bare "roamgem.com" in a YouTube description or a Facebook caption lands
// as "direct" in RoamGem's per-channel numbers (/api/stats `channels`). When a RoamGem video goes out, its links get the
// UTM parameters of roadgem/docs/roamgem-launch/utm-links.md: utm_source = the platform, utm_medium = shorts / video
// (YouTube) or social (Facebook), utm_campaign = launch, utm_content = the video's slug. Instagram captions have no
// clickable link (reels point to the bio link, which carries its own UTM), so they stay as they are. Pure.

const ROAMGEM = new Set(["routify", "roadgem"]);
/** roamgem.com with an optional www., scheme and path; not part of an e-mail address or a longer host name. */
const LINK = /(?<![@\w.-])(?:https?:\/\/)?(?:www\.)?roamgem\.com(\/[^\s)<>"']*)?/gi;

/** A short lower-case slug of a title (letters, digits and dashes, at most 48 characters). */
export const videoSlug = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/, "");

/** "(0:34)" in a library title: up to 3 minutes is a Short (until 29 Dec they were tagged utm_medium=video). */
export function isShortTitle(title: string): boolean {
  const m = /\((\d+):(\d\d)\)/.exec(title);
  return /\(Short/i.test(title) || (m !== null && Number(m[1]) * 60 + Number(m[2]) <= 180);
}

export function roamgemLinks(text: string, o: { business: string; platform: string; short?: boolean; slug: string }): string {
  if (!ROAMGEM.has(o.business) || (o.platform !== "youtube" && o.platform !== "facebook")) return text;
  const medium = o.platform === "facebook" ? "social" : o.short ? "shorts" : "video";
  const params = `utm_source=${o.platform}&utm_medium=${medium}&utm_campaign=launch&utm_content=${videoSlug(o.slug) || "post"}`;
  return text.replace(LINK, (whole, rawPath: string | undefined) => {
    let p = rawPath ?? "";
    if (/[?&]utm_/.test(p)) return whole;  // already tagged
    const trail = /[.,;:!?]+$/.exec(p)?.[0] ?? "";  // sentence punctuation after the link
    p = p.slice(0, p.length - trail.length);
    const [pathOnly, query] = p.split("?");
    const base = `https://roamgem.com${pathOnly && pathOnly !== "/" ? pathOnly : "/"}`;
    return `${base}?${query ? `${query}&` : ""}${params}${trail}`;
  });
}
