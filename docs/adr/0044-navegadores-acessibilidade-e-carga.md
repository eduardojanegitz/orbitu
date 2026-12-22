# ADR 0044: Navegadores, acessibilidade e carga

- **Status:** Aceita em 22/12/2026
- **Data:** 2026-12-22
- **Complementa:** [plano da Fase 06](../planos/fase-06.md), [ADR 0029](0029-prova-da-fase-03.md), [ADR 0033](0033-velocidade-e-carregamento.md) e [ADR 0040](0040-metricas-e-monitoramento.md)

## Contexto

Até aqui, os testes no navegador só usavam o Chromium. Faltava saber se o app funciona no motor do iPhone e no Firefox, o que o verificador automático de acessibilidade não vê, e quantas duplas cabem nos planos gratuitos.

## O que a troca de navegador encontrou

| Problema | Quem via | Correção |
|---|---|---|
| O Safari escreve "Inglês", e o servidor, "inglês". O texto não batia, e o React redesenhava a tela inteira em Descobrir | Quem usa iPhone, em todo item sem tradução | `languageName` iguala para minúsculas |
| Com a letra do aparelho ampliada, a sinopse que passava a não caber no card não rolava pelo teclado | Quem amplia a letra e usa teclado. Só o Safari mostrou no teste | `fitText` observa também o texto, não só a caixa |
| O Zod testa se `eval` é permitido. A CSP recusava, sem quebrar nada, mas o Firefox registrava uma violação em toda tela | Só o registro do navegador | `src/instrumentation-client.ts` desliga o teste |
| Alguns testes buscavam imagens no TMDB de verdade | Só os testes | `makePair` já responde com imagens fictícias |

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Navegadores | Projetos `safari` (motor do Safari, tamanho de iPhone 15) e `firefox` no Playwright, com quase todos os testes | Só alguns testes: o defeito do idioma apareceu em um que não estaria na lista |
| No GitHub | Uma tarefa por navegador, ao lado da principal, sem somar tempo a ela | Tudo em uma tarefa: passaria de 40 minutos |
| Fora desses dois | Velocidade, push, lembretes, instalação e dois testes de notificação ficam só no Chromium, porque dependem do protocolo ou do service worker dele | Fingir o suporte: o teste provaria o fingimento |
| Service worker | Desligado nesses dois projetos: neles, ele esconde dos testes os pedidos que precisam ser simulados | Tirar a simulação de falhas de rede |
| Ruído | Safari e Firefox chamam de erro o pedido interrompido pela troca de página. Uma lista curta, em `tests/e2e/checks.ts`, ignora só essas mensagens, e nunca no Chromium | Ignorar os erros de console nesses navegadores |
| Leitor de tela | Teste novo: 21 telas com título próprio, um só título principal, níveis sem salto, e voto e mensagem nova anunciados. O leitor de verdade fica no [roteiro dos celulares](../planos/celulares.md) | Declarar conformidade só com o verificador |
| Cota do painel | Banco contra 1 GB. O texto de "Fora daqui" diz os outros dois tetos do Neon e o que acontece ao passar deles | Ler a API do Neon: mais uma chave para guardar |

## Resultado

- **Chromium:** 234 passaram e 2 foram pulados, em rodada única.
- **Firefox:** 106 passaram e 4 foram pulados. Sete falharam na rodada completa, com a máquina disputada, e passaram na repetição.
- **Safari:** 106 passaram e 4 foram pulados. Nove falharam na rodada completa: oito passaram na repetição, uma delas com o filtro de ruído corrigido, e a do treino pelo teclado passou 6 de 6 vezes depois de o teste esperar a tela ligar.
- **Primeira rodada no GitHub:** principal e Firefox passaram; no Safari, 104 passaram e 2 falharam. Os dois testes não esperavam a tela ficar pronta, e foram corrigidos na 6.4, sem mudança no app.
- Uma tecla apertada antes de a tela ligar ainda se perde, em qualquer navegador. O toque é guardado (`early-tap.ts`); a tecla, não. A pessoa aperta de novo.

