-- CreateTable
CREATE TABLE "ImproveItem" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "businessId" TEXT,
    "title" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "fix" TEXT NOT NULL,
    "autonomy" TEXT NOT NULL,
    "rule" TEXT NOT NULL,
    "impact" TEXT NOT NULL,
    "impactWhy" TEXT NOT NULL,
    "effort" INTEGER NOT NULL DEFAULT 2,
    "link" TEXT,
    "data" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'open',
    "statusNote" TEXT,
    "closedBy" TEXT,
    "precedent" JSONB NOT NULL DEFAULT '[]',
    "approvalId" TEXT,
    "autoStartedAt" TIMESTAMP(3),
    "firstSeen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "doneAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImproveItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ImproveItem_key_key" ON "ImproveItem"("key");

-- CreateIndex
CREATE INDEX "ImproveItem_status_idx" ON "ImproveItem"("status");
