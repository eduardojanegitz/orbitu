# Roteiro do teste fechado

> **Status:** preparo aprovado em 18/12/2026. Cada publicação e cada mudança em serviço externo ainda pede um "sim" próprio.

**Objetivo:** você e poucas pessoas convidadas usam o Orbitu em celulares reais, enquanto o restante continua sendo feito. Sem divulgação.

## Como fica

| Parte | Escolha | Por quê |
|---|---|---|
| Vercel | Ambiente *Production* do projeto, em `.vercel.app` | Nos *Previews*, a Vercel pede login dela a quem abre e não roda o cron diário, que apaga dados vencidos |
| Publicação | Só pela branch `production`. A `main` gera prévias sem as chaves do teste | Um envio comum não muda o que os convidados usam |
| Banco | Projeto do Neon só para isto, em São Paulo | Separado dos testes automáticos e do ambiente local |
| Entrada | Só com Google, em modo de teste, com os e-mails listados | Ninguém de fora entra. Sem domínio, a Resend não envia e-mail aos convidados |
| Ably | App novo, com chave só de **Publish** e **Subscribe** | A chave de desenvolvimento fica no seu computador |
| Cópias | Uma por dia, criptografada, no seu computador | O Neon gratuito guarda só 6 horas de histórico |

## Variáveis na Vercel, só em *Production*

| Nome | Valor |
|---|---|
| `APP_URL` | `https://` e o endereço final, sem caminho |
| `DATABASE_URL` | Endereço do Neon **com** `-pooler` |
| `BETTER_AUTH_SECRET`, `CRON_SECRET` | Um valor novo para cada, de 32 caracteres ou mais |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Do cliente OAuth deste ambiente |
| `TMDB_API_TOKEN` | O token do TMDB |
| `ABLY_API_KEY` | A chave do app novo do Ably |
| `VAPID_PRIVATE_KEY` | Uma chave nova, gerada abaixo. Opcional: sem ela, não há avisos no aparelho |

Não cadastre `EMAIL_TRANSPORT`: sem ela, o cadastro por senha fica desligado. Não cadastre `ABLY_TEST_PORT`, `PUSH_TEST_PORT` nem `DATABASE_URL_UNPOOLED`. Variável nova só vale depois de um novo deploy.

Para gerar um segredo:

```powershell
node -e "console.log(crypto.randomBytes(32).toString('base64url'))"
```

`SCHEDULER_URL` e `SCHEDULER_SECRET` também são opcionais, e só fazem sentido depois de [publicar o agendador](../../workers/reminders/README.md). Sem elas, não há lembretes.

Para gerar a `VAPID_PRIVATE_KEY`:

```powershell
node -e "console.log(require('web-push').generateVAPIDKeys().privateKey)"
```

## Ao publicar uma versão com migration nova

Aplique a migration **antes** de enviar o código. Elas só acrescentam, então a versão no ar continua funcionando; ao contrário, o código novo procuraria colunas que não existem e o site cairia.

O endereço direto do Neon só deve ficar no terminal, pelo tempo do comando, e nunca no `.env.local`, que é do banco local.

## Se `/api/health` responder `unavailable`

| Nome do erro no log da Vercel | Causa |
|---|---|
| `Error` | Variável ausente ou inválida, ou o banco levou mais de 5 segundos para responder. Na segunda causa, espere 30 segundos e tente de novo |
| `PrismaClientKnownRequestError` | Endereço, usuário, senha ou nome do banco errado |

## Antes do primeiro convidado

1. `npm run check` passa e o responsável aprova a publicação.
2. Migrations aplicadas no banco do teste, pelo seu computador, com a conexão direta.
3. `/api/health` responde `ok`.
4. Catálogo carregado pela rota protegida `/api/cron/catalog`. Universo novo entra pelo painel, em Catálogo, com o papel de Editor: nasce oculto e só aparece depois de publicado.
5. Uma conta Google **fora** da lista tenta entrar e é recusada. Se entrar, o teste não está fechado: pare.
6. Duas contas suas fazem o caminho inteiro em dois celulares: convite, voto, match, plano, conversa, queda de rede e encerramento.
7. `npm run backup` e `npm run backup:verify` funcionam com o banco do teste.
8. Os convidados recebem a mensagem abaixo.

