# ADR 0034: Sons e segredos

- **Status:** Aceita em 20/12/2026
- **Data:** 2026-12-20
- **Complementa:** [plano da Fase 04](../planos/fase-04.md), decisões 7 e 8

## Contexto

O plano aprovou sons gerados pelo navegador, duas chaves desligadas por padrão, o mesmo som para os três votos e três easter eggs sem prêmio. Faltava o timbre, escolhido entre três [estudos](../prototipos/sons/index.html): o A, "Caixinha".

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Origem | Notas geradas na hora pela Web Audio API, em `src/ui/sound.ts`. Sem arquivo, licença ou biblioteca | Arquivos gravados: custo, licença e download |
| Timbre | Sinos pequenos, com voto curto e baixo e comemoração só no match e na conquista | Fliperama e Espaço macio, ouvidos no estudo |
| Onde guarda | Duas colunas na conta, `sound` e `haptics`, falsas por padrão. Cada aparelho recebe uma cópia em cookie, como o movimento | Só no aparelho: a escolha se perderia ao trocar de celular |
| Ao entrar | `/continuar` sempre grava as duas no aparelho | Gravar só quando ligadas: o aparelho herdaria a escolha de outra conta |
| Votos | Uma só função, `cue('vote')`, que não recebe o voto. Mesmas notas e mesma vibração para Curtir, Talvez e Não curtir | Sons diferentes: quem está ao lado descobriria o voto |
| Quando toca | Só para quem agiu: voto, match confirmado pelo servidor, roleta e conquista | Tocar ao vivo quando a outra pessoa age: contaria quando ela está no app |
| Vibração | A chave aparece só onde o navegador vibra | Mostrar sempre: no Safari e no computador ela não faria nada |
| Movimento reduzido | Não silencia: som não é movimento | Silenciar junto: misturaria duas escolhas diferentes |
| Segredos | Planeta tonto depois de cinco toques; símbolo segurado na landing, ou Enter e espaço; estrela cadente ao tocar um planeta do céu | Prêmio ou conquista por encontrar: viraria obrigação |

## Consequências

- A comemoração do match vibrava sempre, sem pedir, desde a Fase 02. Agora ela só vibra com a chave ligada.
- Os mascotes dos estados vazios viraram botões, com nome próprio, como na landing.
- `tests/e2e/sound.spec.ts` registra as notas e as vibrações pedidas ao navegador e exige que os três votos produzam exatamente o mesmo. Desligado, nenhum contexto de áudio é criado.
- A migration `sound` só acrescenta as duas colunas, com valor falso.
