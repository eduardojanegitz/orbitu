-- CreateEnum
CREATE TYPE "vote_value" AS ENUM ('LIKE', 'DISLIKE', 'MAYBE');

-- CreateEnum
CREATE TYPE "match_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "experience_status" AS ENUM ('PENDING', 'PLANNED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "event_kind" AS ENUM ('MATCH_CHANGED');

-- CreateTable
CREATE TABLE "vote" (
    "orbit_id" UUID NOT NULL,
    "slot" "slot" NOT NULL,
    "item_id" UUID NOT NULL,
    "value" "vote_value" NOT NULL,

    CONSTRAINT "vote_pkey" PRIMARY KEY ("orbit_id","item_id","slot")
);

-- CreateTable
CREATE TABLE "match" (
    "id" UUID NOT NULL,
    "orbit_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "status" "match_status" NOT NULL DEFAULT 'ACTIVE',
    "experience" "experience_status" NOT NULL DEFAULT 'PENDING',
    "activated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "match_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_event" (
    "id" UUID NOT NULL,
    "orbit_id" UUID NOT NULL,
    "match_id" UUID NOT NULL,
    "kind" "event_kind" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMPTZ(3),

    CONSTRAINT "outbox_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vote_orbit_id_slot_idx" ON "vote"("orbit_id", "slot");

-- CreateIndex
CREATE INDEX "vote_item_id_idx" ON "vote"("item_id");

-- CreateIndex
CREATE INDEX "match_item_id_idx" ON "match"("item_id");

-- CreateIndex
CREATE UNIQUE INDEX "match_orbit_id_item_id_key" ON "match"("orbit_id", "item_id");

-- CreateIndex
CREATE INDEX "outbox_event_orbit_id_published_at_idx" ON "outbox_event"("orbit_id", "published_at");

-- CreateIndex
CREATE INDEX "outbox_event_match_id_idx" ON "outbox_event"("match_id");

-- CreateIndex
CREATE INDEX "outbox_event_created_at_idx" ON "outbox_event"("created_at");

-- AddForeignKey
ALTER TABLE "vote" ADD CONSTRAINT "vote_orbit_id_slot_fkey" FOREIGN KEY ("orbit_id", "slot") REFERENCES "orbit_member"("orbit_id", "slot") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vote" ADD CONSTRAINT "vote_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match" ADD CONSTRAINT "match_orbit_id_fkey" FOREIGN KEY ("orbit_id") REFERENCES "orbit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match" ADD CONSTRAINT "match_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outbox_event" ADD CONSTRAINT "outbox_event_orbit_id_fkey" FOREIGN KEY ("orbit_id") REFERENCES "orbit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outbox_event" ADD CONSTRAINT "outbox_event_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
