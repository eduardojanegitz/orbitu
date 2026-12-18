# ADR 0018: Catálogo e sincronização com o TMDB

- **Status:** Proposta. Imagens direto do TMDB e renovação pelo cron aprovadas em 18/12/2026
- **Data:** 2026-12-18

## Contexto

A Fase 02 começa pelo universo Friends, com dados do TMDB. Os termos permitem uso não comercial, com atribuição e cache limitado.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Modelo | Universo e item com colunas tipadas; um tipo novo de universo acrescenta as suas | JSON livre, sem integridade |
| Idempotência | Único (fonte, id externo) e (universo, id externo); só grava o que mudou | Apagar e recriar, o que quebraria votos |
| Transação | Busca tudo, depois grava numa transação com trava por universo, sem chamada externa dentro | Gravar enquanto busca |
| Tradução | Português do Brasil, por episódio. Sem tradução, a coluna fica vazia e a tela mostra o original, avisando | Heurística sobre o título |
| Especiais | A temporada 0 fica de fora: não é parte da série | Incluir especiais |
| Episódio removido do TMDB | Continua no banco, porque votos podem apontar para ele | Apagar |
| Falhas | Cada execução fica em `catalog_sync`, com tipo do erro e status HTTP | Só log |
| Renovação | Comando manual (`npm run catalog:sync`) e o cron diário, quando a última passou de 30 dias | Só manual até a Fase 05 |
| Imagens | Direto de `image.tmdb.org`, sem cópia e sem referer | Repassar pelo servidor |

## Consequências

- O TMDB recebe o IP de quem vê uma imagem. A privacidade e os créditos dizem isso.
- A atribuição exigida está em `/creditos`, com o aviso de que o TMDB não endossa o Orbitu. O logotipo do TMDB fica para depois de baixado com aprovação.
- Uso comercial exigiria licença do TMDB.
- Sem `TMDB_API_TOKEN`, o app segue com o catálogo que já tem.
