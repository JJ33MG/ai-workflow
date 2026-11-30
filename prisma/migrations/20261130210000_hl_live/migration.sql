-- CreateTable
CREATE TABLE "CopyHlTrade" (
    "id" TEXT NOT NULL,
    "paperPositionId" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "coin" TEXT NOT NULL,
    "side" TEXT NOT NULL,
    "stakeEur" DOUBLE PRECISION NOT NULL,
    "size" TEXT NOT NULL,
    "entryPx" DOUBLE PRECISION NOT NULL,
    "oidIn" TEXT NOT NULL,
    "eurPerUsd" DOUBLE PRECISION NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "exitPx" DOUBLE PRECISION,
    "oidOut" TEXT,
    "closedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'open',
    "note" TEXT,

    CONSTRAINT "CopyHlTrade_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CopyHlTrade_status_idx" ON "CopyHlTrade"("status");

-- CreateIndex
CREATE INDEX "CopyHlTrade_paperPositionId_idx" ON "CopyHlTrade"("paperPositionId");

