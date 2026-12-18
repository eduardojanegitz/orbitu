# ADR 0023: Prova da Fase 02

- **Status:** Proposta, aguardando aprovação
- **Data:** 2026-12-18
- **Complementa:** [ADR 0003](0003-trava-por-orbita.md), [ADR 0012](0012-driver-do-banco.md) e [ADR 0019](0019-votos-e-matches.md)

## Contexto

A fase só termina com a varredura de privacidade e o teste de concorrência com Prisma e Neon. Faltava também medir o toque perdido em aparelho lento.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Varredura | Comparar, byte a byte, tudo o que uma pessoa recebe antes e depois de cada ação secreta da outra | Procurar palavras proibidas nas respostas: não vê contagem, ordem nem cabeçalho |
| Telas novas | Entram na varredura sozinhas, pela pasta `src/app` | Lista manual, que alguém esquece |
| Erro no log | O console de produção guarda só tipo, código e linhas do código | `errorFormat: 'minimal'` do Prisma: testado, e o valor da consulta continua no erro |
| Toque antes da hora | Guardar o último toque em botão e entregá-lo uma vez | Botões desligados até carregar: a tela parece quebrada justamente em aparelho lento |
| Espera por conexão em transação | 5 s, igual à do pool | 2 s, o padrão do Prisma: aperta quando o Neon acorda |
| Prova no Neon | Comando separado, com banco descartável, que recusa banco com contas reais | Dentro do `check`: gastaria a cota e exigiria senha no CI |

## Resultados

- **Privacidade:** nenhuma diferença em telas, API, cabeçalhos e arquivo exportado depois de sete tipos de ação secreta. Match desfeito por Talvez ou por Não curtir gera respostas idênticas.
- **Log:** com um erro forçado que carregava o voto, o log de produção não o mostrou. Antes da correção, o erro do Prisma continha o valor.
- **Toque perdido**, entre o botão aparecer e responder, em aparelho e rede simulados pelo Chromium:

| Aparelho | Primeira visita | Com cache |
|---|---|---|
| Computador | até 0,03 s | não medido |
| Celular mediano (CPU 4x mais lenta, 4G) | 0,8 s | não medido |
| Celular fraco (CPU 6x mais lenta, 4G lento) | 2,0 a 2,1 s | 0,5 s |

- **Concorrência com 33 ms de rede simulada:** 200 de 200 matches, sem duplicata; 300 mudanças aleatórias coerentes; um convite com 6 disputas teve um vencedor.
- **Neon, cenário planejado:** São Paulo, Postgres 17.12, conexão com pool, 6 ms de rede. As cinco provas passaram:

| Prova | Resultado |
|---|---|
| 200 pares de likes simultâneos | 200 matches, sem duplicata; voto com mediana de 81 ms e máximo de 163 ms |
| 300 mudanças, até 6 ao mesmo tempo | Coerentes; mediana de 248 ms e máximo de 301 ms |
| Convite disputado por 6 pessoas | Um vencedor |
| Voto e encerramento simultâneos | Nada gravado depois do fim |

- **Neon, primeira rodada:** Ohio, Postgres 18.7, 155 ms de rede a partir do Brasil. Região e versão diferentes das planejadas (São Paulo, Postgres 17).

| Prova | Resultado |
|---|---|
| 200 pares de likes simultâneos | 200 matches, sem duplicata; voto com mediana de 2,0 s |
| Convite disputado por 6 pessoas | Um vencedor |
| Voto e encerramento simultâneos | Nada gravado depois do fim |
| 300 mudanças, até 6 ao mesmo tempo | **Falhou:** uma transação passou do limite de 5 s |
| 150 mudanças, até 8 ao mesmo tempo, aceitando recusas (verificação avulsa) | 139 recusadas por tempo, 11 gravadas; votos, matches e avisos coerentes |

## Consequências

- Não foi medido o primeiro acesso depois de o Neon suspender o banco, após 5 minutos parado.
- A comparação não mede tempo de resposta. Dois votos no mesmo instante esperam um pelo outro, e essa espera de milissegundos é, em tese, um sinal.
- Cada voto faz várias idas ao banco. Com 33 ms de rede, um voto simultâneo levou 0,3 s na mediana. Com 155 ms, uma rajada na mesma órbita estoura o limite da transação: os votos são recusados, sem corromper nada. Na publicação, servidor e banco precisam ficar na mesma região.
- Sem a mensagem, um erro de produção exige o código e a linha para ser investigado.
