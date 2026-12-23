# Orbitu: arquitetura

> Aprovada em 17/12/2026. Implementado até agora: a base (1.1), o módulo `identity` (1.2), o módulo `orbits` (1.3), e treino, perfil e preferências (1.4), a landing (1.5), exportação, exclusão de conta e limpeza diária (1.6), o módulo `catalog` (2.1), o módulo `discovery` (2.2 a 2.6), o módulo `planning` (3.1), o módulo `chat` (3.2) e o tempo real (3.3). O restante é plano. As decisões ficam em [docs/adr](adr/README.md); ameaças e privacidade, em [SECURITY.md](SECURITY.md). O modelo é conceitual: o schema definitivo nasce em cada fase.

## Visão geral

```mermaid
flowchart LR
  B["Navegador (PWA)"] -->|HTTPS| N["Next.js na Vercel"]
  N --> D["Módulos de domínio"]
  D -->|Prisma| P[("Neon PostgreSQL")]
  D -->|após o commit| A["Ably"]
  A -->|"aviso: algo mudou"| B
  D --> R["Resend"]
  N --> S["Erros de tela (Neon)"]
  T["TMDB"] -->|sincronização no servidor| D
  C["Cron diário"] --> N
```

O Neon é a única fonte da verdade. O Ably só avisa que algo mudou; o navegador busca o conteúdo na API, que verifica a permissão.

## Organização do código

```text
src/
  app/                 páginas e Route Handlers (finos: validam, chamam o domínio, respondem)
  modules/
    identity/          conta, perfil, preferências, exclusão, exportação
    orbits/            órbitas, participantes, convites, bloqueio
    catalog/           universos, categorias, itens, sincronização TMDB, listas prontas, escolha do universo e universos da órbita
    discovery/         votos e matches
    planning/          planos, realizado e a lista Nossos
    planet/            planeta da pessoa e conquistas
    chat/              conversa, cards, reações, não lidas e trechos de denúncia
    notifications/     avisos no aparelho
    staff/             painel: papéis, entrada com segundo fator e registro (Fase 05)
  platform/            banco, outbox, limites, logs, e-mail, tempo real
  ui/                  design system e mascotes
  i18n/                textos da interface
  proxy.ts             política de segurança de conteúdo, com nonce por requisição
```

- Só o módulo dono escreve nas próprias tabelas. Os outros usam suas funções públicas.
- Só `discovery` lê a tabela de votos. Uma regra de lint impede a importação por outros módulos.
- Um módulo só é criado na fase que precisa dele.

## Modelo conceitual

```mermaid
erDiagram
  USER ||--o{ ORBIT_MEMBER : participa
  ORBIT ||--|{ ORBIT_MEMBER : "vagas A e B"
  ORBIT ||--o{ INVITE : emite
  ORBIT ||--o{ VOTE : contem
  ORBIT_MEMBER ||--o{ VOTE : registra
  UNIVERSE ||--o{ ITEM : agrupa
  ORBIT ||--o{ UNIVERSE : "cria (personalizado)"
  ITEM ||--o{ VOTE : recebe
  ITEM ||--o{ MATCH : origina
  ORBIT ||--o{ MATCH : compartilha
  MATCH ||--o| PLAN : agenda
  ORBIT ||--o{ MESSAGE : conversa
  MATCH ||--o{ MESSAGE : "vira card"
  MESSAGE ||--o{ MESSAGE_REACTION : recebe
  ORBIT ||--o{ OUTBOX_EVENT : publica
  SESSION ||--o| PUSH_SUBSCRIPTION : avisa
  USER ||--o{ BLOCK : bloqueia
  USER ||--o{ ACHIEVEMENT : conquista
  USER ||--o{ REPORT : denuncia
```

