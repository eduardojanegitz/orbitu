# Plano: universos prontos

Aprovado em 23/12/2026 ([ADR 0049](../adr/0049-universos-prontos.md)). Não faz parte da Fase 06 e não bloqueia a [abertura](lancamento.md).

| Entrega | Conteúdo | Estado |
|---|---|---|
| 1 | Tela de escolha, Filmes e Séries para começar | No ar desde 23/12/2026 |
| 2 | Desenhos novos, Viagens e Comidas | No ar desde 23/12/2026. [Desenhos](../prototipos/universos/index.html) e [conteúdo](universos-conteudo.md) aprovados em 23/12/2026 |
| 3 | Programas e Jogos | No ar desde 23/12/2026, falta publicar as listas no painel. [Conteúdo](universos-conteudo-2.md) aprovado em 23/12/2026 |

## Para colocar a entrega 1 no ar

1. Aplicar a migration `20261223150000_picks` no banco do site.
2. Enviar o código à `main`, com um "sim" próprio.
3. No painel, em Catálogo, tocar em "Adicionar Filmes" e em "Adicionar Séries para começar". Cada um leva até um minuto.
4. Em cada universo, escolher a categoria e publicar. Até lá, ninguém vê diferença.
5. Página inicial com Filmes e Séries como "Disponível". No ar desde 23/12/2026.

## Para colocar a entrega 2 no ar

1. Aplicar a migration `20261223200000_ready` no banco do site.
2. Enviar o código à `main`, com um "sim" próprio.
3. No painel, em Catálogo, tocar em "Adicionar Viagens" e em "Adicionar Comidas".
4. Em cada um, salvar a categoria e publicar. Adicionar sozinho deixa a lista oculta.
5. Página inicial com Viagens e Comidas como "Disponível".

## Para colocar a entrega 3 no ar

1. Aplicar a migration `20261223230000_outings_games` no banco do site.
2. Enviar o código à `main`, com um "sim" próprio.
3. No painel, em Catálogo, tocar em "Adicionar Programas" e em "Adicionar Jogos".
4. Em cada um, salvar a categoria e publicar. Adicionar sozinho deixa a lista oculta.
5. Página inicial com Programas e Jogos como "Disponível", com outro "sim".
