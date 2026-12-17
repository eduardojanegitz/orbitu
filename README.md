# Orbitu

**Dois mundos. Infinitas descobertas.**

Duas pessoas que já se conhecem votam, cada uma em segredo, no que gostariam de ver ou fazer. Quando as duas curtem o mesmo, dá match.

> **Estado atual:** Foundation (Fase 00). Existem protótipos, design system e documentação. **Ainda não há aplicativo**: conta, banco e integrações começam na Fase 01.

## Ver o que já existe

Pré-requisito: Python 3. Na raiz do projeto:

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory docs
```

O terminal fica ocupado enquanto o servidor roda; use `Ctrl+C` para parar.

| Página | Endereço |
|---|---|
| Protótipo da descoberta | http://localhost:4173/brand/rodada-2/ |
| Design system | http://localhost:4173/design-system/ |
| Wireframes | http://localhost:4173/wireframes/ |
| Folha da marca | http://localhost:4173/brand/rodada-2/marca.html |

Os protótipos usam dados fictícios e não salvam nada.

## Verificações

| Comando | O que confere | Requer |
|---|---|---|
| `node docs/design-system/contrast.js` | Contraste das cores nos dois temas | Node |
| `node docs/wireframes/check.js` | Telas sem saída ou botões sem efeito | Node |
| `bash docs/experimentos/voto-concorrente/rodar.sh` | Votos e convites simultâneos | Docker e Bash |

O último cria e remove um contêiner próprio, `orbitu-experimento-voto`.

## Stack aprovada

Next.js, React, TypeScript, Neon PostgreSQL, Prisma, Better Auth, Ably, Tailwind, Motion, GSAP, Cloudflare R2, Resend, TMDB, Sentry, Vercel e GitHub Actions. As versões estão no [ADR 0002](docs/adr/0002-versoes-e-bibliotecas.md).

## Instalação, migrations, testes, build e deploy

Serão documentados na entrega 1.1, junto com o código, para não listar comandos que ainda não existem. As variáveis previstas estão em [.env.example](.env.example).

## Problemas comuns

- **Porta 4173 ocupada:** troque o número no comando e nos endereços.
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
