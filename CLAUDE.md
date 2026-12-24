# Orbitu: instruções para o Claude Code

Descoberta privada de interesses entre duas pessoas que já se conhecem. LIKE + LIKE = match. Responda em português brasileiro.

**Estado:** Fase 03 ([plano aprovado](docs/planos/fase-03.md)), entregas 3.1 a 3.6 aprovadas. Fases 04 e 05 concluídas e no ar; a 05 foi encerrada em 21/12/2026, com o roteiro no site ([ADR 0041](docs/adr/0041-prova-da-fase-05.md)). Fase 06 ([plano aprovado](docs/planos/fase-06.md)): 6.1 (app instalável) e 6.2 (revisão de segurança, sem RLS) aprovadas e no ar; falta a revisão por uma pessoa de fora. 6.3 (navegadores, acessibilidade e carga) aprovada e no ar; falta o [teste em celulares](docs/planos/celulares.md). 6.4 (cópias, recuperação e operação) aprovada e no ar. 6.5 (domínio, e-mail e entrada): código aprovado e no ar; falta a prova, que depende do domínio e das contas do responsável ([roteiro](docs/planos/dominio.md)). 6.6 (privacidade, termos e idade): código aprovado e no ar; falta a [consulta jurídica](docs/juridico/consulta.md). 6.7 (prova e lançamento): preparo aprovado e no ar; a abertura depende do que está em [lançamento](docs/planos/lancamento.md). Universos prontos ([plano](docs/planos/universos.md)): entregas 1 (tela de escolha, Filmes e Séries) e 2 (Viagens e Comidas) aprovadas e no ar; a 3 (Programas e Jogos) está no ar, com as listas publicadas. A tela da órbita refeita e a regra dos links ([ADR 0050](docs/adr/0050-tela-da-orbita-e-links.md)) estão no ar. O agendador ainda não foi publicado, então não há lembretes no site. O teste fechado está no ar na Vercel: enviar à `main` publica, e migration vai antes. Publicar, criar conta ou alterar serviço externo pede um "sim" próprio. Atualize esta linha a cada entrega.

## Antes de trabalhar

Leia o documento do assunto: [produto](docs/PRODUCT.md), [marca](docs/BRAND.md), [arquitetura](docs/ARCHITECTURE.md), [segurança](docs/SECURITY.md), [decisões](docs/adr/README.md). O [blueprint](docs/BLUEPRINT.md) é o texto original; em caso de diferença, vale a decisão aprovada mais recente.

## Colaboração

- Decisão relevante de produto, visual, arquitetura, segurança, UX, infraestrutura ou custo: apresente problema, alternativas, trade-offs e recomendação, e **espere aprovação**.
- Detalhe técnico pequeno e reversível: decida e siga.
- Não repita perguntas já respondidas nos documentos. Discorde quando houver motivo.
- Trabalhe na entrega atual do roadmap. Não antecipe fases.
- Entrega: objetivo, contexto, decisões, alternativas, implementação, arquivos, testes, resultados, riscos, pendências, próximos passos e pedido de aprovação. Diga o que não foi testado.

## Nunca, sem autorização explícita

- Publicar em produção, executar migration destrutiva ou alterar serviço externo.
- Ativar recurso pago ou faturável, ou contratar domínio.
- Mudar escopo, stack, direção artística, regras de negócio ou princípios de segurança.
- Usar versão beta, RC ou experimental.

## Privacidade dos votos

A regra mais importante do produto.

- Voto, Talvez, progresso, horário ou histórico de uma pessoa nunca chega à outra: nem em API, evento, cache, log, notificação, métrica ou exportação.
- Voto sem match não gera evento nenhum.
- Só o módulo `discovery` lê votos e favoritos. Favorito é pessoal, com o mesmo sigilo do voto.
- Nenhum texto insinua se, quando ou como a outra pessoa votou. Match inativo: "Este match não está mais ativo."
- Não escreva que "ninguém consegue ver": quem opera o banco tem acesso técnico.

## Segurança

- Todo acesso a órbita passa por `requireOrbitAccess`, com identidade vinda da sessão. Nunca confie em id enviado pelo cliente. Proibido e inexistente devolvem o mesmo 404.
- Transação que muda voto, participante ou estado passa por `changeOrbit`, que trava a linha da órbita. Só o aceite e o bloqueio também travam o par ([ADR 0014](docs/adr/0014-regras-dos-convites.md)). Nenhuma chamada externa dentro dela.
- Segredos só em variáveis de ambiente do servidor, nunca em `NEXT_PUBLIC_*`, logs ou exemplos. Não peça que colem segredos no código nem no chat.
- Preview e desenvolvimento nunca tocam o banco de produção nem usam dados pessoais reais.

