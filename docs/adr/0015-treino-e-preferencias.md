# ADR 0015: Treino e preferências

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17
- **Complementa:** [ADR 0009](0009-animacao.md)

## Contexto

A entrega 1.4 traz o treino, o perfil e as preferências. As telas aprovadas deixaram em aberto onde cada escolha fica guardada e o que fazer com opções que ainda não têm efeito.

## Problema e decisão

| Problema | Decisão |
|---|---|
| A conta deveria lembrar quem já treinou? | Não. Conta nova vai ao treino uma vez, pelo endereço de chegada; depois, ele fica em Você. Nada do treino é gravado |
| Tema e movimento precisam valer antes da primeira pintura e em outros aparelhos | Um cookie vale no aparelho e a conta guarda uma cópia, aplicada ao entrar. Uma mudança chega aos outros aparelhos no próximo login |
| Movimento reduzido no app e no aparelho podem divergir | Vale quem pedir menos movimento |
| Esconder spoilers, sons e idioma ainda não mudam nada | Só aparecem em Preferências quando funcionarem: spoilers na Fase 02, sons na Fase 04 |
| O seletor de tema apareceria duas vezes | Com conta, ele fica só em Preferências. Sem conta, continua no cabeçalho |
| A tela de privacidade do treino previa o Planeta com um cofre | A marca proíbe mascote em privacidade. No lugar, dois envelopes lacrados |
| A seta para cima vota Talvez, mas também rola a página | Ela só vota com a página no topo |

## Alternativas

- **Motion, permitida pelo ADR 0009:** os gestos e as animações do navegador bastaram. Continua permitida se a votação real precisar.
- **Sincronizar preferências ao vivo entre aparelhos:** custo sem ganho percebido.

## Consequências

- `VoteStage` e `MatchCelebration` serão reaproveitados na Fase 02. Quem usa decide o que fazer com o voto.
- Quem fecha o navegador antes de terminar o treino não é levado a ele de novo; "Rever o treino" fica em Você.
