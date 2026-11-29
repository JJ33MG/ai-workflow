-- CreateTable
CREATE TABLE "CopyReport" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CopyReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CopyReport_createdAt_idx" ON "CopyReport"("createdAt");

