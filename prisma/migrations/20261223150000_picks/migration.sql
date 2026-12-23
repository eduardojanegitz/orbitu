-- Listas prontas (ADR 0049): filmes e séries inteiras escolhidos pelo TMDB, e os temas de cada item.
ALTER TYPE "universe_kind" ADD VALUE 'MOVIE_PICKS';
ALTER TYPE "universe_kind" ADD VALUE 'SERIES_PICKS';

ALTER TABLE "item" ADD COLUMN "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