## Código

- Identificadores em inglês; interface em pt-BR, via next-intl.
- TypeScript strict. Versões exatas do [ADR 0002](docs/adr/0002-versoes-e-bibliotecas.md): `npm install prisma` sem versão traz uma versão candidata.
- Route Handlers finos: validam com Zod, chamam o domínio, respondem. Módulos e tabelas nascem na fase que precisa deles.
- Sem dados simulados, botões sem função, `localStorage` como banco ou erro escondido. Dados fictícios só em protótipos identificados.

## Visual

- Cosmic Pop: "O Almanaque organiza, o Gibi comemora". Raios e explosões só em match e conquista.
- Componentes usam tokens semânticos, nunca hexadecimais.
- Símbolo: "o encontro". Os arquivos de ícone saem de `docs/brand/simbolo/gerar.mjs`; não edite à mão.
- Landing em `src/app/page.tsx` e `src/app/_landing`. O site inteiro é `noindex`; só as páginas com `searchable` (`src/platform/search.ts`) entram nos buscadores, quando `SEARCH_INDEXING=on` ([ADR 0048](docs/adr/0048-prova-e-abertura.md)).
- Mascotes: Giro (o planeta) e Pisca (a estrela). Emoji não os substitui.
- Respeite `prefers-reduced-motion`; todo gesto tem botão e teclado. Sem mascote nem humor em segurança, exclusão, bloqueio e denúncia.

- Links ([ADR 0050](docs/adr/0050-tela-da-orbita-e-links.md)): grifado só no meio de frase e no rodapé. Voltar é `BackLink`; ir a outro lugar é `GoLink` (`src/ui/links.tsx`); ação é botão. Não repita o que está no menu.
- Vídeo de divulgação: `video/`, projeto separado em Remotion ([guia](video/README.md)), fora do `check`. Usa os mascotes, as capas e o letreiro de `src/ui`: ao mudá-los, rode `npm run typecheck` lá.
- Fonte única do design system: `src/ui`, com tokens em `src/ui/styles/tokens.css`. `docs/design-system` é o registro aprovado na Fase 00 e não muda mais.
- Textos de interface em `src/i18n/messages/pt-BR.json`. O catálogo interno é exceção.

## Comandos

```powershell
npm run db:up
npm run dev
npm run check
```

`check` repete o CI: formatação, lint, tipos, unidade, integração, agendador, build e navegador. Antes da primeira vez, `npm ci --prefix workers/reminders` e `npx playwright install`. Testes no navegador usam o build de produção na porta 3100, porque a CSP de desenvolvimento é mais permissiva. Banco local na porta 5433.

