-- AlterTable
ALTER TABLE "user" ADD COLUMN     "haptics" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sound" BOOLEAN NOT NULL DEFAULT false;
