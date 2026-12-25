// Fake answers of the public trend sources (Product Hunt feed, HN Algolia, Reddit top, YouTube mostPopular) and a fake
// network serving them; shared by test/trend-scout.test.ts and test/idea-inbox-db.test.ts.
export const TFIX = {
  ph: `<?xml version="1.0" encoding="UTF-8"?>
<feed xml:lang="en-US" xmlns="http://www.w3.org/2005/Atom">
  <title>Product Hunt — The best new products, every day</title>
  <entry>
    <id>tag:www.producthunt.com,2005:Post/1</id>
    <published>2026-12-22T06:00:00-00:00</published>
    <link rel="alternate" type="text/html" href="https://www.producthunt.com/products/clipwise"/>
    <title>Clipwise &amp;amp; Co</title>
    <content type="html">&lt;p&gt;Turn depositions into short video exhibits&lt;/p&gt;</content>
  </entry>
  <entry>
    <id>tag:www.producthunt.com,2005:Post/2</id>
    <published>2026-12-22T05:00:00-00:00</published>
    <link rel="alternate" type="text/html" href="https://www.producthunt.com/products/other"/>
    <title>Other</title>
    <content type="html">&lt;p&gt;Another launch&lt;/p&gt;</content>
  </entry>
</feed>`,
  hnFront: { hits: [
    { objectID: "901", title: "Show the court: AI crash animations", url: "https://www.example.com/a", points: 420, num_comments: 180, created_at_i: Date.parse("2026-12-22T08:00:00Z") / 1000 },
    { objectID: "902", title: "A second story", points: 90, num_comments: 12, created_at_i: Date.parse("2026-12-21T12:00:00Z") / 1000 },
  ] },
  showHn: { hits: [{ objectID: "950", title: "Show HN: Deposition summaries in 30 seconds", url: "https://depo.example", points: 160, num_comments: 40, created_at_i: Date.parse("2026-12-22T02:00:00Z") / 1000 }] },
  reddit: { data: { children: [
    { data: { title: "Weekly thread", stickied: true, permalink: "/r/x/comments/s/", score: 5, num_comments: 1, created_utc: 1766390000 } },
    { data: { title: "I made $4k in a month selling court animation templates", permalink: "/r/SideProject/comments/a1/x/", score: 950, num_comments: 210, created_utc: Date.parse("2026-12-22T02:00:00Z") / 1000, selftext: "Here is how." } },
    { data: { title: "nsfw", over_18: true, permalink: "/r/x/comments/n/", score: 5000, num_comments: 1, created_utc: 1766390000 } },
  ] } },
  youtube: { items: [
    { id: "vid1", snippet: { title: "What if the Moon disappeared?", channelTitle: "Faceless Facts", categoryId: "27", publishedAt: "2026-12-21T12:00:00Z" }, statistics: { viewCount: "2400000", likeCount: "90000", commentCount: "5000" } },
  ] },
};

/** A fake network for the trend sources: answers by host; `refuse` hosts answer 429; every URL (and auth header) recorded. */
export function trendFetch(o: { refuse?: string[]; seen?: string[]; headers?: string[] } = {}): typeof fetch {
  return (async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    o.seen?.push(url);
    const auth = (init?.headers as Record<string, string> | undefined)?.authorization;
    if (auth) o.headers?.push(auth);
    const u = new URL(url);
    const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
    if (o.refuse?.some((h) => u.hostname.includes(h))) return json({ error: { message: `slow down ${url}` } }, 429);
    if (u.hostname === "www.producthunt.com") return new Response(TFIX.ph, { status: 200, headers: { "content-type": "application/atom+xml" } });
    if (u.hostname === "hn.algolia.com") return json(u.searchParams.get("tags") === "show_hn" ? TFIX.showHn : TFIX.hnFront);
    if (u.hostname === "www.reddit.com") return json(TFIX.reddit);
    if (u.hostname === "www.googleapis.com") return json(TFIX.youtube);
    return json({}, 404);
  }) as unknown as typeof fetch;
}
