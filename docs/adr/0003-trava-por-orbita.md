# ADR 0003: Trava por órbita no voto

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17

## Contexto

Um match depende de dois votos que podem chegar juntos. No isolamento padrão do PostgreSQL, nenhuma das transações vê o voto da outra.

## Problema

Sem coordenação, as duas pessoas curtem e o match nunca aparece.

## Alternativas

- **Só restrições únicas:** impedem duplicata, mas não o match perdido.
- **Transação serializável:** correta, mas exige repetir transações que falham.
- **Trava por órbita e item:** mais paralelismo, que duas pessoas não aproveitam.
- **Trava na linha da órbita:** simples e também ordena aceite e encerramento.

## Decisão

Toda transação que muda votos, participantes ou estado da órbita começa com `SELECT ... FOR UPDATE` na linha da órbita.

## Justificativa

No [experimento](../experimentos/voto-concorrente/rodar.sh), com votos sincronizados, só 27 de 500 matches foram encontrados sem trava, contra 500 de 500 com ela. Substitui a ideia anterior de trava por item.

## Consequências

Votos da mesma órbita entram em fila. A transação não pode chamar serviços externos. Falta validar com Prisma e Neon.
