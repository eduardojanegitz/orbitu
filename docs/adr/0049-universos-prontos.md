# ADR 0049: Universos prontos

- **Status:** Aceito em 23/12/2026; a primeira entrega está no ar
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

## Como ficou na segunda entrega

- **Fonte nova:** `ORBITU`, ao lado de `TMDB` e `ORBIT`, com os tipos `TRIPS` e `FOODS`. O conteúdo fica em `catalog/ready/*.json`, revisado pelo responsável em 23/12/2026, e entra no banco pelo mesmo caminho da sincronização, sem chamar ninguém de fora. Guardar no código, e não numa tela do painel, dá revisão e histórico; o custo é publicar uma versão para corrigir uma frase.
- **Mudou um texto?** Publicar o código não basta: o Editor toca em "Sincronizar agora". O `id` do item nunca muda, porque pode ter votos. Item tirado do arquivo continua no banco pelo mesmo motivo.
- **Filtros:** destino (Brasil, Mundo) e jeito (Pedir, Sair, Cozinhar juntos). Uma comida pode ter mais de um jeito.
- **Spoilers:** lugar e comida nunca ficam escondidos, mesmo para quem esconde spoilers (`canSpoil`).
- **Frases:** "Marcar quando ver" virou "Combinar quando" em todos os universos, com "Quando vai ser?" no plano. Pelo mesmo motivo mudaram "Vocês viram?" (agora "Deu certo?"), "Vocês já viram." ("Vocês já realizaram.") e "Topa ver?" ("Topa?").
- **Capas:** dez das 16 aprovadas entraram. As de Programas e Jogos entram com a terceira entrega.

## Como ficou na terceira entrega

- **Tipos novos:** `OUTINGS` (60 programas) e `GAMES` (40 jogos), escritos por nós e aprovados pelo responsável em 23/12/2026. Todos os jogos foram escolhidos por funcionarem com duas pessoas.
- **Filtros:** programa em casa, na rua ou de graça, e jogo de mesa ou de tela. "De graça" soma-se aos outros dois. O rótulo dos dois é "Tipo".
- **Marcas:** a lista cita jogos só pelo nome, sem imagem nem logotipo. A ressalva dos Créditos passou a falar de séries, filmes e jogos.
- **Capas:** as seis que faltavam das 16 aprovadas.
- **Spoilers:** tudo o que escrevemos fica sempre à vista.

## Consequências

- A terceira entrega tem uma migration só de acréscimo: dois valores no tipo.

- A segunda entrega tem uma migration só de acréscimo: um valor na fonte e dois no tipo.

- Uma migration só de acréscimo: dois valores no tipo e uma coluna com padrão vazio. Ela vai antes do código.
- Quem já votava em Friends sem nunca ter usado o seletor vê a tela de escolha uma vez. Os votos continuam lá.
- A lista vem de popularidade mundial: tem muita saga de super-herói e alguns títulos para adultos, como Cinquenta Tons de Cinza. O app é para maiores de 18 anos, mas não há, hoje, como tirar um título só.
- O céu continua só para séries por episódio, e a roleta filtra só por temporada.
- Medido no computador do responsável, com o TMDB real: 20 segundos para os 300 filmes e 5 para as 100 séries. O limite da Vercel é 60.
