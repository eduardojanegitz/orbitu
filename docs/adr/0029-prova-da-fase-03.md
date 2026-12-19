# ADR 0029: Prova da Fase 03

- **Status:** Aceita em 19/12/2026
- **Data:** 2026-12-19
- **Complementa:** [ADR 0023](0023-prova-da-fase-02.md), [ADR 0026](0026-tempo-real.md), [ADR 0027](0027-notificacoes.md) e [ADR 0028](0028-lembretes.md)

## Contexto

A fase criou conversa, planos, avisos ao vivo, push e lembretes: mais caminhos por onde um voto poderia vazar, mais ações simultâneas e mais telas. Era preciso provar tudo junto, e não entrega por entrega.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Rotas de leitura na varredura | Encontradas sozinhas pelo código, como as telas | Lista manual: uma rota esquecida ficaria sem prova |
| Avisos ao vivo e push | Entram na comparação: ação secreta não pode emitir nenhum | Testar só em cada entrega |
| Resposta 429 | Faz a varredura falhar | Comparar o que vier: duas recusas iguais parecem sucesso |
| Concorrência | Uma tempestade que mistura voto, mensagem, plano, reação, leitura e fim, com conferência da conversa inteira | Um teste por par de ações: não acha combinação inesperada |
| Texto ampliado | O layout da órbita se adapta ao tamanho da letra, por container query em `em` | Só pela largura da tela: ignora quem aumenta a letra |
| Barra com letra muito grande | Vira duas colunas e deixa de ser fixa | Manter fixa: com o campo da conversa, cobriria boa parte da tela |

## Resultados

| Critério da fase | Prova |
|---|---|
| Nenhuma mensagem se perde ao reconectar | Três quedas do tempo real e uma da internet, com os dois escrevendo: as duas telas terminam iguais à lista do servidor, sem perda, repetição ou troca de ordem |
| Encerrar interrompe o tempo real na hora | Testes da entrega 3.3: nenhum aviso sai depois do fim. Na tempestade, nada é gravado depois do fim |
| Mudar um plano atualiza o lembrete | Testes da entrega 3.5: depois da mudança, só o horário novo avisa. O Worker é testado à parte, no computador |

- **Privacidade:** nenhuma diferença em telas, API, arquivo exportado, avisos e push depois das ações secretas.
- **Concorrência:** 10 rodadas de 240 ações, 5 delas com a órbita encerrada no meio. Conversa sem buraco nem repetição, um card por match. Com 32 ms de rede simulada, só respostas 200, 404 e 409.
- **Acessibilidade:** dez telas a 320 px, com texto a 200% e com o espaçamento da WCAG 1.4.12, mais a jornada inteira só pelo teclado, movimento reduzido e alto contraste.

## Defeitos encontrados e corrigidos

- **A varredura tinha um ponto cego.** A exportação aceita 10 pedidos por hora, e no meio do teste ela já respondia 429. Dali em diante, o teste comparava duas recusas, e não dois arquivos. Os resultados das Fases 02 e 03 sobre a exportação valiam, portanto, só até aquele ponto. Com o teste corrigido, nenhum vazamento apareceu.
- **Com texto ampliado:** rótulos da barra sobrepostos, barra por cima do campo da conversa, etiqueta do episódio sobre o título, emojis fora dos botões de reação e palavras quebradas na lista. O exame automático anterior não via nenhum deles.

## Consequências

- Não foram testados: push em celular real, Safari, Firefox, leitor de tela, o agendador no Cloudflare e a tempestade no Neon real.
- Com texto a 200%, o card do baralho mostra pouco texto de cada vez, e o restante é rolado dentro dele.
- A varredura compara conteúdo, não tempo de resposta, como já registrado no ADR 0023.
