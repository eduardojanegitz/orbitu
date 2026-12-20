# ADR 0033: Velocidade e carregamento

- **Status:** Aceita em 20/12/2026
- **Data:** 2026-12-20
- **Complementa:** [ADR 0023](0023-prova-da-fase-02.md)

## Contexto

No teste fechado, cada toque demorava a responder. O servidor da Vercel rodava em Washington (`iad1`, a região padrão) e o banco fica em São Paulo. Cada tela faz várias consultas em fila, e cada uma atravessava essa distância. Além disso, nada mudava na tela até a resposta inteira chegar. O ADR 0023 já pedia servidor e banco na mesma região, mas isso não tinha sido configurado.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Região | `regions: ["gru1"]` em `vercel.json`: São Paulo, ao lado do banco, sem custo no plano atual | Levar o banco para Washington: afastaria os dados e exigiria migração |
| Consultas | Pessoa e formas de entrar juntas; universo e temporadas juntos; a órbita é lida uma vez por pedido | Guardar a sessão em cookie: uma sessão encerrada continuaria valendo por um tempo |
| Carregamento | Um contorno da tela de destino (`src/ui/page-skeleton.tsx`), por `loading.tsx`, que o navegador recebe adiantado | Um giro único no centro: não diz o que está vindo |
| Porta de entrada | A moldura confere a pessoa e a participação antes do contorno. Sem sessão ainda é 307, e órbita de outra pessoa ainda é 404 | Contorno acima da moldura da órbita: a resposta viraria 200 |
| Lista de órbitas | Um giro na linha tocada, sem adiantar nada | Adiantar o topo da órbita: ficaria velho se o convite fosse aceito nesse meio-tempo |
| Filtros | A escolha aparece na hora, com um giro ao lado | Esconder a lista atual: a pessoa perderia o lugar |

## Medição

Build de produção nesta máquina, celular simulado, mediana de três toques, com 120 ms de rede até o banco.

| Troca de tela | Primeiro sinal antes | Depois | Tela pronta antes | Depois |
|---|---|---|---|---|
| Órbita para Descobrir | 1.235 ms | 27 ms | 1.235 ms | 1.098 ms |
| Conversa para Você | 697 ms | 30 ms | 697 ms | 558 ms |
| Você para Seu planeta | 819 ms | 30 ms | 819 ms | 703 ms |

Com 2 ms de rede, como na mesma região, as mesmas telas ficam prontas em cerca de 330 ms.

## Consequências

- O React mantém um contorno por pelo menos 300 ms, para a tela não piscar. Uma tela que ficaria pronta em 130 ms aparece em cerca de 330 ms.
- Dentro de uma órbita, um match inexistente mostra a tela de não encontrado com resposta 200, porque o contorno já foi enviado. Sem match e inexistente continuam iguais.
- O banco gratuito dorme depois de um tempo sem uso. O primeiro toque depois disso ainda demora mais.
- `tests/e2e/loading.spec.ts` segura a resposta e exige o contorno em até um segundo.
- O conteúdo passou a ligar depois da moldura. O toque antecipado agora espera pelo botão tocado, e não pela página. Para isso, `src/ui/early-tap.ts` lê uma marca interna do React, sem equivalente público; `privacy.spec.ts` acusa se ela mudar.
- A ordem de envio dos blocos varia. A prova de privacidade compara todos os dados enviados, com repetições, em qualquer ordem.
