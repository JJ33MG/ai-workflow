-- AlterTable
ALTER TABLE "CopyAlert" ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'fomo';

-- AlterTable
ALTER TABLE "CopyPosition" ADD COLUMN     "features" JSONB,
ADD COLUMN     "side" TEXT NOT NULL DEFAULT 'long',
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'fomo';

-- AlterTable
ALTER TABLE "CopyTrader" ADD COLUMN     "evmWallet" TEXT,
ADD COLUMN     "solWallet" TEXT;

