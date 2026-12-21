-- CreateEnum
CREATE TYPE "usage_kind" AS ENUM ('PUSH_SENT', 'PUSH_FAILED', 'EMAIL_SENT', 'EMAIL_FAILED', 'LIVE_SENT', 'LIVE_FAILED', 'API_ERROR', 'LIMIT_REFUSED');

-- CreateTable
CREATE TABLE "usage_count" (
    "day" DATE NOT NULL,
    "kind" "usage_kind" NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "usage_count_pkey" PRIMARY KEY ("day","kind")
);
