// Crash Explainer case files (Jarne, 15 Dec: "dat dat beschermd is en dat we dat mogen krijgen"): the pure rules.
// AES-256-GCM with a key from CRASH_FILES_KEY (refused without it), tampering detected, the purge date 30 days after
// delivery, safe names, which share links can be fetched by the Brain, and the files module never talks to a model.
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  decryptBuffer, downloadUrl, encryptBuffer, keyProblem, parseFilesKey, PURGE_AFTER_DAYS, purgeDueAt, safeName,
} from "../src/lib/crashFiles.js";

const key = randomBytes(32);

describe("parseFilesKey", () => {
  it("takes 32 bytes as base64 or hex, nothing else", () => {
    expect(parseFilesKey(key.toString("base64"))?.equals(key)).toBe(true);
    expect(parseFilesKey(key.toString("hex"))?.equals(key)).toBe(true);
    expect(parseFilesKey(undefined)).toBeNull();
    expect(parseFilesKey("")).toBeNull();
    expect(parseFilesKey("short")).toBeNull();
    expect(parseFilesKey(randomBytes(16).toString("base64"))).toBeNull();
  });
  it("says why in plain Dutch, without ever echoing the value", () => {
    expect(keyProblem(undefined)).toMatch(/CRASH_FILES_KEY/);
    const bad = "not-a-real-key-value-123";
    expect(keyProblem(bad)).toMatch(/32 bytes/);
    expect(keyProblem(bad)).not.toContain(bad);
    expect(keyProblem(key.toString("base64"))).toBeNull();
  });
});

describe("encryptBuffer / decryptBuffer (AES-256-GCM)", () => {
  const plain = Buffer.from("Police report: unit 1 northbound, unit 2 turning left.");
  it("round-trips, and the stored bytes never contain the plain text", () => {
    const blob = encryptBuffer(plain, key, "order1/report.pdf");
    expect(blob.includes(plain)).toBe(false);
    expect(blob.subarray(0, 4).toString()).toBe("CEF1");
    expect(decryptBuffer(blob, key, "order1/report.pdf").equals(plain)).toBe(true);
  });
  it("uses a fresh IV each time", () => {
    expect(encryptBuffer(plain, key, "a").equals(encryptBuffer(plain, key, "a"))).toBe(false);
  });
  it("fails on a wrong key, a changed byte or a file moved to another order", () => {
    const blob = encryptBuffer(plain, key, "order1/report.pdf");
    expect(() => decryptBuffer(blob, randomBytes(32), "order1/report.pdf")).toThrow();
    const bent = Buffer.from(blob); bent[bent.length - 20] ^= 1;
    expect(() => decryptBuffer(bent, key, "order1/report.pdf")).toThrow();
    expect(() => decryptBuffer(blob, key, "order2/report.pdf")).toThrow();
  });
  it("refuses a key of the wrong length", () => {
    expect(() => encryptBuffer(plain, randomBytes(16), "a")).toThrow();
  });
});

describe("purgeDueAt", () => {
  it("is 30 days after delivery, and nothing before delivery", () => {
    expect(PURGE_AFTER_DAYS).toBe(30);
    const d = new Date("2026-12-01T10:00:00Z");
    expect(purgeDueAt(d)?.toISOString()).toBe("2026-12-31T10:00:00.000Z");
    expect(purgeDueAt(null)).toBeNull();
  });
});

describe("safeName", () => {
  it("keeps a plain file name and strips paths and odd characters", () => {
    expect(safeName("Police Report (1).pdf")).toBe("Police_Report_1_.pdf");
    expect(safeName("../../etc/passwd")).toBe("passwd");
    expect(safeName("")).toBe("file");
    expect(safeName("..")).toBe("file");
  });
});

describe("downloadUrl", () => {
  it("turns Dropbox and Google Drive file links into direct downloads; others are uploaded by hand", () => {
    expect(downloadUrl("https://www.dropbox.com/scl/fi/abc/report.pdf?rlkey=x&dl=0")).toBe("https://www.dropbox.com/scl/fi/abc/report.pdf?rlkey=x&dl=1");
    expect(downloadUrl("https://drive.google.com/file/d/1AbC_d-9/view?usp=sharing")).toBe("https://drive.google.com/uc?export=download&id=1AbC_d-9");
    expect(downloadUrl("https://drive.google.com/drive/folders/xyz")).toBeNull();
    expect(downloadUrl("https://acme.sharefile.com/d-s123")).toBeNull();
    expect(downloadUrl("http://www.dropbox.com/s/abc")).toBeNull();
  });
});

describe("the files module never talks to an AI model", () => {
  it("imports nothing from the model client", async () => {
    const src = await readFile(new URL("../src/lib/crashFiles.ts", import.meta.url), "utf8");
    expect(src).not.toMatch(/claude|anthropic|askJson|askText/i);
  });
});
