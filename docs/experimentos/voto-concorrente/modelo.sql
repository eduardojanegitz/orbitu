-- EXPERIMENTO descartável. Não é o schema do Orbitu: só o mínimo para testar concorrência.
CREATE TABLE orbit (id int PRIMARY KEY, status text NOT NULL DEFAULT 'ACTIVE');
CREATE TABLE member (orbit_id int REFERENCES orbit, slot char(1) CHECK (slot IN ('A','B')), user_id int NOT NULL,
  PRIMARY KEY (orbit_id, slot), UNIQUE (orbit_id, user_id));
CREATE TABLE vote (orbit_id int, slot char(1), item_id int, value text NOT NULL CHECK (value IN ('LIKE','DISLIKE','MAYBE')),
  PRIMARY KEY (orbit_id, slot, item_id), FOREIGN KEY (orbit_id, slot) REFERENCES member);
CREATE TABLE match (orbit_id int, item_id int, status text NOT NULL, activations int NOT NULL DEFAULT 1, PRIMARY KEY (orbit_id, item_id));
CREATE TABLE outbox (id bigserial PRIMARY KEY, orbit_id int, item_id int, kind text NOT NULL);
CREATE TABLE invite (id int PRIMARY KEY, orbit_id int REFERENCES orbit, used_by int);

-- A pausa simula a ida e volta de rede entre os comandos de uma transação da aplicação.
CREATE FUNCTION cast_vote(o int, u int, i int, v text, use_lock boolean) RETURNS text LANGUAGE plpgsql AS $$
DECLARE s char(1); st text; both_like boolean; m text;
BEGIN
  IF use_lock THEN SELECT status INTO st FROM orbit WHERE id = o FOR UPDATE;
  ELSE SELECT status INTO st FROM orbit WHERE id = o; END IF;
  SELECT slot INTO s FROM member WHERE orbit_id = o AND user_id = u;
  IF s IS NULL OR st <> 'ACTIVE' THEN RETURN 'NOT_FOUND'; END IF;
  INSERT INTO vote VALUES (o, s, i, v) ON CONFLICT (orbit_id, slot, item_id) DO UPDATE SET value = excluded.value;
  PERFORM pg_sleep(0.002);
  SELECT count(*) = 2 INTO both_like FROM vote WHERE orbit_id = o AND item_id = i AND value = 'LIKE';
  SELECT status INTO m FROM match WHERE orbit_id = o AND item_id = i;
  IF both_like AND m IS DISTINCT FROM 'ACTIVE' THEN
    INSERT INTO match VALUES (o, i, 'ACTIVE') ON CONFLICT (orbit_id, item_id) DO UPDATE SET status = 'ACTIVE', activations = match.activations + 1;
    INSERT INTO outbox (orbit_id, item_id, kind) VALUES (o, i, 'match.activated'); RETURN 'MATCH';
  ELSIF NOT both_like AND m = 'ACTIVE' THEN
    UPDATE match SET status = 'INACTIVE' WHERE orbit_id = o AND item_id = i;
    INSERT INTO outbox (orbit_id, item_id, kind) VALUES (o, i, 'match.deactivated');
  END IF;
  RETURN 'SAVED';
END $$;

-- Aceite: a trava na órbita, o uso único e a vaga B garantem no máximo duas pessoas.
CREATE FUNCTION accept_invite(inv int, u int) RETURNS text LANGUAGE plpgsql AS $$
DECLARE o int; n int;
BEGIN
  SELECT orbit_id INTO o FROM invite WHERE id = inv;
  PERFORM 1 FROM orbit WHERE id = o AND status = 'ACTIVE' FOR UPDATE;
  IF NOT FOUND THEN RETURN 'UNAVAILABLE'; END IF;
  IF EXISTS (SELECT 1 FROM member WHERE orbit_id = o AND user_id = u) THEN RETURN 'OWN_INVITE'; END IF;
  UPDATE invite SET used_by = u WHERE id = inv AND used_by IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n = 0 THEN RETURN 'UNAVAILABLE'; END IF;
  INSERT INTO member VALUES (o, 'B', u); RETURN 'ACCEPTED';
END $$;

-- Verdade esperada: existe match ativo se, e somente se, as duas pessoas curtiram.
CREATE VIEW inconsistencias AS
  SELECT orbit_id, item_id FROM (SELECT orbit_id, item_id FROM vote WHERE value = 'LIKE' GROUP BY 1, 2 HAVING count(*) = 2) l
  FULL JOIN (SELECT orbit_id, item_id FROM match WHERE status = 'ACTIVE') m USING (orbit_id, item_id)
  WHERE l IS NULL OR m IS NULL;
