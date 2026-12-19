# Orbitu

**Dois mundos. Infinitas descobertas.**

Duas pessoas que já se conhecem votam, cada uma em segredo, no que gostariam de ver ou fazer. Quando as duas curtem o mesmo, dá match.

> **Estado atual:** Fase 03 concluída (entregas 3.1 a 3.6). No ambiente local já dá para conhecer o Orbitu na página inicial, baixar os próprios dados, excluir a conta, criar conta, fazer o treino, ajustar perfil e preferências, e formar, encerrar e bloquear órbitas. Também dá para votar em episódios de Friends e rever os próprios votos, ver os matches da dupla, marcar quando ver, registrar o que já viram, guardar favoritos, sortear um match no modo surpresa, ver os matches como constelação, esconder spoilers e conversar, com reações e cards de match e plano. Com uma chave gratuita do Ably, conversa, matches e planos se atualizam sozinhos. A votação precisa do catálogo, carregado com `npm run catalog:sync`. Há um teste fechado no ar, com avisos no aparelho; os lembretes dependem do agendador, ainda não publicado.

## Rodar o projeto

Pré-requisitos: Node 24 e Docker em execução.

1. Instale as dependências, nas versões exatas do projeto:

```powershell
npm ci
```

2. Crie o arquivo local de variáveis. Os valores do banco local já vêm preenchidos:

```powershell
Copy-Item .env.example .env.local
```

3. Gere um segredo e cole em `BETTER_AUTH_SECRET`, dentro do `.env.local`:

```powershell
node -e "console.log(crypto.randomBytes(32).toString('base64url'))"
```

4. Suba o PostgreSQL local, na porta 5433, e crie as tabelas:

```powershell
npm run db:up
```

```powershell
npm run db:migrate
```

5. Abra o app em http://localhost:3000:

```powershell
npm run dev
```

Nenhum e-mail é enviado localmente: as mensagens aparecem em http://localhost:3000/dev/emails.

O catálogo do design system fica em http://localhost:3000/design-system e não existe em produção. Para desligar o banco sem apagar os dados, use `npm run db:down`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run check` | Tudo abaixo, na ordem do CI. Requer o banco no ar e a porta 3100 livre |
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Qualidade do código |
| `npm test` | Testes de unidade e de componentes |
| `npm run test:integration` | Testes com PostgreSQL real |
| `npm run build` e `npm run test:e2e` | Build e testes no navegador, em desktop e celular |
| `npm run format` | Formata os arquivos |

Antes do primeiro teste no navegador, baixe o Chromium de testes, cerca de 130 MB:

```powershell
npx playwright install chromium
```

## Protótipos da Foundation

Registros aprovados da Fase 00, com dados fictícios. Requer Python 3:

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory docs
```

| Página | Endereço |
|---|---|
| Protótipo da descoberta | http://localhost:4173/brand/rodada-2/ |
| Wireframes | http://localhost:4173/wireframes/ |
| Folha da marca | http://localhost:4173/brand/rodada-2/marca.html |

## Stack aprovada

Next.js, React, TypeScript, Neon PostgreSQL, Prisma, Better Auth, Ably, Tailwind, Motion, GSAP, Cloudflare R2, Resend, TMDB, Sentry, Vercel e GitHub Actions. As versões estão no [ADR 0002](docs/adr/0002-versoes-e-bibliotecas.md).

## Avisos e lembretes

Opcionais. Os avisos no aparelho precisam de `VAPID_PRIVATE_KEY`, no `.env.local`:

```powershell
node -e "console.log(require('web-push').generateVAPIDKeys().privateKey)"
```

Os lembretes precisam também do [agendador](workers/reminders/README.md). `DATABASE_URL_UNPOOLED`, no `.env.local`, é sempre a do banco local: os comandos de migration a usam.

## Tempo real

Opcional. Sem a chave, as telas se atualizam ao abrir, ao voltar à aba e pelo botão da conversa.

1. Crie uma conta gratuita em [ably.com](https://ably.com/sign-up). Ela não pede cartão.
2. Crie um app só para desenvolvimento, por exemplo `orbitu-dev`.
3. Em **API Keys**, crie uma chave com **Publish** e **Subscribe** marcados e mais nada. A chave "Subscribe only", que o Ably cria sozinho, não serve: sem **Publish**, nenhum aviso sai.
4. Cole a chave em `ABLY_API_KEY`, no `.env.local`, e reinicie `npm run dev`. Ela nunca vai para o código, para o chat nem para uma variável `NEXT_PUBLIC_*`.

Para conferir contra o serviço real, com contas fictícias no banco de testes, faça o build e rode:

```powershell
npm run test:ably
```

## Login com Google

Opcional. Sem as credenciais, o botão não aparece.

1. No [Google Cloud](https://console.cloud.google.com/auth/clients), crie um cliente OAuth do tipo aplicativo da Web.
2. Em URIs de redirecionamento autorizados, adicione `http://localhost:3000/api/auth/callback/google`.
3. Preencha `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` no `.env.local` e reinicie o app. Não cole os valores em chats nem no código.

## Migrations, seeds e deploy

`npm run db:migrate` aplica as migrations de `prisma/migrations`. Os testes criam e usam um banco separado, `orbitu_test`. Ainda não há seeds. O deploy só será configurado com aprovação.

## Prova no Neon

Repete os votos simultâneos e a disputa de convites em um banco Neon de verdade. Use um projeto só para isso, nunca o de produção: a prova grava contas fictícias e recusa um banco que tenha contas reais.

1. Crie uma conta gratuita em https://console.neon.tech. O plano gratuito não pede cartão. Não escolha plano pago.
2. Crie um projeto chamado `orbitu-testes`, na região AWS South America (São Paulo), com Postgres 17.
3. Em Connect, copie os dois endereços: com Connection pooling ligado (tem `-pooler` no nome) e desligado.
4. Na raiz do projeto, crie o arquivo `.env.neon` com as duas linhas abaixo, cada uma com o seu endereço. Ele contém a senha do banco: já está fora do Git e não deve ir para o chat.

```
NEON_TEST_POOLED=
NEON_TEST_DIRECT=
```

5. Rode a prova, que leva alguns minutos:

```powershell
npm run test:neon
```

Para ensaiar no banco local, com atraso de rede artificial, use `npm run test:neon:rehearsal`.

## Problemas comuns

- **`/api/health` responde 503:** o banco está desligado ou falta o `.env.local`. Rode `npm run db:up`.
- **Porta 5433 ou 3000 ocupada:** encerre o programa que a usa, ou ajuste `compose.yaml` e `.env.local`.
- **Aviso sobre `install-scripts` no `npm ci`:** esperado. O projeto funciona sem executar scripts de instalação de terceiros.
- **Mudança não aparece:** recarregue sem cache, com `Ctrl+Shift+R`.

## Documentação

| Documento | Conteúdo |
|---|---|
| [PRODUCT.md](docs/PRODUCT.md) | Regras, fluxos, critérios de aceite, roadmap |
| [BRAND.md](docs/BRAND.md) | Marca, design system, voz |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Módulos, dados, integrações, limites |
| [SECURITY.md](docs/SECURITY.md) | Ameaças, permissões, privacidade |
| [Decisões](docs/adr/README.md) | Registros de arquitetura |
| [BLUEPRINT.md](docs/BLUEPRINT.md) | Texto original do projeto |

Orbitu não tem vínculo oficial com Friends nem com o TMDB.