## Acessibilidade

Conferido nos três motores, por teste automático: as regras automáticas de WCAG 2.2 A e AA, 320 px, texto a 200%, espaçamento, teclado, foco visível, alto contraste e movimento reduzido. Por leitura do código: arrastar sempre tem botão (2.5.7), a entrada aceita gerenciador de senha e colar (3.3.8), nenhum atalho usa letra (2.1.4), e aviso com ação não some sozinho (2.2.1).

Isso não é uma declaração de conformidade. Falta ouvir o app com VoiceOver e TalkBack em um aparelho.

## Quantas duplas cabem

Medido por `docs/experimentos/carga/medir.mjs`, com o build de produção nesta máquina, mil duplas no banco e um Postgres limitado ao tamanho do Neon gratuito (0,25 processador e 1 GB), a 2 ms do servidor.

**Uma visita** (abrir a órbita, dar dez votos, ver Nossos e a conversa) faz 45 pedidos ao servidor, tira cerca de 130 KB do banco e gasta 0,6 s de processador. Mais da metade dos pedidos adianta telas para o toque responder na hora.

**Ao mesmo tempo**, com um toque por segundo de cada pessoa:

| Duplas | Tela, mediana | Tela, 95% até | Voto, 95% até | Falhas |
|---|---|---|---|---|
| 25 | 58 ms | 159 ms | 166 ms | 0 |
| 50 | 791 ms | 1.186 ms | 1.005 ms | 0 |

**Por mês**, o que cada teto permite:

| Teto gratuito | Conta | Visitas por mês |
|---|---|---|
| Neon, 100 horas de computação | O banco fica acordado durante a visita e 5 minutos depois. Dá 13 horas por dia | **cerca de 5.000** |
| Vercel, 4 horas de processador | 0,6 s por visita aqui, contado em dobro por ser outra máquina | cerca de 12.000 |
| Vercel, 1 milhão de pedidos | 45 por visita, mais os arquivos da primeira | cerca de 20.000 |
| Neon, 5 GB de tráfego | 130 KB por visita, sem contar as cópias de segurança | cerca de 38.000 |
| Neon, 1 GB de espaço | 79 KB por dupla com uso farto | 13.000 duplas |
| Ably, 500 pessoas ativas por mês | Cada pessoa conta uma vez | 250 duplas |

O primeiro a acabar é o tempo do banco. São cerca de 170 visitas por dia: **85 duplas se cada pessoa abre o app uma vez por dia, ou 40 se abre duas.** A conta supõe visitas de 5 minutos espalhadas por 16 horas; concentradas à noite, cabem mais. É uma estimativa, não uma medição do Neon.

Ao passar das 100 horas ou dos 5 GB, o Neon suspende o banco, e o site para até o mês virar. Por isso:

- O limite diário de contas novas, na entrega 6.5, deve mirar **40 duplas ativas** na primeira etapa.
- O próximo degrau é o plano pago do Neon, cobrado pelo uso, e só com o seu "sim".
- No Neon, vale fixar o tamanho máximo em 0,25: um pico que o aumente gasta as horas mais depressa. Essa mudança é na sua conta.

## Não verificado

- iPhone e Android de verdade, VoiceOver e TalkBack: [roteiro](../planos/celulares.md).
- Service worker e push fora do Chromium.
- Carga contra a Vercel e o Neon reais, que gastaria a cota do teste fechado.
- O tempo do processador da Vercel. A conta usa o dobro do medido aqui.

## Consequências

- Texto que o navegador escreve sozinho (`Intl`) pode diferir do servidor. Ao usar um formato novo em componente do cliente, rode o teste no Safari.
- `E2E_BAY=1` dá a uma rodada banco, portas e e-mails próprios, para dois navegadores correrem juntos. Com menos de 10 GB livres, rode um por vez: com a memória cheia, os navegadores caem e o teste acusa falha falsa.
- Onde o Windows não abre o Firefox dos testes, `BROWSER_SERVER` usa os navegadores do contêiner oficial.
