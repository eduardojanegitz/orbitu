-- Separada da anterior: valor novo de enum só pode ser usado depois do commit que o criou.

-- Cards de universo da órbita: quem agiu e o nome daquele momento, sem match.
ALTER TABLE "message" DROP CONSTRAINT "message_shape";
ALTER TABLE "message" ADD CONSTRAINT "message_shape" CHECK (
  CASE
    WHEN "kind" = 'TEXT'
      THEN num_nonnulls("slot", "client_id") = 2 AND num_nonnulls("match_id", "plan_at") = 0
    WHEN "kind" = 'MATCH'
      THEN "match_id" IS NOT NULL AND num_nonnulls("slot", "client_id", "text", "plan_at") = 0
    WHEN "kind" IN ('PLAN_SET', 'PLAN_CHANGED', 'PLAN_CANCELLED')
      THEN num_nonnulls("slot", "match_id", "plan_at") = 3 AND num_nonnulls("client_id", "text") = 0
    WHEN "kind" IN ('UNIVERSE_CREATED', 'UNIVERSE_REMOVED')
      THEN num_nonnulls("slot", "text") = 2 AND num_nonnulls("match_id", "client_id", "plan_at") = 0
    ELSE num_nonnulls("slot", "match_id") = 2 AND num_nonnulls("client_id", "text", "plan_at") = 0
  END
);

-- Universo de órbita tem dona e autor, e nunca é publicado para outras órbitas (ADR 0039).
ALTER TABLE "universe" ADD CONSTRAINT "universe_orbit_owner" CHECK (
  ("source" = 'ORBIT') = ("orbit_id" IS NOT NULL AND "created_by" IS NOT NULL)
);
ALTER TABLE "universe" ADD CONSTRAINT "universe_orbit_private" CHECK (
  "source" <> 'ORBIT' OR ("published_at" IS NULL AND "category_id" IS NULL)
);
