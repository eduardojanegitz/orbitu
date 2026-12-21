-- As duas categorias iniciais. Friends, que já estava no ar, fica em Séries e continua publicado.
INSERT INTO "category" ("id", "name", "position")
VALUES (gen_random_uuid(), 'Séries', 0), (gen_random_uuid(), 'Filmes', 1);

UPDATE "universe"
SET "category_id" = (SELECT "id" FROM "category" WHERE "name" = 'Séries'),
    "published_at" = CASE WHEN "synced_at" IS NOT NULL THEN CURRENT_TIMESTAMP END
WHERE "kind" = 'TV_SERIES';
