-- Crash Explainer (Jarne, 15 Dec): leads, e-mail drafts, orders from the offer page and the opt-out list. Additive only.
CREATE TABLE "CrashLead" (
    "id" TEXT NOT NULL,
    "firmName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "website" TEXT NOT NULL,
    "city" TEXT,
    "state" TEXT,
    "sourceUrl" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrashLead_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CrashLead_email_key" ON "CrashLead"("email");
CREATE INDEX "CrashLead_status_createdAt_idx" ON "CrashLead"("status", "createdAt");

CREATE TABLE "CrashEmail" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "approvalId" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrashEmail_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CrashEmail_status_createdAt_idx" ON "CrashEmail"("status", "createdAt");
ALTER TABLE "CrashEmail" ADD CONSTRAINT "CrashEmail_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "CrashLead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "CrashOrder" (
    "id" TEXT NOT NULL,
    "firmName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "caseSummary" TEXT NOT NULL,
    "filesLink" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrashOrder_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CrashOrder_createdAt_idx" ON "CrashOrder"("createdAt");

CREATE TABLE "CrashSuppression" (
    "email" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrashSuppression_pkey" PRIMARY KEY ("email")
);
