-- Tweede brein (29 Dec): Jarne's own thoughts, filed on a business. Additive only.
CREATE TABLE "BreinNote" (
    "id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "businessId" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "links" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'open',
    "ref" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BreinNote_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BreinNote_businessId_createdAt_idx" ON "BreinNote"("businessId", "createdAt");
CREATE INDEX "BreinNote_createdAt_idx" ON "BreinNote"("createdAt");
