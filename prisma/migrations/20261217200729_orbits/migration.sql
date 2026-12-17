-- CreateEnum
CREATE TYPE "orbit_type" AS ENUM ('COUPLE', 'FRIENDS', 'FAMILY', 'CUSTOM');

-- CreateEnum
CREATE TYPE "orbit_status" AS ENUM ('PENDING', 'ACTIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "slot" AS ENUM ('A', 'B');

-- CreateEnum
CREATE TYPE "report_reason" AS ENUM ('HARASSMENT', 'CONTENT', 'IMPERSONATION', 'OTHER');

-- CreateTable
CREATE TABLE "orbit" (
    "id" UUID NOT NULL,
    "type" "orbit_type" NOT NULL,
    "status" "orbit_status" NOT NULL DEFAULT 'PENDING',
    "nickname" TEXT,
    "pair_key" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activated_at" TIMESTAMPTZ(3),
    "ended_at" TIMESTAMPTZ(3),

    CONSTRAINT "orbit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orbit_member" (
    "orbit_id" UUID NOT NULL,
    "slot" "slot" NOT NULL,
    "user_id" TEXT NOT NULL,
    "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "orbit_member_pkey" PRIMARY KEY ("orbit_id","slot")
);

-- CreateTable
CREATE TABLE "invite" (
    "id" UUID NOT NULL,
    "orbit_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "closed_at" TIMESTAMPTZ(3),

    CONSTRAINT "invite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "block" (
    "blocker_id" TEXT NOT NULL,
    "blocked_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "block_pkey" PRIMARY KEY ("blocker_id","blocked_id")
);

-- CreateTable
CREATE TABLE "report" (
    "id" UUID NOT NULL,
    "reporter_id" TEXT NOT NULL,
    "reported_id" TEXT NOT NULL,
    "orbit_id" UUID,
    "reason" "report_reason" NOT NULL,
    "details" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orbit_pair_key_key" ON "orbit"("pair_key");

-- CreateIndex
CREATE INDEX "orbit_member_user_id_idx" ON "orbit_member"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "orbit_member_orbit_id_user_id_key" ON "orbit_member"("orbit_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "invite_token_hash_key" ON "invite"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "invite_code_hash_key" ON "invite"("code_hash");

-- CreateIndex
CREATE INDEX "invite_orbit_id_idx" ON "invite"("orbit_id");

-- CreateIndex
CREATE INDEX "block_blocked_id_idx" ON "block"("blocked_id");

-- CreateIndex
CREATE INDEX "report_reporter_id_idx" ON "report"("reporter_id");

-- CreateIndex
CREATE INDEX "report_reported_id_idx" ON "report"("reported_id");

-- CreateIndex
CREATE INDEX "report_orbit_id_idx" ON "report"("orbit_id");

-- AddForeignKey
ALTER TABLE "orbit_member" ADD CONSTRAINT "orbit_member_orbit_id_fkey" FOREIGN KEY ("orbit_id") REFERENCES "orbit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orbit_member" ADD CONSTRAINT "orbit_member_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invite" ADD CONSTRAINT "invite_orbit_id_fkey" FOREIGN KEY ("orbit_id") REFERENCES "orbit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "block" ADD CONSTRAINT "block_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "block" ADD CONSTRAINT "block_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_reported_id_fkey" FOREIGN KEY ("reported_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_orbit_id_fkey" FOREIGN KEY ("orbit_id") REFERENCES "orbit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Garantias que o Prisma não descreve.
CREATE UNIQUE INDEX "invite_one_open_per_orbit" ON "invite"("orbit_id") WHERE "closed_at" IS NULL;
ALTER TABLE "orbit" ADD CONSTRAINT "orbit_active_has_pair"
  CHECK (("status" = 'ACTIVE') = ("pair_key" IS NOT NULL));
ALTER TABLE "orbit" ADD CONSTRAINT "orbit_ended_has_date"
  CHECK (("status" = 'ENDED') = ("ended_at" IS NOT NULL));
ALTER TABLE "block" ADD CONSTRAINT "block_not_self" CHECK ("blocker_id" <> "blocked_id");
