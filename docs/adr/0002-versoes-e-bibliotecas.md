# ADR 0002: Versões e bibliotecas

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17

## Contexto

Em 17/12/2026, a tag `latest` do Prisma no npm aponta para 8.0.0-rc.43. O Better Auth 1.7.30 aceita Prisma 5 a 7. O TypeScript 7.0.2 é estável, mas o typescript-eslint e o eslint-config-next exigem versão menor que 6.1.

## Problema

`npm install prisma` instalaria uma versão candidata, e as versões mais novas não funcionam juntas.

## Alternativas

- **Tudo na última versão:** exige ignorar conflitos e usar versão candidata.
- **Última estável compatível:** menos novidades, sem conflitos declarados.

## Decisão

Fixar versões exatas: Node 24, Next 16.5, React 19.3, TypeScript 6.0, Prisma 7.10.1 com `@prisma/adapter-neon` 7.10.1, Better Auth 1.7, Zod 4 e Tailwind 4.

| Biblioteca | Decisão |
|---|---|
| Zod | Sim, em toda entrada do servidor |
| next-intl | Sim, desde a Fase 01, só com pt-BR |
| TanStack Query | Sim, na Fase 02, quando houver dados que mudam em tempo real |
| React Hook Form | Não por ora: poucos formulários, curtos |
| Zustand | Não por ora: nenhum estado global previsto |

## Justificativa

É a combinação mais recente em que as dependências declaradas são compatíveis.

## Consequências

Migrar para Prisma 8 e TypeScript 7 vira tarefa futura. As faixas declaradas foram conferidas; a instalação em si ainda não.
