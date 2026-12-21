# ADR 0038: Catálogo e categorias

- **Status:** Aceita em 21/12/2026
- **Data:** 2026-12-21
- **Complementa:** [plano da Fase 05](../planos/fase-05.md), [ADR 0018](0018-catalogo.md), [ADR 0032](0032-planeta-e-conquistas.md) e [ADR 0036](0036-papeis-e-entrada-do-painel.md)

## Contexto

Até a 5.2, o catálogo tinha um universo só, Friends, escrito no código. A 5.3 deixa o Editor trazer outros universos do TMDB pelo painel e cada pessoa escolher em qual está, sem misturar votos entre universos. As sete decisões foram aprovadas em 21/12/2026.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| O que é um universo | Uma série ou uma coleção de filmes do TMDB, com os filmes em ordem de lançamento. O Editor busca pelo nome e confere nome, ano e quantidade de itens antes de adicionar. Limite de 500 itens | Filmes soltos: cada um viraria um universo de um item só |
| Publicação | Universo novo nasce oculto. Publicar exige sincronização completa, itens e categoria, e o Editor pode ocultar de novo. Oculto sai do seletor, mas votos e matches dele continuam em Nossos. Universo com votos nunca é apagado | Publicar ao adicionar: um universo pela metade apareceria para todos |
| Categorias | Séries e Filmes vêm prontas. O Editor cria, renomeia e ordena; cada universo fica em uma. "Da órbita" chega na 5.4 | Várias categorias por universo: complica o seletor sem ganho agora |
| Universo lembrado | Cada pessoa lembra o próprio universo em cada órbita, em `orbit_member.universe_id` | Um universo da dupla: a tela de uma pessoa mudaria quando a outra trocasse, contando o que a outra explora |
| Onde o seletor aparece | Descobrir, Talvez, Meus votos e Nossos, com a roleta. Com um universo só, não aparece. O céu existe só para séries e, num universo de filmes, explica por quê. A conversa não muda | Seletor só em Descobrir: Nossos misturaria matches de universos diferentes |
| Sincronização | O cron diário renova no máximo um universo: um nunca sincronizado ou o mais antigo depois de 30 dias. No painel, "Sincronizar agora" e o histórico das últimas 10 | Renovar todos no cron: com vários universos, não cabe nos 60 segundos da Vercel gratuita |
| Volta completa | A conquista `universe` só vale em universos com pelo menos 20 itens. Temporada inteira continua só para séries | Valer em qualquer universo: uma coleção de 3 filmes daria a conquista em 3 votos |

## Consequências

- Permissão nova `catalog`, só do Editor. Toda ação passa por `audit`: adicionar, sincronizar, publicar, ocultar, mudar categoria, criar, renomear e mover categoria. Adicionar e sincronizar chamam o TMDB fora de transação e registram o resultado depois.
- Busca e adição pelo painel chamam o TMDB com o token do servidor. Nada do TMDB chega ao navegador além de nome, ano, quantidade de itens e o número do TMDB.
- Um id de série e um de coleção podem coincidir no TMDB; como a chave única é só o número, o segundo é recusado como "já está no catálogo". É raro e não estraga nada.
- Filme sem título traduzido fica com o título vazio e a tela mostra o original, como nos episódios.
- Duas migrations: `catalog` (estrutura) e `catalog_categories` (cria Séries e Filmes, põe os universos de série em Séries e publica os já sincronizados). Friends continua igual para quem usa.
- O servidor dos testes no navegador recebe `TMDB_API_TOKEN` vazio, para nunca chamar o TMDB real com o token do `.env` local.
- Não testado: busca e sincronização contra o TMDB real (os testes usam respostas fictícias) e o tempo de adicionar um universo de 500 itens na Vercel.
