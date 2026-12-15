// Loaded with `node --import` in the end-to-end test: the real Actor (Apify SDK, local storage) runs while the
// Wikimedia APIs answer from fixtures, because the build sandbox cannot reach them.
import { wikiAnswer } from "./routes.mjs";

const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const body = wikiAnswer(String(url));
  if (body) return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  return realFetch(url, init);
};
