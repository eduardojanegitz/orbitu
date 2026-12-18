-- CreateEnum
CREATE TYPE "message_kind" AS ENUM ('TEXT', 'MATCH', 'PLAN_SET', 'PLAN_CHANGED', 'PLAN_CANCELLED', 'COMPLETED', 'REOPENED');

-- CreateEnum
CREATE TYPE "reaction" AS ENUM ('LOVE', 'LAUGH', 'WOW', 'SAD', 'YES', 'FIRE');

-- AlterTable
ALTER TABLE "orbit_member" ADD COLUMN     "read_seq" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "report_excerpt" (
    "id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "text" TEXT NOT NULL,
    "sent_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "report_excerpt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message" (
    "id" UUID NOT NULL,
    "orbit_id" UUID NOT NULL,
    "seq" INTEGER NOT NULL,
    "kind" "message_kind" NOT NULL,
    "slot" "slot",
    "client_id" UUID,
    "text" TEXT,
    "match_id" UUID,
    "plan_at" TIMESTAMPTZ(0),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message_reaction" (
    "message_id" UUID NOT NULL,
    "slot" "slot" NOT NULL,
    "reaction" "reaction" NOT NULL,

    CONSTRAINT "message_reaction_pkey" PRIMARY KEY ("message_id","slot")
);

-- CreateIndex
CREATE INDEX "report_excerpt_report_id_idx" ON "report_excerpt"("report_id");

-- CreateIndex
CREATE INDEX "message_match_id_idx" ON "message"("match_id");

-- CreateIndex
CREATE UNIQUE INDEX "message_orbit_id_seq_key" ON "message"("orbit_id", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "message_orbit_id_slot_client_id_key" ON "message"("orbit_id", "slot", "client_id");

-- AddForeignKey
ALTER TABLE "report_excerpt" ADD CONSTRAINT "report_excerpt_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "report"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message" ADD CONSTRAINT "message_orbit_id_fkey" FOREIGN KEY ("orbit_id") REFERENCES "orbit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message" ADD CONSTRAINT "message_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_reaction" ADD CONSTRAINT "message_reaction_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Cada tipo só aceita os seus campos. Um card nunca tem texto, e o de match nunca tem autor.
ALTER TABLE "message" ADD CONSTRAINT "message_shape" CHECK (
  CASE
    WHEN "kind" = 'TEXT'
      THEN num_nonnulls("slot", "client_id") = 2 AND num_nonnulls("match_id", "plan_at") = 0
    WHEN "kind" = 'MATCH'
      THEN "match_id" IS NOT NULL AND num_nonnulls("slot", "client_id", "text", "plan_at") = 0
    WHEN "kind" IN ('PLAN_SET', 'PLAN_CHANGED', 'PLAN_CANCELLED')
      THEN num_nonnulls("slot", "match_id", "plan_at") = 3 AND num_nonnulls("client_id", "text") = 0
    ELSE num_nonnulls("slot", "match_id") = 2 AND num_nonnulls("client_id", "text", "plan_at") = 0
  END
);
ALTER TABLE "message" ADD CONSTRAINT "message_text_size" CHECK (char_length("text") BETWEEN 1 AND 2000);

-- Um só card por match, inclusive quando ele é refeito.
CREATE UNIQUE INDEX "message_match_card_key" ON "message"("match_id") WHERE "kind" = 'MATCH';

-- Os matches que nasceram antes da conversa ganham o seu card.
INSERT INTO "message" ("id", "orbit_id", "seq", "kind", "match_id")
SELECT gen_random_uuid(), "orbit_id",
  row_number() OVER (PARTITION BY "orbit_id" ORDER BY "activated_at", "id"), 'MATCH', "id"
FROM "match";
