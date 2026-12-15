// Loaded with `node --import` in the end-to-end test: the real Actor (Apify SDK, local storage) runs while the
// OpenStreetMap services answer from fixtures, because the build sandbox cannot reach them.
import { fixture } from "./fake-fetch.mjs";

const realFetch = globalThis.fetch;
const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
globalThis.fetch = async (url, init) => {
  const u = new URL(String(url));
  if (u.host === "router.project-osrm.org") return json(fixture("osrm-route.json"));
  if (u.host === "nominatim.openstreetmap.org") return json(fixture(/leuven/i.test(u.search) ? "nominatim-leuven.json" : "nominatim-brussels.json"));
  if (u.host === "overpass-api.de") return json(fixture("overpass-e40.json"));
  return realFetch(url, init);
};
