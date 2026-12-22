-- AlterEnum
ALTER TYPE "usage_kind" ADD VALUE 'REMINDER_FAILED';

-- CreateTable
CREATE TABLE "screen_error" (
    "day" DATE NOT NULL,
    "kind" TEXT NOT NULL,
    "screen" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "screen_error_pkey" PRIMARY KEY ("day","kind","screen","version")
);

-- CreateTable
CREATE TABLE "backup_mark" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),

    CONSTRAINT "backup_mark_pkey" PRIMARY KEY ("id")
);