| Entidade | Regras que o banco garante | Fase |
|---|---|---|
| ORBIT | Estado PENDING (uma pessoa, convite em aberto), ACTIVE (exatamente duas) ou ENDED. Aceita votos em PENDING e ACTIVE. O tipo não altera permissões | 01 |
| ORBIT_MEMBER | Chave (órbita, vaga), com vaga A ou B: nunca três pessoas. Único (órbita, usuário) | 01 |
| INVITE | Só o hash do token e do código; um convite aberto por órbita; uso único | 01 |
| BLOCK | Único (quem bloqueia, quem foi bloqueado) | 01 |
| REPORT | Motivo e trechos escolhidos por quem denuncia | 01 |
| UNIVERSE, ITEM | Único (fonte, id externo): sincronizar de novo não duplica. Universo personalizado pertence a uma órbita | 02 |
| VOTE | Único (órbita, vaga, item); LIKE, DISLIKE ou MAYBE; guarda só o valor atual, sem histórico | 02 |
| MATCH | Único (órbita, item); `matchStatus` e `experienceStatus` separados | 02 |
| OUTBOX_EVENT | Gravado na mesma transação da mudança que o originou. Guardado por 7 dias | 02 |
| PLAN | Um por match; instante em UTC, fuso de quem marcou e uma versão que muda a cada gravação ([ADR 0024](adr/0024-nossos-e-planos.md)) e serve de código do lembrete ([ADR 0028](adr/0028-lembretes.md)) | 03 |
| FAVORITE | Único (match, vaga); sem data. Sai com a pessoa | 03 |
| MESSAGE | Posição única na órbita; código do cliente único por pessoa, para reenvio seguro; campos conferidos por tipo; um só card por match ([ADR 0025](adr/0025-conversa.md)) | 03 |
| MESSAGE_REACTION | Uma por pessoa em cada mensagem, entre seis | 03 |
| REPORT_EXCERPT | Cópia do texto no momento da denúncia | 03 |
| PUSH_SUBSCRIPTION | Uma por sessão; sai com ela. Não há tabela de avisos: a conversa já os guarda ([ADR 0027](adr/0027-notificacoes.md)) | 03 |
| ACHIEVEMENT | Única (pessoa, conquista); sem data nem órbita. Sai com a conta ([ADR 0032](adr/0032-planeta-e-conquistas.md)) | 04 |

Guardar só o voto atual elimina um histórico sensível que o produto não usa.

## Voto e match

```mermaid
sequenceDiagram
  participant L as Lia
  participant API as API
  participant DB as Neon
  participant AB as Ably
  participant T as Téo
  L->>API: voto (órbita, item, LIKE)
  API->>DB: trava a órbita e confere participação
  API->>DB: grava o voto
  API->>DB: os dois curtiram? ativa o match e grava o evento
  DB-->>API: commit
  API-->>L: voto salvo e, se houver, o match
  API->>AB: "algo mudou" (só o id do aviso)
  AB-->>T: aviso
  T->>API: busca o match
```

1. A transação começa travando a linha da órbita (`FOR UPDATE`). Só duas pessoas disputam essa trava, então a espera é desprezível, e ela também ordena aceite e encerramento.
2. Se os dois curtem, o match é criado ou reativado. Se um like é retirado, ele fica inativo. Repetir o mesmo voto não gera nada.
3. **Voto sem match não gera evento.** A outra pessoa não recebe nenhum sinal, nem técnico.
4. O evento é publicado logo após o commit. Se falhar, fica pendente e sai na próxima mudança visível da órbita ou no cron diário. Um voto secreto nunca solta um aviso parado ([ADR 0026](adr/0026-tempo-real.md)).

O experimento [voto-concorrente](experimentos/voto-concorrente/rodar.sh) testou essa regra em PostgreSQL 17 local. Duas pessoas curtiram os mesmos 500 itens ao mesmo tempo:

| | Matches encontrados |
|---|---|
| Sem trava | 27 de 500 |
| Com trava | 500 de 500 |

O teste marca os votos para o mesmo instante e insere uma pausa de 2 ms, então exagera a frequência real da falha. Em 4.000 mudanças aleatórias com 16 conexões, houve 0 inconsistências entre votos, matches e eventos. Em 91 convites disputados por 8 pessoas, 0 resultados errados. Com Prisma, o resultado se repetiu no banco local (500 de 500 com trava, 104 sem; [ADR 0019](adr/0019-votos-e-matches.md)). Com 33 ms de rede simulada, 200 de 200. No Neon, em São Paulo, 200 de 200 ([ADR 0023](adr/0023-prova-da-fase-02.md)).

## Convite

- O link leva o token depois de `#`, que o navegador não envia ao servidor: ele não aparece em logs de acesso nem no cabeçalho Referer. A página o troca por um cookie `HttpOnly` de curta duração, que sobrevive ao cadastro.
- O código digitável tem 8 caracteres de um alfabeto de 32 (40 bits), como `ORB-7K4M-Q2XP`. Quatro dígitos dariam só 10 mil combinações.
- O aceite trava a órbita, confere bloqueio e autoconvite, consome o convite e ocupa a vaga B em uma transação.
- Cada par de pessoas tem no máximo uma órbita ativa, garantido por uma coluna única no banco.
- Link e código são calculados a partir do id do convite e do segredo do servidor, então a tela pode mostrá-los de novo sem que o banco os guarde ([ADR 0014](adr/0014-regras-dos-convites.md)).

## Ambientes

