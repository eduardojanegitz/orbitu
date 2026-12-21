-- AlterEnum
ALTER TYPE "universe_kind" ADD VALUE 'MOVIE_COLLECTION';

-- AlterTable
ALTER TABLE "orbit_member" ADD COLUMN     "universe_id" UUID;

-- AlterTable
ALTER TABLE "universe" ADD COLUMN     "category_id" UUID,
ADD COLUMN     "published_at" TIMESTAMPTZ(3),
ADD COLUMN     "title" TEXT;

-- CreateTable
CREATE TABLE "category" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "category_name_key" ON "category"("name");

-- AddForeignKey
ALTER TABLE "orbit_member" ADD CONSTRAINT "orbit_member_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universe" ADD CONSTRAINT "universe_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
