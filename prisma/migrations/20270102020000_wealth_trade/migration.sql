CREATE TABLE "WealthTrade" (
    "id" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "side" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "units" DOUBLE PRECISION,
    "amountEur" DOUBLE PRECISION NOT NULL,
    "feeEur" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WealthTrade_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "WealthTrade_asset_date_idx" ON "WealthTrade"("asset", "date");
