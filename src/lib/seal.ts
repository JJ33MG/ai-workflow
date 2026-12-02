// Secrets the Brain keeps in its database (OAuth refresh tokens) are sealed with AES-256-GCM, with a key that only
// lives in Railway. Without the key a sealed value cannot be opened.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export interface Sealed { iv: string; tag: string; data: string }
const keyOf = (secret: string) => createHash("sha256").update(secret).digest();

export function seal(plain: string, secret: string): Sealed {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", keyOf(secret), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return { iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") };
}

export function openSealed(s: Sealed, secret: string): string {
  const d = createDecipheriv("aes-256-gcm", keyOf(secret), Buffer.from(s.iv, "base64"));
  d.setAuthTag(Buffer.from(s.tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(s.data, "base64")), d.final()]).toString("utf8");
}

/** The key for sealed tokens: its own variable if set, else the copy-trade key that is already in Railway. */
export const sealSecret = () => process.env.TOKEN_SECRET_KEY || process.env.COPYTRADE_SECRET_KEY || null;
