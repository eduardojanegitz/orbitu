# ADR 0035: Prova da Fase 04

- **Status:** Aceita em 21/12/2026
- **Data:** 2026-12-21
- **Complementa:** [ADR 0029](0029-prova-da-fase-03.md), [ADR 0033](0033-velocidade-e-carregamento.md) e [plano da Fase 04](../planos/fase-04.md)

## Contexto

A fase criou roleta, céu, planeta, conquistas, sons e segredos. Cada entrega já tinha seus testes. Faltava provar a fase inteira nas três frentes do plano (privacidade, desempenho em celular lento e acessibilidade) e definir como medir a meta de "responder em até 200 ms".

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| O que conta como responder | O primeiro quadro desenhado com um sinal do toque, em até 200 ms: esqueleto, giro no link ou mudança na tela. A tela completa é medida e registrada, sem meta | Tela completa em 200 ms: só a rede simulada já gasta 150 ms. Só o servidor: não mede o celular |
| Celular lento | Pixel 7 com processador 4 vezes mais lento, 150 ms a mais por ida e volta, 1,6 Mbit/s | Número de um aparelho real: muda de um aparelho para outro e não roda no CI |
| Quem mede | O próprio navegador marca o toque e o quadro desenhado | O relógio do teste, que confere a página só de tempos em tempos |
| Sinal na mudança de tela | Todo link que troca de tela mostra a órbita girando, no canto, sem mudar o desenho | Confiar só no esqueleto, que espera o código da página chegar |
| Conquista de outra órbita | Entra na varredura de privacidade | Confiar só nos testes da entrega 4.3 |

## Resultados

Medido três vezes, sempre com o mesmo resultado arredondado:

| Toque | Primeiro sinal | Tela pronta |
|---|---|---|
| Abrir a órbita | 15 ms | 0,26 s |
| Ir a Descobrir | 10 ms | 0,54 s |
| Votar | 35 ms | 35 ms |
| Ir a Nossos | 15 ms | 0,43 s |
| Abrir o céu | 11 ms | 0,66 a 0,78 s |
| Voltar à lista | 9 ms | 0,37 s |
| Abrir a roleta | 10 ms | 0,56 s |
| Girar | 14 ms | 3,4 s, a duração do giro |
| Ir a Você | 11 ms | 0,35 s |
| Abrir o planeta | 10 ms | 0,63 s |

| Critério | Prova |
|---|---|
| 4.1 O servidor sorteia e a animação só mostra | `tests/integration/surprise.test.ts` e `tests/e2e/surprise.spec.ts` |
| 4.1 Em 10 mil sorteios, todos têm a mesma chance | `tests/unit/surprise.test.ts` |
| 4.1 Com movimento reduzido, o resultado é o mesmo | `tests/e2e/surprise.spec.ts`, também só pelo teclado |
| 4.2 Uma estrela nova não muda as outras de lugar | `tests/unit/sky.test.ts`, em qualquer ordem de chegada |
| 4.2 Teclado e lista equivalente | `tests/e2e/sky.spec.ts` |
| 4.2 Nenhum número depende de voto | O resumo conta só matches ativos (`tests/unit/sky.test.ts`), e a varredura de privacidade inclui o céu |
| 4.3 Conquista não se repete nem se perde | `tests/integration/planet.test.ts` e, agora, a tempestade de `tests/integration/storm.test.ts` |
| 4.3 A outra pessoa não recebe nenhuma, nem pela API | Varredura de privacidade, com conquistas da mesma órbita e de outra |
| 4.4 Tudo desligado por padrão; os três votos têm o mesmo som | `tests/e2e/sound.spec.ts` |
| Meta de desempenho | `tests/e2e/speed.spec.ts` |
| Acessibilidade | `tests/e2e/accessibility.spec.ts`: céu, roleta, planeta e Preferências a 320 px, com texto a 200%, espaçamento, teclado e alto contraste |

- **Privacidade:** nenhuma diferença no que Lia recebe quando Téo vota, liga o som, coloca peças, gira a roleta ou ganha e usa uma conquista em outra órbita, com Mara. Isso vale para telas, API, arquivo exportado, avisos ao vivo e push.
- **Concorrência:** depois de 10 rodadas da tempestade, 5 delas com fim no meio, cada pessoa tem cada conquista uma vez, e no mínimo tudo o que o estado final da órbita daria.
- **Som sem rastro:** tocar um som ou um segredo não faz nenhum pedido ao servidor.

## Defeito encontrado e corrigido

- **Céu, roleta e planeta passavam da meta:** 271, 202 e 297 ms até o primeiro sinal, e Descobrir ficava perto do limite, com 179 ms. O esqueleto só aparece depois que o código da nova tela chega. Com a órbita girando em todos os links, o primeiro sinal caiu para 7 a 35 ms.

## Consequências

- O teste roda no CI, então uma tela nova que demore a reagir derruba a verificação.
- Não foram testados: celular real, Safari, Firefox, leitor de tela, o Neon real sob carga e o som num alto-falante de verdade.
- Céu e roleta já carregam só quando abertos: o Next separa o código por tela.
