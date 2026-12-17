#!/usr/bin/env bash
# bash docs/experimentos/voto-concorrente/rodar.sh  (requer Docker; cria e remove só o próprio contêiner)
set -euo pipefail
export MSYS_NO_PATHCONV=1 # Git Bash não deve converter caminhos do contêiner
cd "$(dirname "$0")"
C=orbitu-experimento-voto
trap 'docker rm -f $C >/dev/null 2>&1 || true' EXIT
docker run -d --rm --name $C -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine >/dev/null
for _ in $(seq 60); do docker exec $C pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1 && break; sleep 1; done
sql() { docker exec -i $C psql -h 127.0.0.1 -U postgres -qAt -v ON_ERROR_STOP=1 "$@"; }
sql < modelo.sql
sql -c "INSERT INTO orbit SELECT g FROM generate_series(1, 100) g;
        INSERT INTO member SELECT g, 'A', 1 FROM generate_series(1, 100) g;
        INSERT INTO member VALUES (1, 'B', 2), (2, 'B', 2), (3, 'B', 2);
        INSERT INTO invite SELECT g, g FROM generate_series(10, 100) g;"

# 1. As duas pessoas curtem os mesmos 500 itens ao mesmo tempo: 500 matches esperados.
both() { # órbita, com trava?
  # Cada par de votos é marcado para o mesmo instante; sem isso as sessões raramente coincidem.
  local t0; t0=$(sql -c "SELECT now() + interval '2 s'")
  for u in 1 2; do sql -c "SELECT format('SELECT pg_sleep_until(%L::timestamptz + %s * interval ''10 ms''); SELECT cast_vote($1, $u, %s, ''LIKE'', $2);', '$t0', g, g) FROM generate_series(1, 500) g" | sql > /dev/null & done; wait
  sql -c "SELECT count(*) FROM match WHERE orbit_id = $1"
}
echo "1. Curtidas simultâneas sem trava: $(both 1 false) de 500 matches"
WITH=$(both 2 true);  echo "   Curtidas simultâneas com trava: $WITH de 500 matches"

# 2. Votos e mudanças aleatórias, 16 conexões disputando 20 itens.
docker exec -i $C sh -c 'cat > /tmp/v.sql' <<'PG'
\set u random(1, 2)
\set i random(1, 20)
\set v random(1, 3)
SELECT cast_vote(3, :u, :i, (ARRAY['LIKE','LIKE','DISLIKE'])[:v], true);
PG
docker exec $C pgbench -h 127.0.0.1 -U postgres -n -c 16 -j 4 -t 250 -f /tmp/v.sql postgres 2>&1 | grep -E 'processed|failed'
BAD=$(sql -c "SELECT count(*) FROM inconsistencias WHERE orbit_id IN (2, 3)")
EVT=$(sql -c "SELECT (SELECT count(*) FROM outbox WHERE orbit_id = 3 AND kind = 'match.activated') - (SELECT sum(activations) FROM match WHERE orbit_id = 3)")
echo "2. Mudanças aleatórias: $BAD inconsistências; diferença entre ativações e eventos: $EVT"

# 3. Oito pessoas tentam aceitar o mesmo convite, em 91 convites.
T0=$(sql -c "SELECT now() + interval '3 s'")
for u in 11 12 13 14 15 16 17 18; do sql -c "SELECT format('SELECT pg_sleep_until(%L::timestamptz + %s * interval ''15 ms''); SELECT accept_invite(%s, $u);', '$T0', g, g) FROM generate_series(10, 100) g" | sql > /dev/null & done; wait
WRONG=$(sql -c "SELECT count(*) FROM invite i WHERE used_by IS NULL OR (SELECT count(*) FROM member m WHERE m.orbit_id = i.orbit_id) <> 2 OR NOT EXISTS (SELECT 1 FROM member m WHERE m.orbit_id = i.orbit_id AND m.user_id = i.used_by)")
WHO=$(sql -c "SELECT count(DISTINCT used_by) FROM invite")
echo "3. Convites disputados: $WRONG com resultado errado em 91; $WHO pessoas diferentes venceram ao menos uma disputa"

# 4. Autoconvite, estranho e órbita encerrada.
sql -c "INSERT INTO orbit VALUES (200, 'ACTIVE'), (201, 'ENDED'); INSERT INTO member VALUES (200, 'A', 1), (201, 'A', 1); INSERT INTO invite VALUES (200, 200);"
R=$(sql -c "SELECT accept_invite(200, 1) || ' ' || cast_vote(200, 99, 1, 'LIKE', true) || ' ' || cast_vote(201, 1, 1, 'LIKE', true)")
echo "4. Autoconvite, estranho, órbita encerrada: $R"
[ "$WITH" = 500 ] && [ "$BAD" = 0 ] && [ "$EVT" = 0 ] && [ "$WRONG" = 0 ] && [ "$R" = "OWN_INVITE NOT_FOUND NOT_FOUND" ] && echo "APROVADO" || { echo "REPROVADO"; exit 1; }
