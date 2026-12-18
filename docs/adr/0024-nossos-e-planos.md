# ADR 0024: Nossos, planos e favoritos

- **Status:** Aceita em 18/12/2026
- **Data:** 2026-12-18
- **Complementa:** [ADR 0003](0003-trava-por-orbita.md), [ADR 0021](0021-revisao-de-votos.md), [ADR 0022](0022-match-e-spoilers.md) e [ADR 0023](0023-prova-da-fase-02.md)

## Contexto

O match precisa virar programa. O plano é dos dois: qualquer um cria, muda ou desmarca (regra 21), às vezes ao mesmo tempo e em fusos diferentes. Duas decisões já vieram aprovadas no [plano da fase](../planos/fase-03.md): retirar o like de um match com plano avisa antes, e o favorito é pessoal.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Mudança simultânea | Cada gravação troca a versão do plano. Quem salva sobre uma versão antiga recebe um aviso e vê o plano atual; o que digitou continua no formulário | Vale o último que salvar: a mudança da outra pessoa some sem aviso |
| Mesmo envio repetido | Salvar o mesmo dia e horário não é conflito | Avisar sempre: uma resposta perdida viraria erro |
| Hora | O banco guarda o instante e o fuso de quem marcou. Cada tela converte para o fuso do aparelho | Guardar a hora local: muda de sentido em outro fuso |
| Fuso de quem marcou | Nunca sai do servidor | Mostrar: diria onde a pessoa está |
| Virada do horário de verão | A hora que não existe é recusada; a que se repete vale a primeira | Ajustar em silêncio: a pessoa marcaria uma hora e veria outra |
| Limites | A partir de agora, até 2 anos | Aceitar passado: confunde com realizado |
| Horário que passou | A tela pergunta se vocês viram; nada muda sozinho | Marcar como realizado: afirmaria algo que o app não sabe |
| Realizado | Qualquer um marca e desfaz. Desfazer devolve o plano que havia | Exigir os dois: trava a lista por esquecimento |
| Match desfeito | O plano marcado cai, com segunda confirmação de quem vota; o realizado fica | Guardar o plano: ele reapareceria sem ninguém marcar |
| Favorito | Só de quem marca, sem data, em tabela à parte. Continua se o match for desfeito | Coluna no match: exigiria filtrar em cada leitura |
| Ordem de Nossos | Próximo plano, sem data, realizados e, por último, os inativos | Só pela ordem do match: o próximo programa se perde na lista |
| Filtros | No endereço. O estado pendente aparece como "Sem data" | "Pendente": parece que falta um voto |
| Endereço de um item sem match | A mesma tela de endereço inexistente | Dizer que ainda não é match: confirmaria algo sobre votos |
| Confirmação de mudança no plano | O estado muda na tela e é anunciado ao leitor de tela | Aviso flutuante: cobria os botões do plano por 8 s |
| Navegação | A barra aprovada, embaixo no celular e ao lado em tela larga, com a órbita no topo. O Chat entra na 3.2 | Mostrar o Chat desligado: botão sem função |

## Consequências

- O cabeçalho e a página agora são montados ao mesmo tempo, e o Next envia os blocos na ordem em que ficam prontos. A varredura de privacidade passou a comparar os blocos sem depender dessa ordem, com todo o conteúdo mantido.
- A outra pessoa só vê a mudança do plano ao abrir, recarregar ou voltar à tela. O aviso imediato vem na 3.3.
- O app ainda não avisa quem mudou o plano. Na 3.2, a mudança aparece na conversa.
- Depois de desfazer um realizado, o plano pode voltar com uma data passada; a tela então pergunta de novo.
- Em Você e na lista de órbitas, a órbita ativa não aparece no topo: essas telas valem para todas as órbitas.
- Em celular muito baixo, a pessoa pode precisar rolar para ver os botões de voto.
