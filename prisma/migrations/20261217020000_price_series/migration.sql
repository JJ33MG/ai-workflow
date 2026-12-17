-- Paper exit study (17 Dec): hourly candles per coin instead of a price path per trade (setting learner.exitPaths,
-- newest 400 trades only). Additive only; the old setting is removed by the study itself after its first run.
CREATE TABLE "PriceSeries" (
    "source" TEXT NOT NULL,
    "chain" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "interval" TEXT NOT NULL DEFAULT '1h',
    "fromAt" TIMESTAMP(3) NOT NULL,
    "toAt" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL,
    "candles" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceSeries_pkey" PRIMARY KEY ("source","chain","symbol","interval")
);
