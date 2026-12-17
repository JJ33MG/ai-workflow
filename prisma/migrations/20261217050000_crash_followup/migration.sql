-- Crash Explainer (17 Dec, Verbeterlijst #1): the firm's crash focus for a personal first line, and one follow-up per
-- firm after 4 business days. Additive only.
ALTER TABLE "CrashLead" ADD COLUMN "focus" TEXT;
ALTER TABLE "CrashEmail" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'first';
ALTER TABLE "CrashEmail" ADD COLUMN "followsId" TEXT;
CREATE INDEX "CrashEmail_kind_status_idx" ON "CrashEmail"("kind", "status");
