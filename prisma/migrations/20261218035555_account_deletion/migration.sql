-- AlterTable
ALTER TABLE "report" ADD COLUMN     "reported_email" TEXT,
ADD COLUMN     "reported_name" TEXT,
ALTER COLUMN "reporter_id" DROP NOT NULL,
ALTER COLUMN "reported_id" DROP NOT NULL;
