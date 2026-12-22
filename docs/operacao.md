# Guia de operação

Para quem opera o Orbitu: o que fazer todo dia, e o que fazer quando algo dá errado. As decisões estão no [ADR 0045](adr/0045-copias-recuperacao-e-operacao.md).

**Na emergência, vá direto:**

| O que houve | Seção |
|---|---|
| Apaguei dados por engano, ou o banco sumiu | [Recuperar o banco](#recuperar-o-banco) |
| O site quebrou depois de uma publicação | [Voltar a versão](#voltar-a-versão) |
| Uma chave ou senha vazou | [Trocar uma chave](#trocar-uma-chave) |
| Alguém viu dados que não devia | [Vazamento de dados](#vazamento-de-dados) |
| O site inteiro parou, sem publicação | [Site fora do ar](#site-fora-do-ar) |

## Preparar, uma vez

1. No `.env.beta`, na raiz do projeto e fora do Git, preencha:

   ```text
   BETA_DATABASE_URL_DIRECT=endereço do Neon sem -pooler
   BACKUP_DIR=pasta fora do projeto, de preferência em um disco criptografado
   BACKUP_PASSPHRASE=frase de 24 caracteres ou mais
   ```

2. Em um gerenciador de senhas, guarde `BACKUP_PASSPHRASE` e `BETTER_AUTH_SECRET`. **Sem a primeira, as cópias não abrem. Sem a segunda, quem usa segundo fator não entra e os convites abertos deixam de valer**, mesmo com o banco recuperado. A Vercel pode não mostrar de novo uma variável já salva.

3. Rode a rotina uma vez. Ela abre o Docker, cria a cópia e a confere:

   ```powershell
   npm run backup:daily
   ```

4. Crie a tarefa diária do Windows. Ela roda às 12h30 ou, se o computador estava desligado, quando ele ligar e você entrar:

   ```powershell
   npm run backup:schedule -- --confirm
   ```

   Se a pasta do projeto mudar de lugar, rode de novo. Para tirar, abra o Agendador de Tarefas do Windows e exclua "Orbitu - cópia diária".

## Rotina

| Quando | O quê |
|---|---|
| Todo dia | `/admin/denuncias` e `/admin/saude`. Em Saúde, "Atrasada" na cópia pede atenção no mesmo dia |
| Toda semana | Horas e tráfego no painel do Neon, e uso no da Vercel: o app não os enxerga |
| A cada publicação | `npm run site:check` e o CI do GitHub |
| A cada três meses | O ensaio de [recuperação](#recuperar-o-banco), em um banco novo, sem trocar o endereço na Vercel |

A cópia sai do Neon criptografada e fica 14 dias, prazo prometido na página de privacidade. A conferência, semanal, restaura a mais recente em um banco descartável, sem rede. `orbitu-rotina.log`, na pasta das cópias, guarda uma linha por dia. As cópias vencidas só são apagadas quando uma nova é criada: **se parar de fazer cópias, apague as antigas à mão**.

## Recuperar o banco

O que se perde: tudo o que aconteceu depois da última cópia, no máximo cerca de um dia com a rotina em dia.

**Antes, tente o caminho curto.** O Neon gratuito guarda 6 horas de histórico. Se o erro foi há menos que isso, use *Restore* no painel dele, para um minuto antes do problema. Não precisa dos passos abaixo.

1. **Pare as gravações.** Na Vercel, troque `DATABASE_URL` por um valor inválido e publique de novo a versão atual. O site sai do ar sem apagar nada.
2. **Crie um banco novo e vazio** no Neon, em São Paulo, com PostgreSQL 17. Não apague o antigo.
3. No `.env.beta`, ponha o endereço **sem** `-pooler` do banco novo em `RESTORE_DATABASE_URL`.
4. **Restaure.** O comando usa a cópia mais recente e recusa um banco que já tenha tabelas:

   ```powershell
   npm run backup:restore
   ```

5. **Aplique as migrations** que a cópia ainda não tinha. O endereço direto fica só neste terminal:

   ```powershell
   $env:DATABASE_URL_UNPOOLED = Read-Host "Endereço direto do banco novo"; npm run db:migrate; Remove-Item Env:DATABASE_URL_UNPOOLED
   ```

6. Na Vercel, ponha em `DATABASE_URL` o endereço **com** `-pooler` do banco novo e publique de novo. Confira que `BETTER_AUTH_SECRET` é o mesmo de antes.
7. **Confira:** `/api/health` responde `ok`; você entra; uma órbita sua mostra matches e conversa.
8. No `.env.beta`, troque `BETA_DATABASE_URL_DIRECT` pelo endereço novo, apague a linha `RESTORE_DATABASE_URL` e rode `npm run backup:daily`.
9. **Refaça o que a cópia não sabia**, a partir do que você lembra e das mensagens que recebeu:
   - contas excluídas depois da cópia **voltaram a existir**: exclua de novo;
   - bloqueios, suspensões e órbitas encerradas nesse intervalo;
   - senhas trocadas nesse intervalo voltaram à anterior: avise as pessoas para trocar de novo.
10. Avise as pessoas: o que se perdeu, e que precisam entrar de novo e religar os avisos no aparelho. A restauração encerra todas as sessões de propósito, para não reabrir uma que alguém tinha encerrado.
11. Só apague o banco antigo depois de alguns dias.

**Tempo medido** no ensaio de 22/12/2026, em banco local com 24 mil contas fictícias: 6 segundos para restaurar, 2 para as migrations e menos de 1 para o app responder. O que demora são os passos nos painéis do Neon e da Vercel, que ainda não foram cronometrados.

## Voltar a versão

1. Na Vercel, em *Deployments*, escolha *Instant Rollback* na versão anterior. No plano gratuito, só dá para voltar uma; para ir além, desfaça os commits na `main` e publique. Não é preciso mexer no banco: as migrations só acrescentam.
2. Confira `/api/health` e entre na sua conta.
3. Corrija na `main` antes de publicar de novo. Depois de um rollback, a Vercel pode deixar de promover versões novas sozinha: promova a corrigida à mão.

## Site fora do ar

| Sinal | O que fazer |
|---|---|
| `/api/health` responde `unavailable` | Espere 30 segundos e tente de novo: o banco pode estar acordando. Persistiu? Veja os [nomes de erro](planos/teste-fechado.md#se-apihealth-responder-unavailable) |
| O painel do Neon mostra a cota esgotada | O banco volta quando o mês virar. Pagar é decisão sua. Avise as pessoas |
| O painel da Vercel mostra o projeto pausado | Mesma situação, no lado da Vercel |
| Neon, Vercel ou Ably com incidente | [neonstatus.com](https://neonstatus.com), [vercel-status.com](https://www.vercel-status.com), [status.ably.com](https://status.ably.com). Sem o Ably, o app funciona e só deixa de se atualizar sozinho |

## Pedidos pelo contato

Vale para dúvida sobre dados, contestação de suspensão e exclusão ([ADR 0047](adr/0047-privacidade-termos-e-idade.md)).

1. Confira se o pedido veio do e-mail da conta. Se veio de outro, peça que escrevam pelo da conta.
2. **Contestação:** leia a denúncia em `/admin/denuncias`, decida e, se for o caso, reative a conta pelo painel. Responda com a decisão e o motivo.
3. **Dados ou exclusão, com acesso à conta:** mostre o caminho: Você, Segurança.
4. **Dados ou exclusão, sem acesso à conta:** crie um link. Ele só mostra o que faria até você repetir com `--confirm`:

```powershell
npm run moderation -- data-link pessoa@exemplo.com "pediu os dados pelo contato em 22/12"
```

Responda com o link, só para o e-mail da conta. Não o abra: ele mostra os dados privados da pessoa. Vale 48 horas.

Responda em poucos dias. O prazo legal entra na consulta jurídica.

**Conta de menor de 18 anos:** suspenda pelo painel e não peça documento. O destino dos dados também depende da consulta.

## Trocar uma chave

Troque primeiro, investigue depois. Variável nova na Vercel só vale depois de publicar de novo.

| Vazou | Como trocar | O que as pessoas sentem |
|---|---|---|
| Senha do banco | No Neon, *Reset password*. Atualize `DATABASE_URL` e o `.env.beta` | Site fora do ar até a nova publicação |
| `BETTER_AUTH_SECRET` | Valor novo na Vercel e o passo abaixo | Todos entram de novo; convites abertos deixam de valer; quem tem segundo fator precisa religá-lo |
| `BACKUP_PASSPHRASE` | Frase nova, `npm run backup:daily` e apague as cópias antigas | Nada |
| `ABLY_API_KEY` | Chave nova no Ably, revogue a antiga | Telas param de se atualizar por instantes |
| `VAPID_PRIVATE_KEY` | [Gere outra](planos/teste-fechado.md#variáveis-na-vercel-só-em-production) | Precisam religar os avisos |
| `GOOGLE_CLIENT_SECRET` | Segredo novo no Google Cloud, apague o antigo | Nada |
| `RESEND_API_KEY` | Chave nova na Resend, só com *Sending access*; apague a antiga | E-mails falham até a nova publicação |
| `CRON_SECRET`, `TMDB_API_TOKEN` | Valor novo | Nada |
| `SCHEDULER_SECRET` | O mesmo valor novo na Vercel e na Cloudflare | Lembretes podem falhar no intervalo |

Depois de trocar `BETTER_AUTH_SECRET`, os segundos fatores guardados ficam ilegíveis, inclusive o seu. No editor SQL do Neon:

```sql
UPDATE "user" SET two_factor_enabled = false;
DELETE FROM two_factor;
DELETE FROM session;
```

Religue o seu em Você, Segurança. Se o painel não abrir, dê o papel de novo [pelo terminal](planos/teste-fechado.md#painel).

## Vazamento de dados

1. **Conter:** troque a chave, volte a versão ou tire o site do ar (passo 1 da recuperação). Para uma conta só, suspenda pelo painel.
2. **Preservar:** anote quando começou, quando foi visto e o que foi feito. Guarde os logs da Vercel, que somem rápido. Não copie votos nem conversas para a anotação.
3. **Avaliar:** quais dados, de quantas pessoas, por quanto tempo. O registro do painel mostra o que cada papel fez.
4. **Comunicar:** quando há risco relevante, a LGPD pede aviso à ANPD e às pessoas. O prazo regulamentar é curto, de poucos dias úteis: **procure o profissional jurídico no mesmo dia**. Diga o que vazou, o que foi feito e o que a pessoa deve fazer, sem minimizar.
5. **Corrigir e registrar:** um teste que reproduz a falha, em `security-review.test.ts`, e uma nota em `docs/adr`.

Votos expostos à outra pessoa da órbita contam como vazamento grave, mesmo que seja um só.

## Erros de tela

Em Saúde, "Erros de tela" mostra o tipo e a tela, nunca a mensagem. Um erro na versão atual, em mais de um dia, merece investigação. `React #418` indica texto diferente entre servidor e navegador; `ChunkLoadError` logo depois de publicar costuma ser uma aba antiga e se resolve ao recarregar. Um erro isolado pode vir de extensão ou tradução automática do navegador.

## Lembretes

O agendador ainda não foi publicado. O passo a passo está em [workers/reminders](../workers/reminders/README.md). Depois de publicar, marque um plano para daqui a 5 minutos, com lembrete, e confira o aviso nos dois aparelhos. Em Saúde, Lembretes passa a mostrar as falhas de entrega ao agendador.
