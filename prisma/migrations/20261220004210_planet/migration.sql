-- AlterTable
ALTER TABLE "user" ADD COLUMN     "planet_color" TEXT,
ADD COLUMN     "planet_surface" TEXT;

-- CreateTable
CREATE TABLE "achievement" (
    "user_id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "worn" BOOLEAN NOT NULL DEFAULT false,
    "seen" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "achievement_pkey" PRIMARY KEY ("user_id","key")
);

-- AddForeignKey
ALTER TABLE "achievement" ADD CONSTRAINT "achievement_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Quem já usa o app recebe o que já cumpriu. As regras são as de src/modules/planet/achievements.ts.
INSERT INTO "achievement" ("user_id", "key")
SELECT DISTINCT m."user_id", 'takeoff'
FROM "orbit_member" m JOIN "orbit" o ON o."id" = m."orbit_id"
WHERE o."activated_at" IS NOT NULL;

INSERT INTO "achievement" ("user_id", "key")
SELECT DISTINCT me."user_id", goal."key"
FROM (
  SELECT "orbit_id", count(*) AS "all",
    count(*) FILTER (WHERE "status" = 'ACTIVE') AS "active",
    count(*) FILTER (WHERE "experience" = 'COMPLETED') AS "done"
  FROM "match" GROUP BY "orbit_id"
) c
JOIN "orbit_member" me ON me."orbit_id" = c."orbit_id"
CROSS JOIN LATERAL (VALUES
  ('contact', c."all" >= 1), ('handful', c."active" >= 5), ('fullSky', c."active" >= 25),
  ('done', c."done" >= 1), ('marathon', c."done" >= 10)
) AS goal("key", "met")
WHERE goal."met";

-- Só conta se a própria pessoa votou em tudo, qualquer que tenha sido o voto.
INSERT INTO "achievement" ("user_id", "key")
SELECT DISTINCT me."user_id", 'season'
FROM "orbit_member" me
JOIN "vote" v ON v."orbit_id" = me."orbit_id" AND v."slot" = me."slot"
JOIN "item" i ON i."id" = v."item_id" AND i."season" IS NOT NULL
GROUP BY me."user_id", me."orbit_id", i."universe_id", i."season"
HAVING count(*) = (
  SELECT count(*) FROM "item" t WHERE t."universe_id" = i."universe_id" AND t."season" = i."season"
);

INSERT INTO "achievement" ("user_id", "key")
SELECT DISTINCT me."user_id", 'universe'
FROM "orbit_member" me
JOIN "vote" v ON v."orbit_id" = me."orbit_id" AND v."slot" = me."slot"
JOIN "item" i ON i."id" = v."item_id"
GROUP BY me."user_id", me."orbit_id", i."universe_id"
HAVING count(*) = (SELECT count(*) FROM "item" t WHERE t."universe_id" = i."universe_id");
