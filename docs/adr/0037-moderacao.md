# ADR 0037: Moderação

- **Status:** Aceita em 21/12/2026
- **Data:** 2026-12-21
- **Complementa:** [plano da Fase 05](../planos/fase-05.md), [ADR 0017](0017-exclusao-de-conta.md) e [ADR 0036](0036-papeis-e-entrada-do-painel.md)

## Contexto

No teste fechado, denúncias eram lidas no terminal, com `npm run moderation`, sem registro de quem leu. Antes do público, a moderação precisa de uma tela, e ler a conversa de alguém precisa de motivo e registro (blueprint, seção 21). As seis decisões foram aprovadas em 21/12/2026.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Fila | Cada denúncia fica aberta ou resolvida, com uma decisão de nome fixo: sem ação, conta suspensa, órbita encerrada ou bloqueio desfeito. As abertas vêm primeiro, da mais antiga. Motivo e relato aparecem sem pedir justificativa: foram escritos para a moderação | Lista sem estado: ninguém saberia o que já foi atendido |
| Trechos | Cada leitura pede um motivo, registrado antes de devolver os trechos. Eles chegam só na resposta desse pedido, sem cache, e nunca no HTML da página | Motivo válido por 12 horas: a leitura seguinte não teria razão própria |
| Suspender | Encerra as sessões, fecha os convites e recusa sessão nova, por senha ou Google, com "Esta conta está suspensa." A pessoa recebe um e-mail. As órbitas continuam iguais para a outra pessoa. Quem tem papel não é suspenso pela Moderação | Encerrar as órbitas: as outras pessoas deduziriam a suspensão |
| Encerrar órbita | Só a da denúncia. Os dois veem o fim comum, sem motivo, e por 30 dias ainda exportam, denunciam e bloqueiam | Aviso de "encerrada pela moderação": exporia quem denunciou |
| Ver conta | Nome, e-mail, criação, última entrada, situação e sessões abertas. A Moderação só alcança quem está numa denúncia; a Administração, qualquer conta, buscada pelo e-mail no corpo do pedido, nunca no endereço. Abrir a conta fica no registro | Mostrar órbitas e preferências: nada disso ajuda a moderar |
| Terminal | Sai a leitura de denúncias. `unblock` e `logout` ficam como reserva, com motivo e registro sem autor | Manter tudo: os trechos seriam lidos sem registro |

## Consequências

- Uma denúncia resolvida sai 180 dias depois, na limpeza diária, como o ADR 0017 previa. Aberta nunca sai sozinha.
- **Atualizado em 22/12/2026 pelo [ADR 0047](0047-privacidade-termos-e-idade.md).** O e-mail de suspensão não tinha canal de contestação: dependia de domínio e endereço de contato. Quem está suspenso também não consegue exportar nem excluir a conta sozinho; o pedido chega pelo mesmo canal, quando existir.
- `src/modules/orbits/moderation.ts` e `src/modules/identity/suspension.ts` fazem as mudanças nas próprias tabelas; `src/modules/staff/moderation.ts` confere o alcance e registra.
- Não testado: a recusa ao entrar pelo Google real (o teste cobre a recusa por senha e o código da biblioteca leva o mesmo erro à tela de entrada) e o e-mail chegando pela Resend.