## Cópia de segurança

Crie `.env.beta` na raiz. Ele está fora do Git e não deve ir para o chat:

```text
BETA_DATABASE_URL_DIRECT=endereço do Neon sem -pooler
BACKUP_DIR=pasta fora do projeto, de preferência em um disco criptografado
BACKUP_PASSPHRASE=frase de 24 caracteres ou mais
```

Guarde a frase também em um gerenciador de senhas. **Sem ela, as cópias não abrem.** Com o Docker aberto:

```powershell
npm run backup
```

```powershell
npm run backup:verify
```

O primeiro cria a cópia e apaga as de mais de 14 dias, prazo prometido na página de privacidade. O segundo restaura a mais recente em um banco descartável, em memória e sem rede. Faça a cópia todo dia e a conferência uma vez por semana.

Para recuperar de verdade, crie um banco vazio, ponha o endereço direto dele em `RESTORE_DATABASE_URL`, no `.env.beta`, e rode `npm run backup:restore`. O comando recusa banco que já tenha tabelas. Depois, troque `DATABASE_URL` na Vercel. Quem excluiu a conta depois da cópia volta a existir: exclua de novo.

## Painel

O painel fica em `/admin`. Para entrar, a conta precisa de senha e segundo fator ligados, além de um papel. O primeiro administrador só se cria pelo terminal:

```powershell
npm run staff -- grant seu-email@exemplo.com ADMINISTRATION "primeiro administrador do teste"
```

Só mostra o que faria. Para fazer, repita com `--confirm`.

Quem entra só com Google não tem senha, e o site não envia o e-mail que a criaria. Para quem já tem papel, o terminal mostra o link de "Criar senha nova", válido por uma hora e uma vez:

```powershell
npm run staff -- password-link seu-email@exemplo.com "criar a senha do painel" --confirm
```

Abra o link, crie a senha, entre de novo e ligue o segundo fator em Você, Segurança. Não mande o link a ninguém. A partir daí, os outros papéis se dão pela tela Papéis do painel. `npm run staff -- list` mostra quem tem papel. Desligar o segundo fator tira todos os papéis, de propósito: se perder o aplicativo autenticador, religue o segundo fator em Segurança e dê o papel de novo pelo terminal.

## Denúncias e bloqueios

Abra `/admin/denuncias` uma vez por dia; é preciso o papel de Moderação. Ler trechos, encerrar órbita, suspender e desfazer bloqueio pedem motivo e ficam no registro. Bloqueio se desfaz só a pedido de quem bloqueou, na tela da conta dessa pessoa.

Para tirar alguém do teste, remova o e-mail da lista do Google e suspenda a conta pelo painel.

Se o painel não abrir, o terminal tem uma reserva, que também pede motivo e deixa registro:

```powershell
npm run moderation -- unblock quem-bloqueou@exemplo.com bloqueado@exemplo.com "pedido por e-mail em 21/12"
```

```powershell
npm run moderation -- logout pessoa@exemplo.com "motivo do encerramento"
```

Os dois só mostram o que fariam. Para fazer, repita com `--confirm`.

## Mensagem aos convidados

> Você está convidado para o teste fechado do Orbitu. Ele pode falhar, mudar ou sair do ar. Guardamos sua conta, seus votos, matches, planos e mensagens. A outra pessoa nunca vê seus votos no app, mas eu, que opero o banco, tenho acesso técnico aos dados. Você pode baixar ou excluir tudo em Você, Segurança; cópias somem em até 14 dias. É só para maiores de 18 anos. Para entrar, me passe o e-mail da sua conta Google. Problemas e dúvidas, fale comigo.

## Para interromper

Na Vercel, volte para o deploy anterior. Se houver risco aos dados, troque `DATABASE_URL` por um valor inválido e faça novo deploy: o app sai do ar sem apagar nada.

## Fora do teste fechado

Domínio, e-mail, consulta jurídica, tela de moderação, monitoramento de erros e conferência das regras do TMDB continuam obrigatórios antes de abrir ao público.
