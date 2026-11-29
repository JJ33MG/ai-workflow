-- CreateTable
CREATE TABLE "CopyLiveTrade" (
    "id" TEXT NOT NULL,
    "paperPositionId" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "mint" TEXT NOT NULL,
    "stakeEur" DOUBLE PRECISION NOT NULL,
    "solIn" TEXT NOT NULL,
    "tokens" TEXT NOT NULL,
    "txIn" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "solOut" TEXT,
    "txOut" TEXT,
    "closedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'open',
    "note" TEXT,

    CONSTRAINT "CopyLiveTrade_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CopyLiveTrade_status_idx" ON "CopyLiveTrade"("status");

-- CreateIndex
CREATE INDEX "CopyLiveTrade_paperPositionId_idx" ON "CopyLiveTrade"("paperPositionId");

