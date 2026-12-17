-- Crash Explainer (17 Dec): where a lead's address is published (score and words) and who runs its mail. Additive only.
ALTER TABLE "CrashLead" ADD COLUMN "addressScore" INTEGER;
ALTER TABLE "CrashLead" ADD COLUMN "addressSource" TEXT;
ALTER TABLE "CrashLead" ADD COLUMN "mailHost" TEXT;