| | Banco | Integrações |
|---|---|---|
| Desenvolvimento | PostgreSQL 17 em Docker | Simuladas ou chaves de teste |
| CI | PostgreSQL descartável | Simuladas |
| Preview | Branch Neon próprio, com dados fictícios | Chaves de teste |
| Produção | Branch principal do Neon | Chaves de produção, só neste ambiente |

Migrations de produção rodam em etapa manual e separada do deploy. A aplicação usa a conexão com pool; as migrations, a direta.

## Limites gratuitos que moldam o desenho

Conferidos na documentação oficial em 17/12/2026.

| Serviço | Limite | Consequência |
|---|---|---|
| Vercel Hobby | Uso pessoal ou não comercial, por contrato | Qualquer receita exige plano pago |
| Vercel Cron (Hobby) | Uma vez por dia, dentro da hora marcada | Serve para limpeza, não para lembretes |
| Neon Free | 100 CU-h por mês; suspende após 5 min parado; 6 h de histórico | Nada de consulta periódica curta; backup próprio antes de usuários reais |
| Ably Free | 6 milhões de mensagens por mês, 500 conexões | Suficiente; avisos pequenos |
| Resend Free | 100 e-mails por dia, 3.000 por mês | Vagas de cadastro por dia; links param em 80% da cota ([ADR 0046](adr/0046-dominio-email-e-entrada.md)) |
| Resend sem domínio | Só envia para o e-mail do dono da conta | **Cadastro por senha de outras pessoas exige domínio próprio** |
| Cloudflare Workers Free | 100 mil requisições por dia; Durable Objects com SQLite incluídos | Lembretes: um alarme por plano, em `workers/reminders` |
| TMDB | Uso não comercial, cache de até 6 meses, atribuição | Ressincronizar antes disso; imagens sem filtro nem recorte automático |
| Neon Free (espaço) | 1 GB por projeto | O painel mostra o uso em Saúde ([ADR 0040](adr/0040-metricas-e-monitoramento.md)) |
| Neon Free (tráfego) | 5 GB por mês; passando, o banco para até o mês virar | As horas de computação acabam antes: cerca de 40 duplas ativas ([ADR 0044](adr/0044-navegadores-acessibilidade-e-carga.md)) |

## Cache e uso offline

- Resposta autenticada nunca entra em cache compartilhado (`private, no-store`).
- O catálogo público pode ser cacheado no servidor e renovado a cada sincronização.
- O service worker guarda só arquivos estáticos e uma tela de "sem conexão". **Não há voto offline**, pois comprometeria a consistência dos matches.

## Deploy, backup e recuperação

1. O CI passa: instalação reproduzível, lint, tipos, testes, build e validação de migrations.
2. O preview usa o próprio banco. Produção só com aprovação do responsável.
3. Migrations aditivas primeiro; remoção de coluna só em um deploy posterior. Assim, voltar à versão anterior do app não exige desfazer o banco.
4. Depois do deploy: conferir saúde, login, leitura de órbita e erros de tela em `/admin/saude`.
5. Antes de usuários reais: backup diário criptografado fora do Neon, guardado por 14 dias, com restauração testada. `npm run backup:daily` guarda as cópias no computador do responsável ([guia de operação](operacao.md)).

## Quando uma cota acaba

| Serviço | Comportamento |
|---|---|
| Ably | Votos e mensagens continuam salvos. O app avisa que a atualização automática parou e oferece atualizar |
| Agendador (Cloudflare) | O plano vale sem lembrete; a tarefa diária agenda o que faltou |
| Serviço de push | O aviso se perde, sem nova tentativa; os contadores no app continuam |
| Resend | Cadastro e recuperação avisam antes do envio; Google continua |
| TMDB | Usa o catálogo já sincronizado e registra a falha |
| Neon | O app fica indisponível, com mensagem clara e sem simular dados |
| R2 | Novos envios são recusados antes do limite gratuito |

## Pontos a lembrar nas próximas fases

- Um toque em botão antes de o JavaScript carregar é guardado e entregue quando a tela fica pronta ([ADR 0023](adr/0023-prova-da-fase-02.md)). Os tempos foram medidos com aparelho lento simulado; falta um celular real.
- A constelação é derivada dos matches; não precisa de tabela própria.
- Conversa é uma por órbita, então a órbita já a identifica.

## Testes

| Camada | Ferramenta | Foco |
|---|---|---|
| Domínio | Vitest com PostgreSQL real | Concorrência, regras de match, isolamento |
| API | Vitest | Toda rota com id de órbita recusa estranho e ex-participante |
| Jornada | Playwright com duas sessões | Convite, aceite, voto, match, reconexão |
| Acessibilidade | Axe no Playwright e revisão manual | WCAG 2.2 AA |
| Privacidade | Teste que varre respostas, eventos e logs | Nenhum dado de voto da outra pessoa |
