-- CreateEnum
CREATE TYPE "catalog_source" AS ENUM ('TMDB');

-- CreateEnum
CREATE TYPE "universe_kind" AS ENUM ('TV_SERIES');

-- CreateEnum
CREATE TYPE "sync_status" AS ENUM ('RUNNING', 'SUCCEEDED', 'FAILED');

-- CreateTable
CREATE TABLE "universe" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "universe_kind" NOT NULL,
    "source" "catalog_source" NOT NULL,
    "external_id" TEXT NOT NULL,
    "original_title" TEXT NOT NULL,
    "synced_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item" (
    "id" UUID NOT NULL,
    "universe_id" UUID NOT NULL,
    "external_id" TEXT NOT NULL,
    "title" TEXT,
    "original_title" TEXT NOT NULL,
    "overview" TEXT,
    "original_overview" TEXT,
    "original_language" TEXT NOT NULL,
    "season" INTEGER,
    "episode" INTEGER,
    "air_date" DATE,
    "runtime_minutes" INTEGER,
    "image_path" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_sync" (
    "id" UUID NOT NULL,
    "universe_id" UUID,
    "slug" TEXT NOT NULL,
    "status" "sync_status" NOT NULL DEFAULT 'RUNNING',
    "created" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "unchanged" INTEGER NOT NULL DEFAULT 0,
    "error_kind" TEXT,
    "error_code" TEXT,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(3),

    CONSTRAINT "catalog_sync_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "universe_slug_key" ON "universe"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "universe_source_external_id_key" ON "universe"("source", "external_id");

-- CreateIndex
CREATE INDEX "item_universe_id_season_episode_idx" ON "item"("universe_id", "season", "episode");

-- CreateIndex
CREATE UNIQUE INDEX "item_universe_id_external_id_key" ON "item"("universe_id", "external_id");

-- CreateIndex
CREATE INDEX "catalog_sync_slug_started_at_idx" ON "catalog_sync"("slug", "started_at");

-- AddForeignKey
ALTER TABLE "item" ADD CONSTRAINT "item_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_sync" ADD CONSTRAINT "catalog_sync_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universe"("id") ON DELETE CASCADE ON UPDATE CASCADE;
