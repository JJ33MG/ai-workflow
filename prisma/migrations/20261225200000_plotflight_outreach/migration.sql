-- PlotFlight outreach (25 Dec): prospects, mails, events, suppression and inbox of hello@plotflight.com. Additive only.
-- CreateTable
CREATE TABLE "PlotProspect" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contact" TEXT,
    "kind" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "website" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "reasonUrl" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "region" TEXT,
    "city" TEXT,
    "timeZone" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "legalForm" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "verifiedAt" TIMESTAMP(3),
    "verifyNote" TEXT,
    "mailHost" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlotProspect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlotMail" (
    "id" TEXT NOT NULL,
    "prospectId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'first',
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "issues" JSONB NOT NULL DEFAULT '[]',
    "readAt" TIMESTAMP(3),
    "checkedAt" TIMESTAMP(3),
    "unsubToken" TEXT,
    "sendDay" TEXT,
    "claimedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "messageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlotMail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlotSendEvent" (
    "id" TEXT NOT NULL,
    "mailId" TEXT,
    "recipient" TEXT,
    "kind" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlotSendEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlotSuppression" (
    "email" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlotSuppression_pkey" PRIMARY KEY ("email")
);

-- CreateTable
CREATE TABLE "PlotInbound" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "from" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "prospectId" TEXT,
    "mailId" TEXT,
    "orderId" TEXT,
    "handledAt" TIMESTAMP(3),
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlotInbound_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlotProspect_email_key" ON "PlotProspect"("email");

-- CreateIndex
CREATE INDEX "PlotProspect_status_createdAt_idx" ON "PlotProspect"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PlotMail_unsubToken_key" ON "PlotMail"("unsubToken");

-- CreateIndex
CREATE INDEX "PlotMail_status_createdAt_idx" ON "PlotMail"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PlotMail_sendDay_idx" ON "PlotMail"("sendDay");

-- CreateIndex
CREATE UNIQUE INDEX "PlotMail_prospectId_kind_key" ON "PlotMail"("prospectId", "kind");

-- CreateIndex
CREATE INDEX "PlotSendEvent_kind_at_idx" ON "PlotSendEvent"("kind", "at");

-- CreateIndex
CREATE INDEX "PlotSendEvent_mailId_idx" ON "PlotSendEvent"("mailId");

-- CreateIndex
CREATE UNIQUE INDEX "PlotInbound_key_key" ON "PlotInbound"("key");

-- CreateIndex
CREATE INDEX "PlotInbound_kind_createdAt_idx" ON "PlotInbound"("kind", "createdAt");

-- AddForeignKey
ALTER TABLE "PlotMail" ADD CONSTRAINT "PlotMail_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "PlotProspect"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

