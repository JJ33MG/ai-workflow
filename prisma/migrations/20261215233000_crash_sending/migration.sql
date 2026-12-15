-- Crash Explainer sending (Jarne, 15 Dec): country + evidence per lead, mailbox and opt-out token per e-mail, the
-- mailbox pool, send/bounce/complaint events, and the offer page's country waitlist. Additive only.
ALTER TABLE "CrashLead" ADD COLUMN "country" TEXT NOT NULL DEFAULT 'US';
ALTER TABLE "CrashLead" ADD COLUMN "timeZone" TEXT;
ALTER TABLE "CrashLead" ADD COLUMN "evidenceUrl" TEXT;
ALTER TABLE "CrashLead" ADD COLUMN "evidenceCheckedAt" TIMESTAMP(3);
ALTER TABLE "CrashLead" ADD COLUMN "noSolicitNotice" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "CrashLead" ADD COLUMN "legalForm" TEXT;

ALTER TABLE "CrashEmail" ADD COLUMN "mailbox" TEXT;
ALTER TABLE "CrashEmail" ADD COLUMN "messageId" TEXT;
ALTER TABLE "CrashEmail" ADD COLUMN "unsubToken" TEXT;
CREATE UNIQUE INDEX "CrashEmail_unsubToken_key" ON "CrashEmail"("unsubToken");

CREATE TABLE "CrashMailbox" (
    "address" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "smtpHostEnv" TEXT NOT NULL,
    "smtpPortEnv" TEXT NOT NULL,
    "smtpUserEnv" TEXT NOT NULL,
    "smtpPassEnv" TEXT NOT NULL,
    "imapHostEnv" TEXT,
    "imapUserEnv" TEXT,
    "imapPassEnv" TEXT,
    "warmupStart" TIMESTAMP(3),
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "paused" BOOLEAN NOT NULL DEFAULT false,
    "pausedReason" TEXT,
    "pausedAt" TIMESTAMP(3),
    "nextSendAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrashMailbox_pkey" PRIMARY KEY ("address")
);

CREATE TABLE "CrashSendEvent" (
    "id" TEXT NOT NULL,
    "mailbox" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "emailId" TEXT,
    "recipient" TEXT,
    "kind" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrashSendEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CrashSendEvent_mailbox_at_idx" ON "CrashSendEvent"("mailbox", "at");
CREATE INDEX "CrashSendEvent_domain_at_idx" ON "CrashSendEvent"("domain", "at");
CREATE INDEX "CrashSendEvent_kind_at_idx" ON "CrashSendEvent"("kind", "at");

CREATE TABLE "CrashWaitlist" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "consentText" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrashWaitlist_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CrashWaitlist_token_key" ON "CrashWaitlist"("token");
CREATE UNIQUE INDEX "CrashWaitlist_email_country_key" ON "CrashWaitlist"("email", "country");
