-- Robo-investor (Jarne, 22 Dec): decision journal, orders with our own idempotency keys, lots with purchase dates,
-- daily value. Additive only.
CREATE TABLE "RoboDecision" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "day" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "data" JSONB,
    "orders" JSONB,
    CONSTRAINT "RoboDecision_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RoboDecision_key_key" ON "RoboDecision"("key");
CREATE INDEX "RoboDecision_mode_at_idx" ON "RoboDecision"("mode", "at");

CREATE TABLE "RoboOrder" (
    "key" TEXT NOT NULL,
    "decisionKey" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "side" TEXT NOT NULL,
    "qty" DOUBLE PRECISION NOT NULL,
    "priceEur" DOUBLE PRECISION NOT NULL,
    "eur" DOUBLE PRECISION NOT NULL,
    "costEur" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "brokerId" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RoboOrder_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "RoboOrder_mode_day_idx" ON "RoboOrder"("mode", "day");

CREATE TABLE "RoboLot" (
    "id" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "qty" DOUBLE PRECISION NOT NULL,
    "qtyBought" DOUBLE PRECISION NOT NULL,
    "priceEur" DOUBLE PRECISION NOT NULL,
    "boughtAt" TIMESTAMP(3) NOT NULL,
    "orderKey" TEXT NOT NULL,
    CONSTRAINT "RoboLot_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RoboLot_mode_symbol_idx" ON "RoboLot"("mode", "symbol");

CREATE TABLE "RoboSnapshot" (
    "id" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valueEur" DOUBLE PRECISION NOT NULL,
    "cashEur" DOUBLE PRECISION NOT NULL,
    "peakEur" DOUBLE PRECISION NOT NULL,
    "drawdown" DOUBLE PRECISION NOT NULL,
    "weights" JSONB NOT NULL,
    CONSTRAINT "RoboSnapshot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RoboSnapshot_mode_day_key" ON "RoboSnapshot"("mode", "day");
