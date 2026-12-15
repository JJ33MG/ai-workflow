-- The swing test on paper (Jarne, 15 Dec): daily candles, positions with their exit plan, daily value. Additive only.
-- CreateTable
CREATE TABLE "SwingCandle" (
    "coin" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "open" DOUBLE PRECISION NOT NULL,
    "high" DOUBLE PRECISION NOT NULL,
    "low" DOUBLE PRECISION NOT NULL,
    "close" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "SwingCandle_pkey" PRIMARY KEY ("coin","day")
);

-- CreateTable
CREATE TABLE "SwingTrade" (
    "id" TEXT NOT NULL,
    "coin" TEXT NOT NULL,
    "setup" TEXT NOT NULL,
    "signalDay" TEXT NOT NULL,
    "openDay" TEXT NOT NULL,
    "entryPx" DOUBLE PRECISION NOT NULL,
    "stakeEur" DOUBLE PRECISION NOT NULL,
    "plan" JSONB NOT NULL,
    "stop" DOUBLE PRECISION NOT NULL,
    "tpDone" BOOLEAN NOT NULL DEFAULT false,
    "soldShare" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "realizedEur" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "feesEur" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fundingEur" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rotatedEur" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastPx" DOUBLE PRECISION NOT NULL,
    "features" JSONB NOT NULL,
    "reason" TEXT NOT NULL,
    "sales" JSONB,
    "closeDay" TEXT,
    "exitPx" DOUBLE PRECISION,
    "exitReason" TEXT,
    "pnlEur" DOUBLE PRECISION,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SwingTrade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SwingEquity" (
    "day" TEXT NOT NULL,
    "equityEur" DOUBLE PRECISION NOT NULL,
    "cashEur" DOUBLE PRECISION NOT NULL,
    "openEur" DOUBLE PRECISION NOT NULL,
    "btcEur" DOUBLE PRECISION NOT NULL,
    "btcUnits" DOUBLE PRECISION NOT NULL,
    "open" INTEGER NOT NULL,
    "btcUsd" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SwingEquity_pkey" PRIMARY KEY ("day")
);

-- CreateIndex
CREATE INDEX "SwingCandle_day_idx" ON "SwingCandle"("day");

-- CreateIndex
CREATE INDEX "SwingTrade_closeDay_idx" ON "SwingTrade"("closeDay");
