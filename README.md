# Orbitu

**Dois mundos. Infinitas descobertas.**

Duas pessoas que já se conhecem votam, cada uma em segredo, no que gostariam de ver ou fazer. Quando as duas curtem o mesmo, dá match.

> **Estado atual:** Fase 01, entrega 1.1 (base). O projeto roda localmente, com design system, banco e testes. **Ainda não dá para criar conta nem votar.** Nada foi publicado.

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

3. Suba o PostgreSQL local, na porta 5433:

```powershell
npm run db:up
```

4. Abra o app em http://localhost:3000:

```powershell
npm run dev
```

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

## Migrations, seeds e deploy

Ainda não há tabelas. As migrations e os seeds entram na entrega 1.2, e o deploy só será configurado com aprovação.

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
