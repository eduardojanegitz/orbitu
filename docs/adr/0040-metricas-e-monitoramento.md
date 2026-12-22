# ADR 0040: Métricas e monitoramento

- **Status:** Aceita em 21/12/2026
- **Data:** 2026-12-21
- **Complementa:** [plano da Fase 05](../planos/fase-05.md), [ADR 0027](0027-notificacoes.md), [ADR 0032](0032-planeta-e-conquistas.md) e [ADR 0036](0036-papeis-e-entrada-do-painel.md)

## Contexto

A 5.5 dá ao painel números de uso, a saúde das integrações e o consumo dos planos gratuitos, sem apontar para ninguém e sem nada que venha de votos. Até aqui, falhas de notificação, e-mails enviados, avisos ao vivo e erros da API só apareciam no log da Vercel, que some em poucos dias. As seis decisões foram aprovadas em 21/12/2026.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Números | Contas criadas, órbitas criadas, convites aceitos, órbitas encerradas, matches, mensagens escritas, universos da órbita criados e denúncias abertas, por semana, nas 8 últimas semanas fechadas. Contas e órbitas ativas de agora | Por dia: com poucas pessoas, "1 match ontem" quase diz quem foi |
| Números pequenos | De 0 a 9 aparece "menos de 10", zero incluído. A semana em andamento fica de fora, sem janela móvel, para ninguém achar um caso pela diferença entre dois totais. Os totais de agora vão em dezenas | Mostrar zero e a semana atual |
| O que se perdia | Tabela `usage_count`: um contador por dia de São Paulo e por tipo (notificação enviada ou falha, e-mail enviado ou falha, aviso ao vivo publicado ou falho, erro da API, tentativa recusada pelo limite). Sem pessoa, órbita, aparelho ou endereço. Guarda 90 dias; contar nunca derruba um envio | Sem tabela: o painel ficaria cego para notificações, e-mails e erros |
| Saúde | Um cartão por serviço, com estado e última falha: TMDB pelas sincronizações, Ably pelos avisos parados há mais de 5 minutos, notificações e e-mail pelos contadores, lembretes pela configuração do agendador, erros da API e recusas por limite. Envios bem-sucedidos com "menos de 10"; falhas inteiras | Só números, sem estado |
| Consumo | Banco contra os 0,5 GB do Neon (1 GB desde o [ADR 0044](0044-navegadores-acessibilidade-e-carga.md)), avisos do mês contra os 6 milhões do Ably (cada aviso conta até 3 mensagens) e e-mails do dia e do mês contra 100 e 3.000 do Resend, em dezenas de por cento, em atenção a partir de 80%. O resto fica como "confira no painel do serviço" | Ler as APIs do Neon e da Vercel: mais chaves e mais segredos |
| Conquistas | Lista só de leitura, com o critério e quantas pessoas têm cada uma, também com "menos de 10" | Deixar para depois |

## Detalhes

- Quem vê: os quatro papéis, pela permissão `metrics`. Ver não é registrado na auditoria, como as outras leituras de números do painel.
- Limites de tentativa: a chave é cifrada e não diz qual limite era, então o painel mostra recusas dos últimos 7 dias, e não "chaves bloqueadas agora". Recusar é o limite funcionando, e nunca vira alerta.
- Erro da API é contado depois da resposta. Nenhum contador guarda a mensagem do erro.
- O SQL das métricas não cita votos nem favoritos, e um teste de unidade confere isso.

## Consequências

- Uma gravação a mais por envio, aviso, erro ou recusa: pequena perto do consumo do Neon.
- Com poucas pessoas no teste fechado, quase tudo aparece como "menos de 10". É o esperado.
- Sentry ficou fora: os erros do navegador têm um registro próprio ([ADR 0045](0045-copias-recuperacao-e-operacao.md)).
