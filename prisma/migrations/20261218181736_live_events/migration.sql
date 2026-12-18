-- AlterEnum
ALTER TYPE "event_kind" ADD VALUE 'CONVERSATION_CHANGED';

-- AlterTable
ALTER TABLE "outbox_event" ALTER COLUMN "match_id" DROP NOT NULL;
