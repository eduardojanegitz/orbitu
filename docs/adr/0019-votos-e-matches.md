# ADR 0019: Regras do voto e do match no servidor

- **Status:** Aceita em 18/12/2026
- **Data:** 2026-12-18
- **Complementa:** [ADR 0003](0003-trava-por-orbita.md) e [ADR 0004](0004-outbox-e-ably-como-aviso.md)

## Contexto

A entrega 2.2 cria voto, match e aviso. As regras de produto já estavam aprovadas; faltavam escolhas que afetam privacidade e erros de rede.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Data do voto | Não é guardada. Só o valor atual | Guardar a hora, um dado sensível que o produto não usa |
| Resposta ao voto | Só fala do match. Sem match, é idêntica em todos os casos | Dizer que o voto "está esperando", o que insinua o estado da outra pessoa |
| Desfazer um match | O servidor recusa até a pessoa confirmar (`MATCH_WOULD_END`) | Confirmar só na tela, que pode estar desatualizada |
| Repetição do mesmo like | Devolve o mesmo match com `isNew: false` | Devolver vazio, e a pessoa perderia o resultado se a rede falhasse |
| Autoria | Match e aviso não registram quem completou ou desfez | Guardar para auditoria, o que criaria o dado que prometemos não mostrar |
| Convidar de novo com votos | O servidor recusa até a pessoa escolher manter ou apagar (`VOTES_CHOICE_NEEDED`) | Decidir por ela |
| Avisos | Apagados em 7 dias, mesmo sem publicação: quem reconecta busca o estado atual | Guardar até publicar |
| Só `discovery` lê votos | Regra de lint, pela tabela ou pela relação | Só convenção |

## Verificação

Com Prisma e PostgreSQL local, 500 pares de likes simultâneos geraram 500 matches e 500 avisos. Retirando a trava de propósito, sobraram 104 de 500, e o teste acusou. Outras 1.500 mudanças aleatórias, 16 por vez, terminaram sem incoerência.

## Consequências

- Se a resposta se perder, a nova tentativa traz `isNew: false`. A 2.5 decide como mostrar o match nesse caso.
- A lista de Talvez não pode ser ordenada por data. Segue a ordem do baralho ou do catálogo.
- A regra de lint não enxerga SQL escrito à mão: revisar em cada entrega.
- Repetido no Neon na 2.6, com 200 de 200 ([ADR 0023](0023-prova-da-fase-02.md)).
