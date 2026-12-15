import { describe, expect, it } from "vitest";
import express from "express";
import { crashHost } from "../src/crashHost.js";

// crashexplainer.com (Jarne, 15 Dec) is served by the Brain: only the Crash Explainer pages and what they need,
// never the dashboard or the admin API.
function app() {
  const a = express();
  a.use(crashHost(["crashexplainer.com"]));
  a.get("/crash-explainer", (_q, r) => { r.send("page"); });
  a.get("/crash-explainer/terms", (_q, r) => { r.send("terms"); });
  a.get("/crash-explainer/assets/x.js", (_q, r) => { r.send("asset"); });
  a.post("/crash-explainer/order", (_q, r) => { r.send("order"); });
  a.get("/files/videos/demo.mp4", (_q, r) => { r.send("video"); });
  a.get("/dashboard/", (_q, r) => { r.send("dashboard"); });
  a.get("/api/status", (_q, r) => { r.send("api"); });
  a.get("/", (_q, r) => { r.send("brain root"); });
  return a;
}

async function call(path: string, host: string, method = "GET") {
  const server = app().listen(0);
  const port = (server.address() as { port: number }).port;
  try {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { "x-forwarded-host": host }, redirect: "manual" });
    return { status: res.status, body: await res.text(), location: res.headers.get("location") };
  } finally {
    server.close();
  }
}

describe("crashexplainer.com host", () => {
  it("serves the sales page at the root and short document paths", async () => {
    expect((await call("/", "crashexplainer.com")).body).toBe("page");
    expect((await call("/terms", "crashexplainer.com")).body).toBe("terms");
    expect((await call("/crash-explainer/assets/x.js", "crashexplainer.com")).body).toBe("asset");
    expect((await call("/crash-explainer/order", "crashexplainer.com", "POST")).body).toBe("order");
    expect((await call("/files/videos/demo.mp4", "crashexplainer.com")).body).toBe("video");
  });

  // 15 Dec SEO check: crashexplainer.com had no sitemap; the legal pages are noindex, so only the sales page is listed.
  it("serves a sitemap with the sales page and points robots.txt at it", async () => {
    const map = await call("/sitemap.xml", "crashexplainer.com");
    expect(map.status).toBe(200);
    expect(map.body).toContain("<loc>https://crashexplainer.com/</loc>");
    expect(map.body).not.toMatch(/terms|privacy|confidentiality/);
    expect((await call("/robots.txt", "crashexplainer.com")).body).toContain("Sitemap: https://crashexplainer.com/sitemap.xml");
  });

  it("never exposes the dashboard or the API on the public domain", async () => {
    expect((await call("/dashboard/", "crashexplainer.com")).status).toBe(404);
    expect((await call("/api/status", "crashexplainer.com")).status).toBe(404);
  });

  it("redirects www to the bare domain, keeping the path", async () => {
    const r = await call("/terms?x=1", "www.crashexplainer.com");
    expect(r.status).toBe(301);
    expect(r.location).toBe("https://crashexplainer.com/terms?x=1");
  });

  it("leaves every other host untouched", async () => {
    expect((await call("/", "ai-workflow-production-4c95.up.railway.app")).body).toBe("brain root");
    expect((await call("/dashboard/", "ai-workflow-production-4c95.up.railway.app")).body).toBe("dashboard");
  });
});
