-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "source" TEXT,
    "market" TEXT,
    "symbol" TEXT NOT NULL,
    "label" TEXT,
    "trader" TEXT,
    "side" TEXT NOT NULL DEFAULT 'long',
    "at" TIMESTAMP(3) NOT NULL,
    "features" JSONB NOT NULL,
    "info" JSONB,
    "entryPrice" DOUBLE PRECISION,
    "score" DOUBLE PRECISION,
    "decision" TEXT,
    "reason" TEXT,
    "scoredAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "exitPrice" DOUBLE PRECISION,
    "ret" DOUBLE PRECISION,
    "durationMin" DOUBLE PRECISION,
    "exitReason" TEXT,
    "outcome" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lesson" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'candidate',
    "direction" TEXT NOT NULL,
    "why" TEXT,
    "n" INTEGER NOT NULL DEFAULT 0,
    "winRate" DOUBLE PRECISION,
    "median" DOUBLE PRECISION,
    "mean" DOUBLE PRECISION,
    "baseWinRate" DOUBLE PRECISION,
    "baseMean" DOUBLE PRECISION,
    "trainN" INTEGER NOT NULL DEFAULT 0,
    "trainMean" DOUBLE PRECISION,
    "testFrom" TIMESTAMP(3) NOT NULL,
    "periodTo" TIMESTAMP(3),
    "verdict" TEXT,
    "runs" INTEGER NOT NULL DEFAULT 0,
    "heldRuns" INTEGER NOT NULL DEFAULT 0,
    "keptAt" TIMESTAMP(3),
    "droppedAt" TIMESTAMP(3),
    "testedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_key_key" ON "JournalEntry"("key");

-- CreateIndex
CREATE INDEX "JournalEntry_domain_at_idx" ON "JournalEntry"("domain", "at");

-- CreateIndex
CREATE INDEX "JournalEntry_domain_closedAt_idx" ON "JournalEntry"("domain", "closedAt");

-- CreateIndex
CREATE INDEX "JournalEntry_trader_symbol_closedAt_idx" ON "JournalEntry"("trader", "symbol", "closedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Lesson_domain_key_key" ON "Lesson"("domain", "key");

-- CreateIndex
CREATE INDEX "Lesson_status_idx" ON "Lesson"("status");
