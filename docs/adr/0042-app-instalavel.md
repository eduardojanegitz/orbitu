# ADR 0042: App instalável

- **Status:** Aceita em 21/12/2026
- **Data:** 2026-12-21
- **Complementa:** [plano da Fase 06](../planos/fase-06.md), [ADR 0027](0027-notificacoes.md) e [ADR 0033](0033-velocidade-e-carregamento.md)

## Contexto

O Orbitu já podia ser instalado, mas não convidava ninguém, mostrava o erro do navegador sem internet e não dizia quando havia versão nova. O plano aprovou só uma tela "sem internet", sem guardar nada da dupla.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| O que fica no aparelho | A tela `/sem-internet`, o estilo e a letra. O service worker a pede sem cookies | Guardar episódios: a ordem e o que falta mostram o progresso de quem usou o celular |
| Endereço | Continua o da página pedida, e recarregar leva a ela | Desviar para `/sem-internet`: a pessoa perderia o lugar |
| Scripts do app | Saem da cópia guardada. Fica um só, que aplica o tema e tenta voltar | Manter: o app tentaria assumir uma página que não é a do endereço |
| Volta | Pergunta a versão ao servidor a cada 5 segundos, com a tela à vista | Confiar no aviso "online" do navegador: ele só diz que há uma rede |
| Quando registrar | Ao abrir qualquer tela de quem entrou | Só ao ativar os avisos, como antes |
| Velocidade | O pedido da página sai junto com o despertar do service worker (`navigationPreload`) | Esperar por ele a cada página |
| Convite | Na lista de órbitas, para quem já divide uma, em aparelho de toque. "Agora não" vale por um ano neste aparelho | Abrir sozinho ou insistir |
| Caminho fixo | Você, Instalar o app, também no computador | Só o convite |
| iPhone | Passo a passo, porque a Apple não oferece um botão | |
| Versão nova | Ao voltar para o app, no máximo a cada 5 minutos, compara a versão. Avisa e espera a pessoa | Recarregar sozinho: apagaria uma mensagem pela metade |
| Versão | O commit da Vercel, gravado no build. O repositório é público, então não revela nada | |

## Consequências

- Mudou a tela "sem internet"? Aumente o número de `CACHE` em `public/sw.js`. É o que faz os aparelhos guardarem a nova.
- Ela não pode ter botão nem mascote: os dois dependem de JavaScript.
- Votar, conversar e planejar continuam exigindo conexão. Nada fica em fila.
- O Ably anota no navegador (`localStorage`) o tipo de conexão que funcionou. Não há dado da dupla ali.
- Quem abrir o app pela primeira vez sem internet ainda vê o erro do navegador.

## O que falta provar

Os testes usam o service worker de verdade no Chromium. O pedido de instalação do navegador é um dublê, e o iPhone é imitado pelo nome do navegador. Faltam: instalar em um Android e em um iPhone reais, e o Safari sem internet.
