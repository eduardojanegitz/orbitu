# ADR 0012: Driver do banco

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17
- **Altera:** [ADR 0002](0002-versoes-e-bibliotecas.md), só no adaptador do Prisma

## Contexto

O ADR 0002 previa `@prisma/adapter-neon`. Ele fala com o Neon por WebSocket e não se conecta diretamente ao PostgreSQL local em Docker.

## Problema

O banco local precisa de outro adaptador. Com dois, os testes exercitam um caminho e a produção usa outro, justamente em transações e travas.

## Alternativas

- **Neon em produção, `pg` no resto:** segue o ADR 0002, mas testa código diferente do que roda.
- **Neon em todos, com um proxy WebSocket local:** caminho igual, com uma peça a mais para manter.
- **`pg` em todos:** um só caminho. O Neon aceita a conexão comum do PostgreSQL; abrir conexão custa mais idas à rede que pelo WebSocket.

## Decisão

Usar `@prisma/adapter-pg` em todos os ambientes.

## Justificativa

A regra mais delicada do produto depende de transação e trava. Testar o mesmo caminho da produção vale mais que economizar milissegundos na abertura da conexão.

## Consequências

Nada do Neon foi testado ainda. Ao configurar o preview, medir conexão e latência e conferir o limite do pool. Trocar o adaptador depois muda só `src/platform/db.ts`.
