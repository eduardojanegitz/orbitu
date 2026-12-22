# ADR 0046: Domínio, e-mail e entrada

- **Status:** Aceita em 22/12/2026. Falta a prova com o domínio próprio
- **Data:** 2026-12-22
- **Complementa:** [plano da Fase 06](../planos/fase-06.md), [ADR 0008](0008-limites-de-tentativas.md), [ADR 0010](0010-idade.md) e [ADR 0013](0013-regras-da-conta.md)

## Contexto

Até aqui, só a lista de testes do Google impedia estranhos de entrar. Ligar o e-mail abriria o cadastro a qualquer pessoa, antes da consulta jurídica. A Resend gratuita envia 100 e-mails por dia e recusa o resto, sem fila, mas a tela diria "enviamos".

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Quem cria conta até o lançamento ✔ | Só quem abriu um convite que ainda vale. Vale para senha e Google, em `takeSpot` (`identity/entry.ts`) | Lista de e-mails: dados pessoais na configuração. Aberto com limite: abre antes da consulta jurídica |
| Prova do convite | O cookie que o servidor grava ao abrir o link, conferido no banco | Campo enviado pela página: qualquer um preencheria |
| Link vazado | Até 3 contas por convite em 7 dias | Sem limite: um link público abriria o site |
| Vagas ✔ | 30 por dia para todos e 30 só para convidados, que usam primeiro as deles. **Reduzidas a 5 e 5 pelo [ADR 0048](0048-prova-e-abertura.md)** | 50 sem reserva: um convidado poderia ficar de fora |
| Cota de e-mail ✔ | Links param em 80% do dia. O resto fica para avisos de segurança | Usar tudo em links: a senha trocada não geraria aviso |
| Sem vaga ou sem cota | A tela diz antes, e a resposta é igual com e sem conta | Recusar só cadastro novo: contaria quais e-mails existem |
| Virada do dia | Meia-noite UTC, 21h em Brasília, como a Resend. Saúde usa o mesmo relógio | Dia de São Paulo: a conta não bateria com a da Resend |
| Configuração vazia | Vale "só com convite", 5 vagas e 100 e-mails | Aberto por padrão: um esquecimento abriria o site |
| DNS e contato ✔ | Cloudflare gratuita, com `contato@` encaminhado e **sem** o proxy dela | Receber pela Resend: gasta a mesma cota |
| Endereço antigo ✔ | Em produção, página pedida em outro endereço vai para `APP_URL` | Dois endereços: a entrada só funciona em um |
| Tipo do redirecionamento | 307, temporário | 308: o navegador guardaria um erro de configuração para sempre |
| Remetente | Subdomínio próprio, sem rastreamento de abertura ou clique | Domínio principal: um problema de reputação atingiria o `contato@` |

## Consequências

- **Convidado também convida.** Quem entra pode criar órbitas e chamar outras pessoas, dentro das vagas do dia. Enquanto o Google estiver em modo de teste, a lista dele continua valendo por cima.
- Quem recebeu só o código, sem o link, não consegue criar conta no modo fechado. A tela explica.
- Um cadastro nunca confirmado também ocupa vaga. Alguém pode gastar as vagas do dia de propósito, até 10 por hora por endereço; a reserva protege os convidados.
- Pedidos no mesmo instante podem passar um pouco dos 80% da cota de links. A folga de 20% absorve.
- Com o proxy da Cloudflare ligado, todos chegariam com o endereço dela, e os limites por IP recusariam pessoas de verdade.
- Trocar de endereço encerra as sessões na prática: todos entram de novo, religam os avisos e reinstalam o app.
- A Resend guarda o conteúdo dos e-mails por 30 dias. Os links valem 1 hora ou 1 dia, e a política de privacidade cita o prazo.
- Abrir ao público é trocar `SIGNUP_MODE` para `open` e publicar de novo, depois da consulta jurídica.

**Não provado aqui:** envio real, chegada à caixa de entrada, DNS e Google com o domínio novo. Dependem da compra. O [roteiro](../planos/dominio.md) tem a prova de cada um.
