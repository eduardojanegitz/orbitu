# ADR 0006: Autorização no domínio, sem RLS por ora

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17

## Contexto

Toda leitura depende de a pessoa participar da órbita.

## Problema

Esquecer a verificação em uma rota expõe outra dupla.

## Alternativas

- **RLS no PostgreSQL:** segunda barreira real, mas exige definir a identidade em cada transação, usar papel sem privilégio de dono e testar com pool.
- **Verificação em cada rota:** fácil de esquecer.
- **Porta única no domínio:** funções de órbita só aceitam um acesso obtido por `requireOrbitAccess`.

## Decisão

Porta única, com identidade sempre vinda da sessão. Estranho e órbita inexistente recebem o mesmo 404. O tipo `OrbitAccess` só pode ser criado por essa função.

## Justificativa

O TypeScript acusa a verificação esquecida, e o teste de isolamento percorre todas as rotas.

## Consequências

Não há segunda barreira no banco se alguém escrever SQL fora do padrão. A RLS foi reavaliada na Fase 06 e continua de fora ([ADR 0043](0043-revisao-de-seguranca.md)).
