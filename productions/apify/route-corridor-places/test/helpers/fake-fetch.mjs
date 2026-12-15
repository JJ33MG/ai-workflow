// A fetch stand-in that answers from fixtures by host, records every call and can fail the first N calls.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fixtures");
export const fixture = (name) => JSON.parse(readFileSync(path.join(dir, name), "utf8"));

const reply = (body, status = 200, headers = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: (k) => headers[k.toLowerCase()] ?? null },
  json: async () => body,
});

/** routes: [{ match: (url, init) => boolean, body?, status?, times? }] tried in order; `times` limits how often a route answers. */
export function fakeFetch(routes) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    for (const r of routes) {
      if (r.times === 0) continue;
      if (!r.match(String(url), init)) continue;
      if (r.times) r.times--;
      return reply(typeof r.body === "function" ? r.body(String(url), init) : r.body, r.status ?? 200, r.headers);
    }
    throw new Error(`unexpected request: ${url}`);
  };
  fn.calls = calls;
  return fn;
}

export const host = (h) => (url) => new URL(url).host === h;
export const noWait = async () => {};
export const quietLog = { info() {}, warning() {}, error() {} };
