// Loaded with `node --import` in the end-to-end test: the real Actor (Apify SDK, local storage) runs while the
// OpenStreetMap services answer from fixtures, because the build sandbox cannot reach them.
import { fixture } from "./fake-fetch.mjs";
import { INDEX_HOST, buildIndex } from "./index-fixture.mjs";

const index = buildIndex();

const realFetch = globalThis.fetch;
const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
globalThis.fetch = async (url, init) => {
  const u = new URL(String(url));
  if (u.host === "router.project-osrm.org") return json(fixture("osrm-route.json"));
  if (u.host === "nominatim.openstreetmap.org") return json(fixture(/leuven/i.test(u.search) ? "nominatim-leuven.json" : "nominatim-brussels.json"));
  if (u.host === "overpass-api.de") return json(fixture("overpass-e40.json"));
  if (u.host === INDEX_HOST) {
    const key = u.pathname.slice(1);
    if (key === "manifest.json") return json(index.manifest);
    return index.files.has(key) ? new Response(index.files.get(key), { status: 200 }) : new Response("not found", { status: 404 });
  }
  return realFetch(url, init);
};
