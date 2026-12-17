# ADR 0007: Agendamento

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17

## Contexto

O cron estável da Vercel no plano gratuito roda uma vez por dia. O Vercel Schedules e o Queues estão em beta. O Neon suspende quando parado.

## Problema

Lembretes precisam de horário; consultar o banco a cada poucos minutos consumiria a cota do Neon.

## Alternativas

- **Cron diário:** estável, só para limpeza.
- **Vercel Schedules (beta):** execução única, mas com janela de 15 minutos no gratuito e até 500 agendamentos dinâmicos por período.
- **Cloudflare Durable Objects:** alarme por plano, sem consultar o banco; mais um serviço para operar.
- **GitHub Actions:** pode atrasar ou descartar execuções.

## Decisão

Fases 01 e 02 usam só o cron diário. Para a Fase 03, a candidata é o alarme da Cloudflare, a confirmar com um experimento. O Schedules é reavaliado se sair do beta.

## Justificativa

Adiar evita contratar uma peça antes da necessidade. O alarme chama a API no momento certo e não mantém o Neon acordado.

## Consequências

Nenhuma promessa de precisão de lembrete antes do experimento.
