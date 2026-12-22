# ADR 0045: Cópias, recuperação e operação

- **Status:** Proposta em 22/12/2026
- **Data:** 2026-12-22
- **Complementa:** [plano da Fase 06](../planos/fase-06.md), [ADR 0011](0011-retencao.md), [ADR 0028](0028-lembretes.md) e [ADR 0040](0040-metricas-e-monitoramento.md)

## Contexto

A cópia já existia, mas dependia de alguém lembrar, e ninguém ficava sabendo se ela parasse. Erros que só acontecem no navegador não chegavam a nós. O plano da fase já tinha escolhido a tarefa diária no Windows e o registro próprio de erros, no lugar do Sentry previsto no blueprint.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Rotina | `npm run backup:daily` abre o Docker, cria a cópia e confere uma vez por semana | Conferir todo dia: mais tempo sem ganho claro |
| Tarefa do Windows | `backup:schedule` só mostra; com `--confirm`, cria. Sem privilégio, só com a pessoa conectada. Às 12h30, ou quando o computador ligar | Serviço do sistema: pediria senha ou administrador |
| Aviso de atraso | A rotina anota duas datas em `backup_mark`, no banco publicado. Saúde alerta com cópia de mais de 2 dias ou conferência de mais de 14 | E-mail: ainda não há envio |
| Falha ao anotar | Avisa, sem tratar a cópia como perdida | Falhar: a cópia existe |
| Recuperação | Restaurar encerra todas as sessões e apaga códigos pendentes | Manter: uma sessão encerrada depois da cópia voltaria a valer |
| Contas excluídas depois da cópia | Voltam, e o guia manda excluir de novo | Guardar uma lista de excluídos fora do banco: criaria um registro de quem quis sumir |
| Erros de tela | Contador por dia, tipo, tela sem ids e versão, em `screen_error`. Guarda 90 dias | Guardar a mensagem: ela pode repetir texto da pessoa |
| Quem conta | Rota aberta, sem cookie: até 20 por hora por endereço e 500 no total. Tipo, tela e versão desconhecidos viram valores fixos | Exigir login: a tela de entrada também falha |
| O que não conta | Queda de rede, tela fechada no meio e erro de extensão | Contar tudo: o ruído esconderia o defeito |
| Lembretes | Falha ao entregar um lembrete ao agendador passa a contar em Saúde | Só dizer que está configurado |

## Ensaio

Em 22/12/2026, com dados fictícios e tudo local: cópia pela mesma chamada que a tarefa faz, servidor PostgreSQL novo e vazio, restauração, migrations e app ligado nele.

| Passo | Tempo |
|---|---|
| Cópia, 24 MB | 4,2 s |
| Restauração | 6,3 s |
| Migrations | 2,3 s |
| App respondendo `ok` | menos de 1 s |

As contagens de contas, órbitas, votos e mensagens ficaram iguais, com zero sessões. Uma pessoa entrou e abriu a órbita, os matches, a conversa e os votos. Uma cópia anterior à última migration também foi restaurada e atualizada, em bancos vazios.

**Não ensaiado:** os passos nos painéis do Neon e da Vercel e a tarefa criada no Agendador do Windows.

## Consequências

- A cópia depende de o computador ligar e de alguém entrar nele. O alerta em Saúde é a rede de proteção, e só funciona se alguém olhar.
- Cópias vencidas só saem quando uma nova é criada. Parada a rotina, é preciso apagá-las à mão para cumprir os 14 dias.
- Perde-se até cerca de um dia. Reduzir isso pede plano pago no Neon ou uma rotina fora de casa.
- A chave `BETTER_AUTH_SECRET` passa a fazer parte do que se guarda: sem ela, a recuperação é incompleta.
- `SENTRY_DSN` saiu de `.env.example`.
