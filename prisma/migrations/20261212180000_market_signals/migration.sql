-- CreateTable
CREATE TABLE "MarketSignal" (
    "id" TEXT NOT NULL,
    "uid" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "coins" TEXT[],
    "value" JSONB NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "knownAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarketSignal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MarketSignal_uid_key" ON "MarketSignal"("uid");

-- CreateIndex
CREATE INDEX "MarketSignal_kind_knownAt_idx" ON "MarketSignal"("kind", "knownAt");

-- CreateIndex
CREATE INDEX "MarketSignal_coins_idx" ON "MarketSignal" USING GIN ("coins");
