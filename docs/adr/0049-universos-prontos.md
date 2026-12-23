# ADR 0049: Universos prontos

- **Status:** Decisões aceitas em 23/12/2026; a primeira entrega aguarda aprovação
- **Data:** 2026-12-23
- **Complementa:** [plano dos universos](../planos/universos.md), [ADR 0018](0018-catalogo.md), [ADR 0038](0038-catalogo-e-categorias.md) e [ADR 0039](0039-universos-da-orbita.md)

## Contexto

O catálogo só tinha séries por episódio e coleções de filmes, trazidas uma a uma pelo Editor. Quem não queria Friends precisava montar a própria lista. As seis decisões foram aprovadas em 23/12/2026.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Quais universos | Filmes, Séries para começar, Viagens, Comidas, Programas e Jogos. Livros fica para depois | Só Filmes e Viagens |
| Filmes | Um baralho só, com filtro de gênero | Um universo por gênero: o mesmo filme teria dois votos e dois matches |
| Fonte | Filmes e séries do TMDB. Os outros quatro escritos por nós e revisados pelo responsável, sem preço, horário nem endereço | Serviços externos: custo, contas novas e mais empresas na política de privacidade |
| Imagens sem TMDB | Desenhos no estilo do Orbitu, mostrados ao responsável antes de usar | Fotos: licença, armazenamento e crédito |
| Escolha | Tela "O que vamos descobrir?", com um card por universo. O seletor continua como atalho | Só o seletor: os temas novos ficariam escondidos |
| Ordem | Três entregas: escolha, Filmes e Séries; Viagens e Comidas; Programas e Jogos | Tudo de uma vez |

## Como ficou na primeira entrega

- Dois tipos novos de universo, `MOVIE_PICKS` e `SERIES_PICKS`: cada item é um filme ou uma série inteira. Só existe um de cada, adicionado por um botão do painel e, como os outros, nasce oculto.
- **Seleção:** os mais avaliados no TMDB, em páginas de 20. São 260 filmes do mundo e 40 brasileiros, 80 séries do mundo e 20 brasileiras. Sem a parte brasileira garantida, quase nada nacional entraria. Notícias e entrevistas ficam de fora.
- **Renovação:** quem já está na lista continua, mesmo fora dos mais conhecidos, porque pode ter votos, e também é renovado. Os novos entram até o limite de 500. Título retirado do TMDB é pulado, sem travar os outros.
- **Gêneros:** `item.tags` guarda nomes nossos (`catalog/tags.ts`), traduzidos na tela. O filtro só mostra gênero com 5 itens ou mais. O endereço usa `?filtro=`, e a API recusa um nome que não exista.
- **Título igual nos dois idiomas:** numa lista pronta, com sinopse em português, vale como traduzido. Shrek se chama Shrek.
- **Escolha:** sem universo lembrado e com mais de um para escolher, Descobrir mostra todos no lugar do baralho (`undecided`). A mesma tela fica em `/orbitas/[id]/explorar`, com o progresso só de quem olha, contado em `discovery/progress.ts`.
- **Etiqueta e frases:** `form` (episódio, filme, série ou item da órbita) sai do tipo do universo, e não mais da falta de temporada.

## Consequências

- Uma migration só de acréscimo: dois valores no tipo e uma coluna com padrão vazio. Ela vai antes do código.
- Quem já votava em Friends sem nunca ter usado o seletor vê a tela de escolha uma vez. Os votos continuam lá.
- A lista vem de popularidade mundial: tem muita saga de super-herói e alguns títulos para adultos, como Cinquenta Tons de Cinza. O app é para maiores de 18 anos, mas não há, hoje, como tirar um título só.
- O céu continua só para séries por episódio, e a roleta filtra só por temporada.
- Medido no computador do responsável, com o TMDB real: 20 segundos para os 300 filmes e 5 para as 100 séries. O limite da Vercel é 60.
