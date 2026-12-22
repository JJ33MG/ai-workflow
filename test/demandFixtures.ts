// Fake answers of the free demand-gap sources (Stack Exchange, Reddit, HN, Google/Bing suggestions, Bing Webmaster,
// Wikipedia) and a fake network that serves them; shared by test/demand-gaps.test.ts and test/idea-lab-db.test.ts.
export const FIX = {
  se: { items: [
    { title: "Software to turn dashcam footage into a &quot;diagram&quot; for insurance claims?", link: "https://softwarerecs.stackexchange.com/questions/1/x", view_count: 2400, score: 12, answer_count: 0, is_answered: false, creation_date: 1760000000 },
    { title: "Answered one", link: "https://softwarerecs.stackexchange.com/questions/2/y", view_count: 50, score: 1, answer_count: 2, is_answered: true, creation_date: 1760000000 },
  ] },
  reddit: { data: { children: [
    { data: { title: "Is there a tool that makes accident diagrams from police reports?", permalink: "/r/Insurance/comments/abc/x/", score: 40, num_comments: 2, created_utc: 1765000000 } },
    { data: { title: "My boss is the worst", permalink: "/r/Insurance/comments/def/y/", score: 900, num_comments: 300, created_utc: 1765000000 } },
  ] } },
  hn: { hits: [
    { objectID: "123", title: "Ask HN: How do you explain a product defect to a jury?", points: 30, num_comments: 4, created_at_i: 1765000000 },
    { objectID: "124", title: "Show HN: my thing", points: 99, num_comments: 1, created_at_i: 1765000000 },
  ] },
  suggest: (stem: string) => [stem, [stem, `${stem} converts police reports to diagrams`, `${stem} animates accidents`, "short"]],
  wikiSearch: ["accident diagrams", ["Traffic collision reconstruction"], [""], ["https://en.wikipedia.org/wiki/Traffic_collision_reconstruction"]],
  wikiViews: { items: [{ views: 400 }, { views: 600 }] },
  bing: { d: [{ Query: "is there a tool that converts police reports to diagrams", Impressions: 1200, BroadImpressions: 3000 }] },
};

/** A fake network: answers by host; `refuse` hosts answer 429; every URL asked is recorded. */
export function fakeFetch(o: { refuse?: string[]; seen?: string[] } = {}): typeof fetch {
  return (async (input: string | URL) => {
    const url = String(input);
    o.seen?.push(url);
    const host = new URL(url).hostname;
    const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
    if (o.refuse?.some((h) => host.includes(h))) return json({ error: "slow down" }, 429);
    if (host === "api.stackexchange.com") return json(FIX.se);
    if (host === "www.reddit.com") return json(FIX.reddit);
    if (host === "hn.algolia.com") return json(FIX.hn);
    if (host === "suggestqueries.google.com" || host === "api.bing.com") return json(FIX.suggest(new URL(url).searchParams.get("q") ?? new URL(url).searchParams.get("query") ?? ""));
    if (host === "ssl.bing.com") return json(FIX.bing);
    if (host === "en.wikipedia.org") return json(FIX.wikiSearch);
    if (host === "wikimedia.org") return json(FIX.wikiViews);
    return json({}, 404);
  }) as unknown as typeof fetch;
}
