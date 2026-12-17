# Orbitu: instruções para o Claude Code

Descoberta privada de interesses entre duas pessoas que já se conhecem. LIKE + LIKE = match. Responda em português brasileiro.

**Estado:** Fase 00 concluída, aguardando aprovação final. Não inicie a Fase 01 sem um "aprovo" do responsável. Atualize esta linha a cada fase.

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
- Só o módulo `discovery` lê votos.
- Nenhum texto insinua se, quando ou como a outra pessoa votou. Match inativo: "Este match não está mais ativo."
- Não escreva que "ninguém consegue ver": quem opera o banco tem acesso técnico.

## Segurança

- Todo acesso a órbita passa por `requireOrbitAccess`, com identidade vinda da sessão. Nunca confie em id enviado pelo cliente. Proibido e inexistente devolvem o mesmo 404.
- Transação que muda voto, participante ou estado começa travando a linha da órbita. Nenhuma chamada externa dentro dela.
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
- Mascotes: Planeta e Estrela, sem nomes aprovados. Emoji não os substitui.
- Respeite `prefers-reduced-motion`; todo gesto tem botão e teclado. Sem mascote nem humor em segurança, exclusão, bloqueio e denúncia.

## Comandos

```powershell
node docs/design-system/contrast.js
node docs/wireframes/check.js
bash docs/experimentos/voto-concorrente/rodar.sh
```

Os protótipos abrem pelo servidor `brand-board` de `.claude/launch.json`. Ainda não há `package.json`; acrescente aqui os comandos de build e teste na entrega 1.1.

## Pronto significa

Critério de aceite cumprido, testes passando, verificado em celular e desktop e nos dois temas, documentação e ADRs atualizados.
