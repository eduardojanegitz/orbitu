-- CreateEnum
CREATE TYPE "excerpt_kind" AS ENUM ('MESSAGE', 'UNIVERSE', 'ITEM');

-- AlterEnum
ALTER TYPE "catalog_source" ADD VALUE 'ORBIT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "message_kind" ADD VALUE 'UNIVERSE_CREATED';
ALTER TYPE "message_kind" ADD VALUE 'UNIVERSE_REMOVED';

-- AlterEnum
ALTER TYPE "universe_kind" ADD VALUE 'LIST';

-- DropForeignKey
ALTER TABLE "item" DROP CONSTRAINT "item_universe_id_fkey";

-- DropForeignKey
ALTER TABLE "match" DROP CONSTRAINT "match_item_id_fkey";

-- DropForeignKey
ALTER TABLE "vote" DROP CONSTRAINT "vote_item_id_fkey";

-- AlterTable
ALTER TABLE "item" ADD COLUMN     "created_by" "slot",
ADD COLUMN     "position" INTEGER,
ADD COLUMN     "removed_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "report_excerpt" ADD COLUMN     "kind" "excerpt_kind" NOT NULL DEFAULT 'MESSAGE';

-- AlterTable
ALTER TABLE "universe" ADD COLUMN     "cover" TEXT,
ADD COLUMN     "created_by" "slot",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "orbit_id" UUID,
ADD COLUMN     "removed_at" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "universe_orbit_id_idx" ON "universe"("orbit_id");

-- AddForeignKey
ALTER TABLE "universe" ADD CONSTRAINT "universe_orbit_id_fkey" FOREIGN KEY ("orbit_id") REFERENCES "orbit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item" ADD CONSTRAINT "item_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vote" ADD CONSTRAINT "vote_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "item"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match" ADD CONSTRAINT "match_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "item"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
