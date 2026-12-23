# ADR 0050: Tela da órbita e regra dos links

- **Status:** Aceito em 23/12/2026; ainda não publicado
- **Data:** 2026-12-23
- **Complementa:** [ADR 0049](0049-universos-prontos.md) e a [prancha com as três direções](../prototipos/orbita/index.html)

## Contexto

A tela da órbita tinha cinco links grifados iguais, empilhados. Dois repetiam o menu, e nenhum dizia o que havia do outro lado. O responsável apontou que as pessoas ficavam perdidas, e que o mesmo acontecia no site inteiro: eram cerca de 50 links assim.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Tela da órbita | **Painel:** o universo em que a pessoa está, com o progresso dela, o próximo plano e os matches da dupla | Direta: pouca coisa para contar. Estante: repete a tela de escolha e cresce a cada universo |
| Encerrar, bloquear e denunciar | Em "Ajustes da órbita", a um toque, com uma frase sobre o que cada um faz | Na própria tela: três ações sérias ao lado do que se usa todo dia |
| Links | A regra abaixo, no site inteiro | Só arrumar a tela da órbita |

## A regra

| Para | Usa |
|---|---|
| A ação principal, uma por tela | Botão cheio, `buttonClass('primary')` |
| Outra ação da mesma tela | Botão de contorno, `buttonClass()`; com menos peso, `buttonClass('quiet')` |
| Ir para outro lugar | `GoLink`: ícone ou capa, nome, o que há lá e uma seta |
| Voltar | `BackLink`: seta e nome, no alto da tela |
| Link no meio de uma frase, e rodapé | Grifado |
| O que já está no menu | Não se repete |

`BackLink` e `GoLink` ficam em `src/ui/links.tsx`. O teste `orbit-home.spec.ts` recusa link grifado fora de parágrafo nas telas principais.

## Como ficou

- **Progresso:** só de quem olha, por `getProgress`, e a tela diz "Só você vê isto". Matches e planos são dos dois, como em Nossos.
- **Matches:** o número é de todos os universos, e embaixo vai quantos são do universo aberto, porque é ele que Nossos mostra.
- **Próximo plano:** o primeiro que ainda não passou, de qualquer universo (`nextPlan`).
- **Descobrir:** o nome do universo, no alto, é um botão que abre a tela de escolha, no lugar do seletor. Talvez e Meus votos viraram botões. Os universos da órbita ficam dentro da tela de escolha.
- **Botão discreto:** `btn-quiet` deixou de ser grifado e ganhou um contorno suave.

## Consequências

- Trocar de universo em Descobrir passa por uma tela, e não por uma lista. Em Nossos, Talvez, Meus votos, céu e roleta, o seletor continua.
- Chegar aos universos da órbita leva um toque a mais.
