-- Experimento da entrega 6.2 (ADR 0043). Nunca aplicado fora de um banco temporário local.
-- O app deixaria de ser dono das tabelas: o dono, e no Neon o papel padrão, ignoram as políticas.
CREATE ROLE rls_app LOGIN PASSWORD 'rls_app' NOSUPERUSER NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO rls_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO rls_app;

ALTER TABLE vote ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorite ENABLE ROW LEVEL SECURITY;

-- A pessoa vem de uma variável que só vale na transação. Sem ela, nenhuma linha aparece.
CREATE POLICY own ON vote TO rls_app USING (EXISTS (
  SELECT 1 FROM orbit_member m WHERE m.orbit_id = vote.orbit_id AND m.slot = vote.slot
    AND m.user_id = current_setting('app.user_id', true)));
CREATE POLICY own ON favorite TO rls_app USING (EXISTS (
  SELECT 1 FROM orbit_member m WHERE m.orbit_id = favorite.orbit_id AND m.slot = favorite.slot
    AND m.user_id = current_setting('app.user_id', true)));

-- O match precisa olhar o voto da outra pessoa: só por esta função, e só a quem também curtiu.
CREATE FUNCTION is_mutual(orbit uuid, item uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*) = 2 AND bool_or(m.user_id = current_setting('app.user_id', true))
  FROM vote v JOIN orbit_member m ON m.orbit_id = v.orbit_id AND m.slot = v.slot
  WHERE v.orbit_id = orbit AND v.item_id = item AND v.value = 'LIKE' $$;
