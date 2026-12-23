# Prova e abertura ao público

> **Status:** prova escrita em 22/12/2026 ([ADR 0048](../adr/0048-prova-e-abertura.md)). **Ainda não pode abrir:** veja "O que impede". A abertura pede um "sim" próprio.

## O que impede

| Falta | Quem | Roteiro | Feito em |
|---|---|---|---|
| Domínio, e-mail e Google provados por uma pessoa de fora | Você | [Domínio](dominio.md) | |
| Leitura jurídica, com o que foi pedido já feito | Você e o profissional | [Consulta](../juridico/consulta.md) | |
| Um iPhone e um Android testados, sem falha grave aberta | Você | [Celulares](celulares.md) | |
| Cópia de segurança "em dia" em Saúde, e uma conferida | Você | [Operação](../operacao.md#preparar-uma-vez) | Em dia em 23/12/2026, segundo o responsável, que escolheu não criar a tarefa diária. As próximas são à mão, com `npm run backup:daily` |
| Logotipo do TMDB em Créditos | Você baixou, eu coloquei | Original em `docs/brand/tmdb/` | 23/12/2026 |
| Busca do nome e do símbolo no INPI | Você | [Domínio](dominio.md) | |

**Esperada, mas não impede:** a [revisão de segurança externa](revisao-externa.md). Abrir sem ela é decisão sua e fica anotada aqui.

## Seção 34 do blueprint, item por item

"Provado" quer dizer que há teste automático ou aprovação sua. Os testes ficam em `tests/`.

| # | Item | Situação | Prova |
|---|---|---|---|
| 1 | Identidade visual aprovada | Provado | Aprovações de 17/12/2026 em [BRAND](../BRAND.md) |
| 2 | Mascotes aprovados | Provado | Desenho aprovado na Fase 00; nomes Giro e Pisca, em 21/12/2026 |
| 3 | Light e Dark Mode | Provado | `unit/contrast.test.ts` e telas conferidas nos dois temas em `e2e` |
| 4 | Responsiva | Provado, falta aparelho | `e2e/accessibility.spec.ts` (320 px, texto a 200%); tudo roda em celular e desktop simulados |
| 5 | Autenticação | Provado | `integration/identity.test.ts`, `e2e/account.spec.ts` |
| 6 | Verificação de e-mail | **Falta** | Código provado nos mesmos testes. O envio real depende do domínio |
| 7 | MFA administrativo | Provado | `integration/staff.test.ts`, `e2e/admin.spec.ts` e a sua entrada no painel do site |
| 8 | Órbitas isoladas | Provado | `integration/orbits.test.ts`: estranho e ex-participante recebem 404 em toda rota |
| 9 | Convites protegidos | Provado | `integration/orbits.test.ts`, `integration/entry.test.ts` |
| 10 | Votos privados | Provado | `e2e/privacy.spec.ts`, `integration/discovery.test.ts`, `unit/privacy.test.ts` |
| 11 | Matches transacionais | Provado | `integration/discovery.test.ts`: 500 pares simultâneos, nenhum perdido ou repetido |
| 12 | Chat com persistência | Provado | `integration/chat.test.ts`, `integration/storm.test.ts`, `e2e/live.spec.ts` |
| 13 | Canais realtime protegidos | Provado | `integration/live.test.ts` |
| 14 | Notificações respeitam preferências | Provado, falta aparelho | `integration/notifications.test.ts`, `e2e/push.spec.ts` |
| 15 | Encerrar revoga acessos | Provado | `integration/orbits.test.ts`, `integration/live.test.ts`, `integration/notifications.test.ts` |
| 16 | Exclusão de conta | Provado | `integration/data.test.ts`, `integration/ops.test.ts`, `e2e/data.spec.ts` |
| 17 | Uploads protegidos | Não se aplica | O app não recebe arquivos. Se um dia receber, este item volta |
| 18 | TMDB regularizado | Provado | Frase e logotipo exigidos em `e2e/landing.spec.ts`; uso não comercial e nova sincronização antes de 6 meses no [ADR 0018](../adr/0018-catalogo.md) |
| 19 | Termos dos provedores revisados | Provado | [Plano da fase](fase-06.md), 21/12/2026. Reler na semana da abertura |
| 20 | Franquias gratuitas verificadas | Provado | [ADR 0044](../adr/0044-navegadores-acessibilidade-e-carga.md): cerca de 40 duplas ativas. Reler na semana da abertura |
| 21 | Testes críticos passando | A cada envio | CI do GitHub, com Chrome, Safari e Firefox |
| 22 | Documentação atualizada | Provado | Revista nesta entrega |
| 23 | Acessibilidade avaliada | Provado, falta aparelho | `e2e/accessibility.spec.ts`. Leitor de tela de verdade está no roteiro dos celulares |
| 24 | Performance avaliada | Provado, falta aparelho | `e2e/speed.spec.ts`: todo toque responde em até 200 ms em celular lento simulado |
| 25 | Deploy validado | A cada envio | `npm run site:check` |
| 26 | Recuperação documentada | Provado | [Operação](../operacao.md), ensaiada na 6.4, e `integration/ops.test.ts` |
| 27 | Sem vulnerabilidade crítica sem tratamento | Provado, por mim | [ADR 0043](../adr/0043-revisao-de-seguranca.md), `integration/security-review.test.ts`; `npm audit` sem alertas em 22/12/2026. Falta o olhar de fora |
| 28 | Nada simulado como definitivo | Provado | Catálogo do design system e e-mails de teste respondem 404 no site (`npm run site:check`). A demonstração da página inicial se identifica como inventada |

## Como abrir

**Na semana anterior:** releia os limites e termos da Vercel, Neon, Resend, Ably, Cloudflare e TMDB; troque os textos que dizem "teste fechado" e "provisória"; confirme que não há denúncia sem resposta.

### Primeira etapa: aberto, com vagas e fora dos buscadores

1. Faça uma cópia e confira:

```powershell
npm run backup
```

```powershell
npm run backup:verify
```

2. Na Vercel, em *Production*, troque `SIGNUP_MODE` para `open`. Deixe `SIGNUP_DAILY_MAX` vazio, que vale 5 vagas gerais e 5 para convidados.
3. Faça um novo deploy e confira:

```powershell
npm run site:check -- https://orbitu.com.br
```

4. Em janela anônima, sem convite, crie uma conta com senha e outra com Google. Depois exclua as duas.
5. Olhe Saúde e Denúncias duas vezes no primeiro dia e uma por dia depois. Anote as horas do Neon a cada semana.

### Quando passar à segunda

Depois de 14 dias, se tudo isto for verdade:

- nenhum incidente de dados;
- denúncias e contatos respondidos;
- menos de 50 das 100 horas do Neon usadas no mês, no ritmo atual;
- nenhum erro de tela frequente em Saúde.

Se faltar algum, a primeira etapa continua. O número de vagas pode subir aos poucos, sempre depois de olhar as horas do Neon.

### Segunda etapa: buscadores

1. Defina o novo `SIGNUP_DAILY_MAX`, conforme o uso medido. O limite nunca sai por completo no plano gratuito.
2. Ponha `SEARCH_INDEXING` em `on` e faça um novo deploy. Só a página inicial, Termos, Privacidade e Créditos entram na busca.
3. Confira:

```powershell
npm run site:check -- https://orbitu.com.br --search
```

4. No Search Console, peça a indexação da página inicial.

## Como voltar atrás

| Problema | O que fazer |
|---|---|
| Gente demais, abuso ou cota acabando | `SIGNUP_MODE` de volta a `invite` e novo deploy. Quem já tem conta continua |
| Versão com defeito | [Voltar a versão](../operacao.md#voltar-a-versão) |
| Dados em risco | [Vazamento de dados](../operacao.md#vazamento-de-dados) |
| Saiu na busca antes da hora | Esvazie `SEARCH_INDEXING`, novo deploy, e peça a remoção no Search Console |

## Registro da abertura

| Data | Etapa | O que foi conferido | Observação |
|---|---|---|---|
| | | | |
