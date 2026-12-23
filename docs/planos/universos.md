# Plano: universos prontos

Aprovado em 23/12/2026 ([ADR 0049](../adr/0049-universos-prontos.md)). Não faz parte da Fase 06 e não bloqueia a [abertura](lancamento.md).

| Entrega | Conteúdo | Estado |
|---|---|---|
| 1 | Tela de escolha, Filmes e Séries para começar | No ar desde 23/12/2026 |
| 2 | Desenhos novos, Viagens e Comidas | [Desenhos](../prototipos/universos/index.html) aprovados em 23/12/2026; [conteúdo](universos-conteudo.md) em revisão |
| 3 | Programas e Jogos | A fazer |

## Para colocar a entrega 1 no ar

1. Aplicar a migration `20261223150000_picks` no banco do site.
2. Enviar o código à `main`, com um "sim" próprio.
3. No painel, em Catálogo, tocar em "Adicionar Filmes" e em "Adicionar Séries para começar". Cada um leva até um minuto.
4. Em cada universo, escolher a categoria e publicar. Até lá, ninguém vê diferença.
5. Página inicial com Filmes e Séries como "Disponível". No ar desde 23/12/2026.

## Para a entrega 2

- Mostrar os desenhos ao responsável antes de usar.
- Trocar "Marcar quando ver" por uma frase que sirva para viagem e comida.
- Dar a Viagens, Comidas, Programas e Jogos os próprios filtros em `catalog/tags.ts`.
