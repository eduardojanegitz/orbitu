# ADR 0017: Exclusão de conta, exportação e limpeza

- **Status:** Aceita em 18/12/2026
- **Data:** 2026-12-18
- **Complementa:** [ADR 0011](0011-retencao.md)

## Contexto

O banco recusava excluir quem tinha órbitas, bloqueios ou denúncias. Faltava decidir o destino de cada linha.

## Alternativas para denúncias

- **Guardar a denúncia recebida, com nome e e-mail:** preserva prova de abuso por 180 dias.
- **Apagar tudo:** mais privado, mas quem é denunciado apaga a acusação saindo do app.

## Decisão

Guardar, aprovada pelo responsável em 18/12/2026.

| Dado de quem exclui a conta | Destino |
|---|---|
| Conta, sessões, senha, segundo fator | Apagados na hora |
| Órbitas | Encerradas. Quem ficou ainda exporta por 30 dias; órbita sem ninguém sai na hora |
| Bloqueios feitos e recebidos | Apagados. Conta nova precisa ser bloqueada de novo |
| Denúncias feitas | Ficam, sem o autor |
| Denúncias recebidas | Ficam com nome e e-mail da pessoa, até 180 dias após a análise |

- A confirmação pede a senha. Sem senha, vale ter entrado com o Google há até 10 minutos.
- A outra pessoa não é avisada. Um e-mail confirma a exclusão para quem saiu.
- A exportação é um JSON com conta, sessões, órbitas (inclusive encerradas há menos de 30 dias) e os bloqueios e denúncias que a pessoa fez. Nunca traz o que a outra pessoa fez nem segredos.
- Um cron diário (`vercel.json`, protegido por `CRON_SECRET`) apaga órbitas encerradas e convites fechados ou vencidos há mais de 30 dias, sessões e verificações vencidas e contadores de limite.

## Consequências

- Denúncias só saem 180 dias após a análise, e a ferramenta de análise ainda não existe: precisa chegar antes de usuários reais.
- A política de privacidade e a consulta jurídica precisam cobrir a guarda de nome e e-mail em denúncias.
- A Fase 02 acrescenta os votos da própria pessoa à exportação e os apaga na exclusão.
- O cron só roda depois de configurado na Vercel, com aprovação.
