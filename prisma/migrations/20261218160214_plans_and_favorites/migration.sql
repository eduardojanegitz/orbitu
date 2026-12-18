-- CreateTable
CREATE TABLE "favorite" (
    "match_id" UUID NOT NULL,
    "orbit_id" UUID NOT NULL,
    "slot" "slot" NOT NULL,

    CONSTRAINT "favorite_pkey" PRIMARY KEY ("match_id","slot")
);

-- CreateTable
CREATE TABLE "plan" (
    "match_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(0) NOT NULL,
    "time_zone" TEXT NOT NULL,
    "revision" UUID NOT NULL,

    CONSTRAINT "plan_pkey" PRIMARY KEY ("match_id")
);

-- CreateIndex
CREATE INDEX "favorite_orbit_id_slot_idx" ON "favorite"("orbit_id", "slot");

-- CreateIndex
CREATE INDEX "plan_starts_at_idx" ON "plan"("starts_at");

-- AddForeignKey
ALTER TABLE "favorite" ADD CONSTRAINT "favorite_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite" ADD CONSTRAINT "favorite_orbit_id_slot_fkey" FOREIGN KEY ("orbit_id", "slot") REFERENCES "orbit_member"("orbit_id", "slot") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan" ADD CONSTRAINT "plan_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
