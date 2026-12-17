# ADR 0001: Monólito modular em Next.js

- **Status:** Aceita (stack aprovada no prompt mestre)
- **Data:** 2026-12-17

## Contexto

Orbitu é mantido por uma pessoa, sem orçamento e com regras fortes de privacidade.

## Problema

Organizar o código para que os limites entre domínios existam sem custo de operação.

## Alternativas

- **Microsserviços:** isolamento forte, mas mais infraestrutura e transações distribuídas para voto e match.
- **Código por tipo técnico** (controllers, services): simples no início, mas qualquer arquivo acessa votos.
- **Monólito por domínio:** um deploy, transações locais e limites verificáveis por lint.

## Decisão

Monólito por domínio, com Route Handlers finos e módulos em `src/modules`.

## Justificativa

Voto, match e evento precisam de uma única transação. O limite que importa, quem lê votos, cabe em uma regra de lint.

## Consequências

Um defeito pode derrubar tudo. A disciplina entre módulos depende de revisão e de lint.
