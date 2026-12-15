// A fetch stand-in that answers from fixtures by host, records every call and can fail the first N calls.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fixtures");
export const fixture = (name) => JSON.parse(readFileSync(path.join(dir, name), "utf8"));

// A string body is sent as is (e.g. an Overpass XML error document), a Buffer as bytes (index tiles); anything else as
// JSON. An Error body is thrown.
const reply = (body, status = 200, headers = {}) => {
  if (body instanceof Error) throw body;
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
  const text = bytes.toString("utf8");
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (k) => headers[k.toLowerCase()] ?? null },
    text: async () => text,
    json: async () => JSON.parse(text),
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
  };
};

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

/** The Overpass QL query of a recorded POST. */
export const queryOf = (call) => new URLSearchParams(call.init.body).get("data");
