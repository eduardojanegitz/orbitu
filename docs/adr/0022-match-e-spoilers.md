# ADR 0022: Match e spoilers

- **Status:** Proposta, aguardando aprovação
- **Data:** 2026-12-18
- **Complementa:** [ADR 0015](0015-treino-e-preferencias.md), [ADR 0019](0019-votos-e-matches.md) e [ADR 0021](0021-revisao-de-votos.md)

## Contexto

A entrega 2.5 mostra o match de verdade. Já estavam aprovadas a comemoração só para quem completa o par, também na reativação, e a opção de esconder sinopse e imagem, desligada por padrão.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Resposta perdida e voto repetido | Comemora mesmo com `isNew: false` | Ficar em silêncio, e a pessoa perderia o próprio match por falha de rede |
| Votos rápidos com dois matches | Uma comemoração por vez, em fila | Juntar as duas ou perder a segunda |
| Ordem da lista | Match mais novo primeiro, sem mostrar a hora | Ordem do catálogo, que esconderia o que é novo |
| Match inativo | Seção separada, em cinza: "Este match não está mais ativo." | Sumir com ele, o que apagaria o histórico da dupla |
| Detalhe, plano e filtro por estado | Ficam para a Fase 03 | Telas com botões sem função |
| Preferência de spoilers | Na conta. Se não for salva, a chave volta | Guardar no aparelho, como tema e movimento: outro aparelho mostraria o spoiler |
| Imagem oculta | Nem é pedida ao TMDB até a pessoa tocar em Mostrar | Baixar e cobrir |
| Títulos | Continuam visíveis, e a opção diz isso | Ocultar também, e não haveria como decidir o voto |

## Consequências

- A ordem da lista sugere qual match é mais recente, o que aproxima o momento do último like. É informação da dupla, mas a hora exata não sai do servidor.
- Quem não completou o par só descobre o match ao abrir a lista. Avisos chegam na Fase 03.
- Mostrar um item vale só enquanto a página estiver aberta.
