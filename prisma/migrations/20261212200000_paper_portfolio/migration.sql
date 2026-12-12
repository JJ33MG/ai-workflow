-- CreateTable
CREATE TABLE "PaperTrade" (
    "id" TEXT NOT NULL,
    "journalId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "chain" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "side" TEXT NOT NULL DEFAULT 'long',
    "stakeEur" DOUBLE PRECISION NOT NULL,
    "entryPx" DOUBLE PRECISION NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL,
    "costBasis" TEXT NOT NULL,
    "slippage" JSONB,
    "score" DOUBLE PRECISION NOT NULL,
    "reason" TEXT NOT NULL,
    "features" JSONB NOT NULL,
    "exitRule" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL,
    "best" DOUBLE PRECISION,
    "soldShare" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "realizedEur" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastPx" DOUBLE PRECISION,
    "lastPxAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "exitPx" DOUBLE PRECISION,
    "exitReason" TEXT,
    "pnlEur" DOUBLE PRECISION,
    "sales" JSONB,

    CONSTRAINT "PaperTrade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperEquity" (
    "id" TEXT NOT NULL,
    "hour" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "equityEur" DOUBLE PRECISION NOT NULL,
    "cashEur" DOUBLE PRECISION NOT NULL,
    "openEur" DOUBLE PRECISION NOT NULL,
    "open" INTEGER NOT NULL,
    "btcUsd" DOUBLE PRECISION,

    CONSTRAINT "PaperEquity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperDay" (
    "day" TEXT NOT NULL,
    "equityEur" DOUBLE PRECISION NOT NULL,
    "resultEur" DOUBLE PRECISION NOT NULL,
    "btcPct" DOUBLE PRECISION,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaperDay_pkey" PRIMARY KEY ("day")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaperTrade_journalId_key" ON "PaperTrade"("journalId");

-- CreateIndex
CREATE INDEX "PaperTrade_closedAt_idx" ON "PaperTrade"("closedAt");

-- CreateIndex
CREATE INDEX "PaperTrade_openedAt_idx" ON "PaperTrade"("openedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaperEquity_hour_key" ON "PaperEquity"("hour");
