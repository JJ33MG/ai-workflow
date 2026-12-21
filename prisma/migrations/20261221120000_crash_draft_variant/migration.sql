-- Crash Explainer (21 Dec, Jarne: make the cold e-mail as attractive as possible for the lawyers): version 2 of the first
-- e-mail runs against version 1 on half the new leads; each e-mail stores its version. Additive only.
ALTER TABLE "CrashEmail" ADD COLUMN "variant" TEXT;
