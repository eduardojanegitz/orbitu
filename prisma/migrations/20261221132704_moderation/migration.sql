-- CreateEnum
CREATE TYPE "report_resolution" AS ENUM ('NO_ACTION', 'ACCOUNT_SUSPENDED', 'ORBIT_ENDED', 'BLOCK_REMOVED');

-- AlterTable
ALTER TABLE "report" ADD COLUMN     "resolution" "report_resolution",
ADD COLUMN     "resolved_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "suspended_at" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "report_resolved_at_idx" ON "report"("resolved_at");
