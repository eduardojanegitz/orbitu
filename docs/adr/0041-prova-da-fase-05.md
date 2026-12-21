# ADR 0041: Prova da Fase 05

- **Status:** Aceita em 21/12/2026
- **Data:** 2026-12-21
- **Complementa:** [plano da Fase 05](../planos/fase-05.md), [ADR 0035](0035-prova-da-fase-04.md) e ADRs [0036](0036-papeis-e-entrada-do-painel.md) a [0040](0040-metricas-e-monitoramento.md)

## Contexto

A fase criou o painel, a moderação, o catálogo pelo painel, os universos da órbita e as métricas. Cada entrega já tinha seus testes. Faltava provar a fase inteira: o painel não enxerga o que é privado, cada papel só abre o que pode, toda ação fica registrada, e o celular lento continua respondendo. As cinco decisões foram aprovadas em 21/12/2026.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| O painel e o privado | Uma dupla deixa marcas em conversa, universo da órbita, itens e votos, com um match. Quem tem os quatro papéis abre todas as telas do painel, encontradas pelo código, e nenhuma marca, id de universo ou de item da órbita aparece no que o navegador recebe. A exceção são os trechos da denúncia: só com motivo, e registrados | Confiar nos testes de cada entrega |
| Matriz de papéis | Um teste lê as permissões do código e cruza cada papel com cada tela e rota. Sem a permissão, 404 e uma recusa registrada, uma só; com ela, nenhuma recusa. Tela ou rota nova entra sozinha | Lista escrita à mão |
| Toda ação registrada | Toda rota do painel, menos a porta, passa por `staffRoute` com uma permissão que existe. Cada ação bem-sucedida tem um teste que confere o registro (tabela abaixo) | Chamar cada rota com dados inventados: frágil |
| Celular lento | A régua de 200 ms passa a incluir Universos da órbita, abrir um universo, adicionar item e trocar de universo no seletor. O painel é medido e registrado, sem meta | Meta de 200 ms também no painel, usado no computador |
| Site de verdade | Um roteiro curto, feito por você no celular, abaixo | Encerrar a fase só com os testes locais |

## O que a prova encontrou e foi corrigido

- **Tela do painel sem permissão respondia 200.** Quem não tinha a permissão via a tela de "não encontrado", mas o código HTTP era 200, porque o esqueleto de carregamento começava a resposta antes da conferência. Agora cada seção tem um layout que confere a permissão antes do esqueleto (`guardSection`), e a recusa é 404 de verdade. Como layout e página rodam juntos, a recusa é anotada uma vez por pedido.
- **O link "Universos da órbita" não mostrava sinal.** Em celular lento, o primeiro sinal levava 372 ms. Os links de Talvez, Meus votos, Universos e os de volta nas telas de universo ganharam `LinkPending`.

## Resultados

Celular lento (Pixel 7, processador 4 vezes mais lento, 150 ms por ida e volta, 1,6 Mbit/s):

| Toque | Primeiro sinal | Tela pronta |
|---|---|---|
| Abrir a órbita | 14 ms | 0,26 s |
| Ir a Descobrir | 12 ms | 0,57 s |
| Votar | 40 ms | 40 ms |
| Ir a Nossos | 15 ms | 0,47 s |
| Abrir o céu | 12 ms | 0,79 s |
| Voltar à lista | 15 ms | 0,41 s |
| Abrir a roleta | 13 ms | 0,63 s |
| Girar | 15 ms | 3,5 s, a duração do giro |
| Ir a Você | 13 ms | 0,35 s |
| Abrir o planeta | 8 ms | 0,59 s |
| Abrir os universos | 22 ms | 0,72 s |
| Abrir um universo | 15 ms | 0,25 s |
| Adicionar um item | 29 ms | 29 ms |
| Voltar a Descobrir | 10 ms | 0,40 s |
| Trocar de universo | 18 ms | 0,64 s |

Painel, no mesmo celular, sem meta: Denúncias 13 ms e 0,98 s; Contas 18 ms e 0,42 s; Catálogo 10 ms e 3,7 s; Métricas 123 ms e 0,74 s; Saúde 12 ms e 0,38 s; Registro 10 ms e 0,42 s. O Catálogo é lento no banco de testes, que guarda dezenas de milhares de linhas de execuções anteriores; no site, com poucos universos, deve ser bem menor.

## Critérios da fase

| Critério | Prova |
|---|---|
| Universo de uma órbita é invisível às outras | `tests/integration/orbit-universes.test.ts` (rotas, baralho, painel) e `tests/integration/orbits.test.ts` (404 em toda rota de órbita, inclusive as aninhadas) |
| Administrador sem segundo fator não entra | `tests/integration/staff.test.ts` e `tests/e2e/admin.spec.ts` |
| Toda ação administrativa fica registrada | `tests/integration/panel-proof.test.ts` (recusas) e a tabela abaixo |
| Nenhum número chega a uma pessoa ou a um voto | `tests/integration/metrics.test.ts` e `tests/unit/metrics.test.ts` |
| O painel não lê votos, favoritos nem conversas | `tests/e2e/panel-proof.spec.ts` e `tests/unit/privacy.test.ts` |
| Privacidade entre as duas pessoas | `tests/e2e/privacy.spec.ts`, com escolha de universo e universos da órbita |
| Acessibilidade | `tests/e2e/accessibility.spec.ts`, com todas as telas novas |
| Celular lento | `tests/e2e/speed.spec.ts` |

| Ação registrada | Teste que confere o registro |
|---|---|
| `panel.enter`, `panel.denied` | `staff.test.ts`, `panel-proof.test.ts`, `panel-proof.spec.ts` |
| `role.grant`, `role.revoke` | `staff.test.ts`, `ops.test.ts` |
| `report.read`, `report.resolve`, `orbit.end` | `moderation.test.ts`, `panel-proof.spec.ts` |
| `account.view` | `panel-proof.spec.ts` |
| `account.logout`, `account.suspend`, `account.reactivate`, `block.remove` | `moderation.test.ts`, `ops.test.ts` |
| `account.password-link` | `ops.test.ts` |
| `catalog.add`, `catalog.publish`, `catalog.hide`, `catalog.category`, `category.create`, `category.rename`, `category.move` | `universes.test.ts` |
| `catalog.sync` | `catalog.test.ts` |

## Roteiro no site

Feito por você, no celular, com duas contas da lista do teste:

1. Na órbita, em Descobrir, abra "Universos da órbita", crie um universo e adicione um item.
2. Na outra conta, confira o card "criou o universo" na conversa e o universo no seletor de Descobrir.
3. Curtam o item nas duas contas: a comemoração diz "curtiram este item".
4. No painel, abra Métricas e Saúde.
5. Numa conta sem papel, abra `/admin`: a resposta é a página de "não encontrado".

Resultado: feito em 21/12/2026 no site, com duas contas da lista do teste. Os cinco passos deram o esperado.

## Consequências

- A Fase 05 foi encerrada em 21/12/2026, depois do roteiro no site.
- Seção nova do painel precisa de um `layout.tsx` com `guardSection`, além do `requireStaffPage` na página. A matriz de papéis acusa se faltar.