- Teste de integração que conta avisos espera com `backgroundDone` (`tests/support/background.ts`), nunca com tempo fixo: no GitHub a máquina é mais lenta.
- Testes usam o banco `orbitu_test` e gravam e-mails em `.mail-test/`. Localmente, os e-mails ficam em `.mail/` e em http://localhost:3000/dev/emails.
- Rota do Better Auth só existe se estiver na lista de `src/modules/identity/auth-routes.ts`, com os campos que pode devolver. Ao atualizar a biblioteca, releia o ADR 0013.
- Páginas usam `requirePageUser`; a API usa `requireApiUser`. Escrita própria passa por `readJson` ou `assertSameOrigin`.
- Rota em `/api/orbits/[id]` é criada com `orbitRoute`; página de órbita usa `requirePageOrbit`. O teste de isolamento encontra rotas novas sozinho.
- Depois de entrar, o destino é `/continuar`: convite aberto, treino (só conta nova) ou lista de órbitas. Ele também aplica neste aparelho o tema e o movimento da conta.
- Animação em JavaScript consulta `isStill()` de `src/ui/motion.ts`, que junta a preferência do app e a do aparelho.
- `VoteStage` e `MatchCelebration`, em `src/ui`, servem ao treino e à votação real. Não guardam nem enviam voto.
- Exclusão de conta passa por `leaveEverything` (`src/modules/orbits/departure.ts`), que decide o destino de órbitas, bloqueios e denúncias ([ADR 0017](docs/adr/0017-exclusao-de-conta.md)). Tabela nova ligada à pessoa precisa entrar ali e na exportação.
- Voto passa só por `castVote` (`src/modules/discovery/votes.ts`, [ADR 0019](docs/adr/0019-votos-e-matches.md)). O lint recusa leitura de votos fora do módulo, mas não enxerga SQL manual. Testes criam itens com `makeItems`.
- Baralho: `getDeck` (`src/modules/discovery/deck.ts`, [ADR 0020](docs/adr/0020-baralho.md)), ordem por hash, sem nada guardado. Testes no navegador usam os episódios fictícios de `tests/support/seed-catalog.ts`.
- Talvez e Meus votos leem por `getOwnVotes` (`src/modules/discovery/own-votes.ts`). Um voto só desfaz match com `endMatch`, enviado apenas por quem viu o aviso ([ADR 0021](docs/adr/0021-revisao-de-votos.md)).
- Comemoração passa por `useCelebration`, sempre depois da resposta do servidor. Matches da dupla saem de `getMatches`, sem hora ([ADR 0022](docs/adr/0022-match-e-spoilers.md)). Tela nova com imagem ou sinopse respeita `user.hideSpoilers`.
- Planos passam por `src/modules/planning/plans.ts`: versão (`revision`) contra mudança simultânea, e o fuso de quem marcou nunca sai do servidor. Hora na tela é com `PlanTime` ([ADR 0024](docs/adr/0024-nossos-e-planos.md)).
- Modo surpresa ([ADR 0030](docs/adr/0030-modo-surpresa.md)): o sorteio é de `src/modules/planning/surprise.ts`, com `randomInt`. A roda (`src/ui/wheel.tsx`) só mostra o resultado recebido, e nada é gravado.
- Céu ([ADR 0031](docs/adr/0031-ceu-da-orbita.md)): `src/modules/planning/sky.ts` calcula o lugar de cada estrela só da temporada e do episódio. Mudar o cálculo redesenha o céu de todos.
- Planeta e conquistas ([ADR 0032](docs/adr/0032-planeta-e-conquistas.md)): módulo `planet`. Conquista nasce só por `grant`, na transação do que foi cumprido, e a resposta leva só as de quem agiu. A outra pessoa recebe só superfície e cor, por `getPlanets`. No navegador, `makePair` e `acceptInvite` fecham o aviso sozinhos; `keepMoments` o mantém.
- Conversa: módulo `chat` ([ADR 0025](docs/adr/0025-conversa.md)). Mensagem nova só por `append` (`cards.ts`), com a órbita travada. Card nasce na transação do match ou do plano; plano que cai por mudança de voto não gera card. Hora do card de match e posição de leitura nunca saem do servidor.
- Tempo real ([ADR 0026](docs/adr/0026-tempo-real.md)): `announce` (`src/modules/orbits/events.ts`) grava o aviso na transação, só para o que os dois podem ver, e `changeOrbit` publica depois. Voto sem match, favorito, leitura e match desfeito nunca avisam. Tela que precisa se atualizar usa `useLiveNotice` ou `useRefreshOnReturn` e relê a API. Testes usam `tests/support/fake-ably.ts`; só `npm run test:ably`, a pedido, usa o Ably real.
- Notificações ([ADR 0027](docs/adr/0027-notificacoes.md)): `notifyOther` anota o aviso na transação e `changeOrbit` o envia depois. Um texto só para tudo, menos o lembrete. Inscrição é da sessão. Chave nova em `VAPID_PRIVATE_KEY`; testes usam `PUSH_TEST_PORT`. `public/sw.js` guarda só a tela "sem internet", nunca outra página ou resposta.
- App instalável ([ADR 0042](docs/adr/0042-app-instalavel.md)): `/sem-internet` roda sem os scripts do app, então não leva botão nem mascote. Ao mudá-la, aumente `CACHE` em `public/sw.js`. `AppCare` registra o service worker e avisa da versão nova, sem recarregar sozinho. Aviso com ação: `useToast()(texto, { label, onClick })`.
- Limites da conta e da órbita ([ADR 0043](docs/adr/0043-revisao-de-seguranca.md)): rota da biblioteca que pede senha ou código a quem já entrou fica em `CHECKS` (`auth-routes.ts`). `changeOrbit` tem teto diário por pessoa; o que nunca pode ser recusado, como encerrar, usa `{ always: true }`. Falha de segurança corrigida ganha teste em `security-review.test.ts`.
- Lembretes ([ADR 0028](docs/adr/0028-lembretes.md)): `src/modules/planning/reminders.ts` e o Worker em `workers/reminders`, pacote separado, testado por `npm run test:scheduler`. O código do alarme é a `revision` do plano, e o agendador nunca recebe outro dado. Toda gravação de plano cria uma versão nova.
- Carregamento ([ADR 0033](docs/adr/0033-velocidade-e-carregamento.md)): `loading.tsx` aponta para `PageSkeleton` (`src/ui/page-skeleton.tsx`). O layout confere o acesso antes, para 307 e 404 não virarem 200. Consultas independentes vão juntas em `Promise.all`. Servidor e banco ficam em São Paulo (`vercel.json`).
- Sons e vibração ([ADR 0034](docs/adr/0034-sons-e-segredos.md)): só por `cue` (`src/ui/sound.ts`), que toca apenas com a chave ligada. Os três votos são o mesmo `cue('vote')`: nunca passe o voto para lá. Som novo só para quem agiu.
- Velocidade ([ADR 0035](docs/adr/0035-prova-da-fase-04.md)): em celular lento simulado, todo toque mostra um sinal em até 200 ms (`tests/e2e/speed.spec.ts`). Essa medida roda sozinha, depois dos outros testes; para rodar só ela: `npx playwright test --project=speed --no-deps`. Link que troca de tela leva `LinkPending`.
- Painel ([ADR 0036](docs/adr/0036-papeis-e-entrada-do-painel.md)): módulo `staff`, em `/admin`. Rota nova usa `staffRoute` com uma permissão de `src/modules/staff/rules.ts`; página usa `requireStaffPage`, e a seção tem um `layout.tsx` com `guardSection`, para a recusa ser 404 de verdade ([ADR 0041](docs/adr/0041-prova-da-fase-05.md)). `tests/e2e/panel-proof.spec.ts` encontra telas novas sozinho e confere papéis e privacidade. Sem papel, senha, segundo fator ou o código da entrada, tudo responde 404. Toda ação, inclusive recusada, passa por `audit`, na mesma transação quando há uma; recusa fica fora dela. O registro é só de acréscimo: o banco recusa alterar. Nada no painel lê votos, favoritos ou conversas.
- Moderação ([ADR 0037](docs/adr/0037-moderacao.md)): `src/modules/staff/moderation.ts` confere o alcance e registra; as mudanças ficam em `orbits/moderation.ts` e `identity/suspension.ts`. Trechos só chegam pelo pedido com motivo, nunca no HTML. Conta suspensa não ganha sessão (gancho em `auth.ts`) e `findCurrentUser` a recusa. Testes do painel usam `tests/support/staffer.ts`, e no navegador `tests/e2e/panel.ts`.
- Depois do fim, só `endedRoute` e `requireEndedAccess` alcançam a órbita, para denunciar e bloquear.
- Efeito do React nunca devolve `scrollTo`: no Chrome atual ela devolve uma promessa e quebra a tela.
- Tela dentro de `/orbitas/[id]` recebe a barra e a órbita do topo pelo layout; as demais ficam no grupo `(general)`.
- Privacidade: `tests/e2e/privacy.spec.ts` compara tudo o que uma pessoa recebe antes e depois do que a outra faz, e encontra telas e rotas de leitura novas sozinho ([ADR 0023](docs/adr/0023-prova-da-fase-02.md) e [0029](docs/adr/0029-prova-da-fase-03.md)).
- Acessibilidade: `tests/e2e/accessibility.spec.ts` confere 320 px, texto a 200%, espaçamento, teclado e alto contraste. Tela nova entra na lista `screens`. Medida que acompanha a letra usa `rem` ou `em`.
- Navegadores ([ADR 0044](docs/adr/0044-navegadores-acessibilidade-e-carga.md)): `npm run test:safari` e `npm run test:firefox` rodam fora do `check`; o GitHub roda os dois. Texto do `Intl` em componente do cliente pode diferir do servidor, e o Safari mostra. Duas rodadas ao mesmo tempo usam `E2E_BAY` e pedem 10 GB livres. Junto com a integração, use a baia 8 ou maior: as primeiras dividem portas com ela. Teste que usa tecla logo após abrir a página espera com `awake` (`checks.ts`).
- Log de produção passa por `guardConsole` (`src/platform/log.ts`): mensagem de erro do Prisma repete valores da consulta e nunca pode sair.
- Toque dado antes de a tela ligar é guardado por `src/ui/early-tap.ts` e entregue uma vez.
- Catálogo: módulo `catalog`, dados públicos do TMDB ([ADR 0018](docs/adr/0018-catalogo.md) e [0038](docs/adr/0038-catalogo-e-categorias.md)). Universo é série ou coleção de filmes, nasce oculto e entra pelo painel (`staff/catalog.ts`). Telas da órbita leem o universo da pessoa por `currentUniverse` (`catalog/choice.ts`), nunca um slug fixo. Com o app rodando, `npm run catalog:sync` sincroniza todos agora. Testes usam respostas fictícias, nunca o TMDB, e o servidor do navegador recebe o token vazio.
- Universos da órbita ([ADR 0039](docs/adr/0039-universos-da-orbita.md)): só por `catalog/orbit-universes.ts`, com a órbita travada. Item apagado sai por `retireItem` (`discovery/retire.ts`). O painel nunca vê `source: 'ORBIT'`. Capa desenhada vai em `imagePath` como `cover:<nome>`, e a etiqueta do item sai de `tagOf`. Rota aninhada em `/api/orbits/[id]` funciona nos testes com `member.orbit(id, 'universes/items')`.
- Universos prontos ([ADR 0049](docs/adr/0049-universos-prontos.md)): `MOVIE_PICKS` e `SERIES_PICKS`, com a seleção em `catalog/picks.ts` e os gêneros em `catalog/tags.ts`. Etiqueta e frase que dependem do tipo do item usam `form`, por `tagOf`. Sem escolha, Descobrir mostra `UniverseBoard`; nos testes no navegador, `createOrbit` e `acceptInvite` já deixam as pessoas em Friends, e `startIn(orbit, null)` desfaz.
- Universos escritos por nós: `catalog/ready`, com fonte `ORBITU`. O `id` de um item nunca muda. Público é `source: { not: 'ORBIT' }`, e só o TMDB usa o cliente e a renovação diária. Tela que esconde spoilers confere `canSpoil`.
- Métricas ([ADR 0040](docs/adr/0040-metricas-e-monitoramento.md)): `staff/metrics.ts` e `staff/health.ts`, em `/admin/metricas` e `/admin/saude`. Contagem pequena passa por `hideSmall`, e só semanas fechadas. Envio, falha, erro da API e recusa por limite somam em `countUsage` (`src/platform/usage.ts`), só com o tipo. Serviço novo conta ali. Nos testes, compare contadores com "pelo menos": outros arquivos rodam ao mesmo tempo.
- Operação ([ADR 0045](docs/adr/0045-copias-recuperacao-e-operacao.md)): [guia](docs/operacao.md) para cópia, recuperação e incidente. `scripts/ops/backup.mjs` anota as datas em `backup_mark`. Erro de tela sai só por `tellError` (`src/ui/report-error.ts`), com tipo e tela sem ids; tela nova entra em `SCREENS` (`src/platform/screens.ts`).
- Entrada ([ADR 0046](docs/adr/0046-dominio-email-e-entrada.md)): conta nova passa só por `takeSpot` (`src/modules/identity/entry.ts`), que confere convite e vagas do dia. `SIGNUP_MODE` vazio vale `invite`. Rota nova que promete link por e-mail entra em `SENDS_LINK` (`auth.ts`). Os testes rodam em `open`, com limites altos.
- Textos legais ([ADR 0047](docs/adr/0047-privacidade-termos-e-idade.md)): `/termos` e `/privacidade`, em `LegalPage`. Mudou o que guardamos, com quem ou por quanto tempo? Mude o texto e a tabela de `docs/juridico/consulta.md`. Mudar `TERMS_VERSION` para todos em `/aceite`; rota que deve funcionar sem o aceite usa `outdated: true` e entra na lista de `terms.test.ts`. Quem não consegue entrar recebe os dados por `data-link`, nunca pelas mãos de quem atende.
- Migration: `npx prisma migrate dev --name <nome>`, só no banco local; `prisma.config.ts` recusa em outro servidor.
- Teste fechado: [roteiro](docs/planos/teste-fechado.md). Cópias e atendimento manual ficam em `scripts/ops` e leem `.env.beta`, que nunca se abre nem se mostra.
- Variável nova entra em `src/platform/env.ts` e em `.env.example`.
- A CSP fica em `src/proxy.ts`. Integração nova no navegador exige ajustá-la e testar.
- Os `overrides` de `effect` e `mysql2` corrigem alertas do CLI do Prisma; remova quando o Prisma atualizar. O app não usa MySQL.
- O banco `orbitu_test` guarda sobras de rodadas antigas; o do GitHub nasce vazio. Teste que precisa de universo público cria o seu. Depois de cada envio à `main`, rode `npm run site:check` e confira o CI no GitHub. O script só lê, sem conta: nunca o faça gravar em produção.

## Pronto significa

Critério de aceite cumprido, testes passando, verificado em celular e desktop e nos dois temas, documentação e ADRs atualizados.
