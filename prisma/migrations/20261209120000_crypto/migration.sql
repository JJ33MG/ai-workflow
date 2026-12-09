-- CreateTable
CREATE TABLE "CryptoCandle" (
    "product" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "open" DOUBLE PRECISION NOT NULL,
    "high" DOUBLE PRECISION NOT NULL,
    "low" DOUBLE PRECISION NOT NULL,
    "close" DOUBLE PRECISION NOT NULL,
    "volume" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "CryptoCandle_pkey" PRIMARY KEY ("product","day")
);

-- CreateTable
CREATE TABLE "CryptoSnapshot" (
    "day" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CryptoSnapshot_pkey" PRIMARY KEY ("day")
);

-- CreateIndex
CREATE INDEX "CryptoCandle_day_idx" ON "CryptoCandle"("day");
