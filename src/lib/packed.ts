// A page with megabytes of figures and their sources: packed it is a tenth of that on his phone.
import type { Request, Response } from "express";
import { promisify } from "node:util";
import { gzip } from "node:zlib";

const pack = promisify(gzip);
export async function sendPacked(req: Request, res: Response, body: unknown) {
  const out = JSON.stringify(body);
  if (out.length > 50_000 && req.acceptsEncodings("gzip")) { res.set({ "Content-Type": "application/json; charset=utf-8", "Content-Encoding": "gzip", Vary: "Accept-Encoding" }).end(await pack(out)); return; }
  res.type("json").send(out);
}
