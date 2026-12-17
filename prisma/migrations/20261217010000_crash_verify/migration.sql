-- Crash Explainer (17 Dec): pre-send address check, logged resume after a pause, and the lead search's memory of
-- sites it already checked. Additive only.
ALTER TABLE "CrashLead" ADD COLUMN "verifiedAt" TIMESTAMP(3);
ALTER TABLE "CrashLead" ADD COLUMN "verifyNote" TEXT;
ALTER TABLE "CrashMailbox" ADD COLUMN "healthFrom" TIMESTAMP(3);

CREATE TABLE "CrashCheckedSite" (
    "host" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CrashCheckedSite_pkey" PRIMARY KEY ("host")
);
CREATE INDEX "CrashCheckedSite_checkedAt_idx" ON "CrashCheckedSite"("checkedAt");
