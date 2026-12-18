# Plano da Fase 03, Shared Universe

> **Status:** aprovado em 18/12/2026, com as sete recomendações. Contas externas, o agendador e qualquer publicação ainda pedem autorização própria.

**Objetivo:** o match vira programa. A dupla conversa, marca quando ver e é lembrada.

## Já decidido

Não volta à discussão: o Ably só avisa e o conteúdo vem da nossa API ([ADR 0004](../adr/0004-outbox-e-ably-como-aviso.md)); só o servidor publica; comemoração só para quem completou o par (regra 17); qualquer um cria, muda ou desmarca plano, e isso aparece na conversa (regra 21); tela bloqueada com texto genérico (regra 25); prazos de retenção ([ADR 0011](../adr/0011-retencao.md)); telas dos [wireframes](../wireframes/index.html).

## Entregas

| Entrega | Conteúdo | Aceite | Serviço externo |
|---|---|---|---|
| 3.1 Nossos e planos | Navegação Descobrir, Nossos, Chat e Você; detalhe do match; criar, mudar e desmarcar plano; realizado; filtros; favoritos | Duas mudanças simultâneas no mesmo plano: nenhuma some sem aviso. Cada pessoa vê a hora no próprio fuso | Nenhum |
| 3.2 Conversa | Mensagens, emojis, reações, cards de match e plano, não lidas, histórico, reenvio, apagar a própria, denunciar trechos | Reenviar não duplica; ninguém cria card de sistema; os matches da Fase 02 ganham card | Nenhum |
| 3.3 Tempo real | Publicação dos avisos, token temporário, reconexão | Nenhuma mensagem se perde ao reconectar; encerrar interrompe os avisos na hora; nenhum aviso leva conteúdo | Ably gratuito |
| 3.4 Notificações | Avisos no app, push, categorias, instalação no celular | Texto sem nome nem título; desligar uma categoria vale na hora; sair da conta remove a inscrição do aparelho | Serviço de push do navegador |
| 3.5 Lembretes | Experimento do agendador e, se aprovado, lembrete de plano | Mudar, desmarcar ou encerrar atualiza ou cancela o lembrete; entrega repetida não notifica duas vezes | Cloudflare gratuito, se aprovado |
| 3.6 Prova final | Varredura de privacidade ampliada, concorrência, reconexão, acessibilidade | Critérios da fase cumpridos | Os anteriores |

Na 3.1, o chat só entra na navegação quando existir, para não haver botão sem função. Da mesma forma, "lembrar" só aparece no plano na 3.5.

## Decisões aprovadas

Vale a opção marcada como recomendada.

### 1. O card do match na conversa

O blueprint pede um card automático. Hoje a lista de matches não mostra a hora, porque ela diz quando alguém votou. Em uma conversa com horários, a posição do card revela isso de forma aproximada.

- **Card na ordem da conversa, sem hora própria (recomendado).** Cumpre o blueprint. O match já é imediato para quem o completa.
- **Card só no dia seguinte.** Esconde melhor, mas tira a graça e confunde.
- **Sem card automático.** Contraria o blueprint.

### 2. Match desfeito e refeito

- **Desfeito:** o card muda para "Este match não está mais ativo.", sem mensagem nova, aviso nem notificação. A mudança aparece quando a tela for aberta ou atualizada, e não ao vivo.
- **Refeito:** o mesmo card volta ao normal. Sem card novo nem notificação, como já aprovado para a comemoração.
- **Com plano marcado:** retirar o like avisa antes que o plano será desmarcado. O que já foi realizado continua registrado.

A alternativa é atualizar ao vivo. É mais imediato, mas mostra à outra pessoa o momento exato em que alguém mudou de ideia.

### 3. Favoritos

- **Pessoais e privados (recomendado).** Cada pessoa marca os seus; a outra nunca sabe.
- **Compartilhados.** Servem de "prioridade da dupla", mas tirar a estrela que o outro pôs vira um recado.

### 4. Limites da conversa

Sem "visto", sem "digitando", sem "online" e sem edição. Apagar a própria mensagem deixa "Mensagem apagada" para os dois. Até 2.000 caracteres e um conjunto de seis reações. A tela informa que a conversa é privada da dupla, sem dizer que ninguém mais tem acesso técnico.

Os indicadores de presença são comuns em outros apps, mas servem a quem controla ou cobra o outro.

### 5. Denúncia depois do fim

Hoje, encerrada a órbita, não dá mais para denunciar nem bloquear. Com conversa, isso pesa mais: quem agride pode encerrar primeiro.

- **Permitir denunciar e bloquear por 30 dias depois do fim (recomendado).** É o mesmo prazo em que os dados ainda existem.
- **Manter como está.** Mais simples, e desprotege quem foi ofendido.

### 6. Instalação no celular antecipada

No iPhone, o push só funciona com o site adicionado à Tela de Início, segundo a [página da Apple de 2023](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), a mais recente que conseguimos ler. Isso estava na Fase 06.

- **Trazer só o mínimo para a 3.4 (recomendado):** manifesto, ícone e um service worker que recebe push, sem cache nenhum.
- **Push sem iPhone até a Fase 06.**

### 7. Agendador dos lembretes

| Opção | Precisão | Problema |
|---|---|---|
| Alarme da Cloudflare (recomendado, com experimento) | A medir. Entrega ao menos uma vez e repete se falhar | Mais um serviço. Não confirmamos se o plano gratuito pede cartão |
| Vercel Schedules | Até 15 minutos de variação | Continua em beta, o que o projeto não aceita |
| Cron diário da Vercel | Uma vez por dia, em uma janela de uma hora | Só permite "vocês têm plano hoje" |

O alarme receberia apenas um código aleatório, sem nomes, títulos nem ids de conta. Se pedir cartão ou falhar no experimento, o plano B é o aviso diário, com a limitação escrita na tela. A decisão final vem na 3.5; agora basta aprovar o experimento, que pede sua autorização de novo ao criar a conta.

## Limites conferidos em 18/12/2026

| Serviço | Plano gratuito |
|---|---|
| Ably | Sem cartão; 500 pessoas ativas por mês, 500 conexões simultâneas, 6 milhões de mensagens. Acima disso restringe, não cobra. Não permite escolher a região dos dados |
| Cloudflare | 100 mil requisições por dia, alarmes incluídos. Acima disso falha, não cobra |
| Vercel Hobby | Uma região; São Paulo disponível. Cron uma vez por dia |

A permissão `message-subscribe` do Ably também deixa reler avisos recentes do canal. Por isso eles continuam sem conteúdo, só com tipo e id.

## Riscos

- **Sem endereço público, parte não pode ser provada:** push em celular real e o agendador chamando o app exigem HTTPS acessível pela internet. Até lá, a prova é local. Um preview na Vercel resolveria; seria uma publicação, com aprovação própria, e pode ser decidido na 3.4.
- **Conversa aumenta a responsabilidade:** ferramenta para analisar denúncias e desfazer bloqueio continuam obrigatórias antes de usuários reais.
- **Novo dado sensível:** mensagens, favoritos e inscrições de push entram na exportação, na exclusão de conta e na varredura de privacidade na mesma entrega em que nascem.
- **Horário de verão e fusos:** o plano guarda o instante em UTC e o fuso de quem marcou, com testes nas viradas.

## Fora da fase

Constelação, conquistas, sons e estatísticas (04); painel e moderação (05); cache offline e auditorias (06); chamadas e envio de arquivos.
