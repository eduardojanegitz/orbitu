# Orbitu: segurança e privacidade

> Aprovado em 17/12/2026. Descreve controles planejados. Não é declaração de conformidade legal.
>
> **Já implementados e testados localmente:** cabeçalhos, CSP com nonce, versões fixas, auditoria de dependências e varredura de segredos (1.1); cadastro, confirmação de e-mail, recuperação, sessões, segundo fator, limites de tentativa, respostas iguais com e sem conta e logs sem dados pessoais (1.2, detalhes no [ADR 0013](adr/0013-regras-da-conta.md)); órbitas, convites, bloqueio, denúncia e teste de isolamento (1.3, [ADR 0014](adr/0014-regras-dos-convites.md)). Votos, matches e varredura de privacidade (2.2 a 2.6, [ADR 0023](adr/0023-prova-da-fase-02.md)); planos e favoritos (3.1, [ADR 0024](adr/0024-nossos-e-planos.md)); conversa, trechos de denúncia e segurança depois do fim (3.2, [ADR 0025](adr/0025-conversa.md)); tempo real, também contra o Ably real, em conta de desenvolvimento (3.3, [ADR 0026](adr/0026-tempo-real.md)). **Não testados:** login contra o Google real, envio pela Resend e qualquer coisa na Vercel. No Neon, só votos, convites e encerramento, em um projeto de testes; planos e conversa, não. O restante ainda não existe.

> **Revisão da Fase 06:** o código foi relido e três falhas médias foram corrigidas ([ADR 0043](adr/0043-revisao-de-seguranca.md)). A revisão por uma pessoa de fora ainda não foi feita ([roteiro](planos/revisao-externa.md)).

## O que protegemos, em ordem

1. Votos, lista de Talvez e progresso de cada pessoa.
2. Conversas e planos da dupla.
3. Com quem cada pessoa tem uma órbita.
4. Conta, sessão e e-mail.

## A promessa, com seus limites

A outra pessoa não vê votos, Talvez, progresso, horários nem histórico, em nenhuma tela, resposta de API, aviso, notificação ou arquivo exportado. O painel administrativo também não os mostra.

O que não podemos prometer:

| Limite | Por quê |
|---|---|
| Um match revela que os dois curtiram e, por ser imediato, quando o segundo voto chegou | É a essência do produto |
| Quem curtir tudo descobre todas as curtidas da outra pessoa | Vale para qualquer sistema de interesse mútuo. Limitar votos atrapalharia o uso normal |
| Um match que fica inativo revela que alguém mudou de ideia | Aprovado. O app não diz quem |
| Quem opera o banco tem acesso técnico aos dados | Não há criptografia de ponta a ponta. O servidor precisa comparar votos |

O último ponto deve aparecer na política de privacidade. Nenhum texto pode dizer que "ninguém consegue ver".

## Ameaças principais

| Ameaça | Controle | Fase |
|---|---|---|
| Ex-parceiro ou estranho acessa órbita trocando o id na URL | `requireOrbitAccess` em toda rota, com o mesmo 404 para proibido e inexistente; teste automático de isolamento | 01 |
| Parceiro deduz votos por resposta, aviso ou contagem | Só `discovery` lê votos; voto sem match não gera evento; teste varre respostas e eventos | 02 |
| Alguém adivinha um convite | Token de 256 bits; código de 40 bits; conta obrigatória para usar código; 10 tentativas por hora; resposta única para inválido | 01 |
| Link de convite vaza | Uso único, 7 dias, cancelável; quem convidou vê quem aceitou e pode encerrar | 01 |
| Duas pessoas aceitam juntas | Trava na órbita e vagas A e B no banco | 01 |
| Roubo de conta por senha fraca ou repetida | Mínimo de 12 caracteres, limites de tentativa, verificação de e-mail, segundo fator opcional | 01 |
| Sessão roubada usada para descobrir a senha ou o código do autenticador | 10 conferências de cada a cada 15 minutos por conta, em qualquer IP | 06 |
| Conta tomada por vínculo com Google | Vínculo automático só com e-mail verificado pelo Google e já confirmado aqui | 01 |
| Estranhos criando contas antes da abertura, ou gastando a cota do dia | Convite aberto conferido no servidor, vagas por dia com reserva e cota de e-mail para avisos de segurança | 06 |
| Alguém cadastra o e-mail de outra pessoa e espera ela confirmar | Confirmar exige a senha do cadastro; recuperar a senha expulsa o invasor e pede idade e termos de novo | 01 |
| Descobrir quem tem conta | Mesma resposta em login, cadastro e recuperação | 01 |
| Requisição forjada por outro site | Cookies `SameSite`, checagem de origem e corpo JSON | 01 |
| Script injetado por mensagem ou universo personalizado | Texto nunca vira HTML; CSP com nonce | 01 |
| Parceiro controlador ou violento | Encerrar e bloquear sem aviso específico; textos genéricos na tela bloqueada; sem confirmação de leitura nem "visto por último" | 01 a 03 |
| Celular compartilhado mostra dados | Sem dados privados no cache do service worker; saída limpa o estado local e a inscrição de push | 01 a 06 |
| Administrador abusa do acesso | Segundo fator, sem função de entrar como outro usuário, sem tela de votos ou conversas, registro de cada ação | 05 |
| Credencial vaza | Variáveis por ambiente, chaves distintas, varredura de segredos no CI | 01 |
| Dependência maliciosa | Versões fixas, lockfile, revisão de atualizações | 01 |
| Uso volumoso esgota cotas | Limites por conta e IP; 3.000 mudanças em órbitas por pessoa por dia; sem serviço com cobrança automática | 01 |

O GitHub só oferece varredura de segredos gratuita em repositórios públicos. Se o repositório for privado, usamos uma ferramenta aberta no CI.

## Matriz de permissões

| Ação | Dono do dado | Outra pessoa da órbita | Ex-participante | Administrador |
|---|---|---|---|---|
| Ver votos, Talvez, favoritos e progresso | Sim | Não | Não | Não |
| Ver conquistas e peças do planeta | Sim | Não | Não | Não |
| Ver superfície e cor do planeta | Sim | Sim | Não | Não |
| Ver matches, planos e chat | Sim | Sim | Só na exportação, por 30 dias | Não |
| Denunciar e bloquear | Sim | Sim | Por 30 dias. O formulário mostra até 20 mensagens da outra pessoa, para escolher | Não |
| Saber até onde leu a conversa | Sim | Não | Não | Não |
| Criar ou mudar plano | Sim | Sim | Não | Não |
| Apagar a própria mensagem | Sim | Não | Não | Não |
| Convidar ou cancelar convite | Quem criou a órbita | Não | Não | Não |
| Encerrar a órbita | Sim | Sim | Não | Só por moderação, com registro |
| Ver trechos denunciados | Quem denunciou | Não | Não | Moderador, com registro |
| Gerenciar catálogo | Não | Não | Não | Editor |

"Administrador" é qualquer papel do painel. A matriz por papel (Operação, Editor, Moderação e Administração) está no [plano da Fase 05](planos/fase-05.md), e a entrada, no [ADR 0036](adr/0036-papeis-e-entrada-do-painel.md): papel, senha e segundo fator, ou o painel responde 404. Toda ação, inclusive recusada, fica num registro só de acréscimo por um ano.

## Bloqueio e denúncia: limites atuais

- Quem for bloqueado não recebe aviso, mas pode deduzir: um convite que abre sem conta e aparece como indisponível depois de entrar.
- Depois que uma órbita termina, ela responde 404 a todos. Por 30 dias, as rotas em `/api/ended/[id]` ainda aceitam denúncia e bloqueio, sem devolver dados.
- Se a outra pessoa excluir a conta, não dá mais para denunciá-la. O que já foi denunciado fica guardado.
- Denúncias são atendidas no painel, em `/admin/denuncias` ([ADR 0037](adr/0037-moderacao.md)). Ler trechos pede motivo a cada vez, e tudo fica no registro. Suspender recusa sessão nova, por senha ou Google, sem mudar nada para a outra pessoa das órbitas.

## Tempo real

Cada cliente só recebe permissão de leitura no canal da órbita em que está. Só o servidor publica. Encerrar ou bloquear interrompe a publicação na hora; um token ainda válido não recebe nada novo.

- O aviso diz só "algo mudou". Voto sem match, favorito, leitura e match desfeito não geram aviso nenhum.
- O token dura até 1 hora e leva um código que só o nosso servidor liga à pessoa. A chave principal fica no servidor.
- Se a chave vazar: crie outra no painel do Ably, troque `ABLY_API_KEY` e revogue a antiga. Com ela, alguém poderia ouvir e enviar avisos, mas não ler conversas nem votos.

## Notificações

- O texto é um só para qualquer novidade e vai cifrado até o aparelho.
- A inscrição pertence à sessão: termina com ela, no banco, mesmo que o navegador guarde a cópia dele.
- O servidor só envia a endereços dos serviços de push conhecidos. Com o endereço e as chaves de um aparelho não se envia nada sem a nossa chave privada.
- O agendador dos lembretes só recebe um código aleatório e uma hora. `SCHEDULER_SECRET` vale nos dois sentidos: se vazar, troque na Vercel e na Cloudflare. Com ele dá para antecipar um lembrete de quem se conhece o código, não para ler nada.
- Se `VAPID_PRIVATE_KEY` vazar: gere outra. Todos precisam ativar os avisos de novo.

## Arquivos

Avatares são desenhos prontos, guardados pelo nome e aceitos só se estiverem na lista, sem envio de fotos. Só quem divide a órbita recebe o avatar; preferências nunca saem da própria conta. O treino não envia nem guarda nenhum voto. Quando houver envio (Fase 05): tipo real conferido, imagem recodificada no servidor para remover metadados e código escondido, limite de tamanho e dimensões, bucket privado, URL assinada de curta duração e cota por pessoa.

## Resposta a incidentes

Passo a passo no [guia de operação](operacao.md). Em resumo:

1. **Conter:** trocar a credencial afetada, encerrar sessões ou desligar a função.
2. **Preservar:** guardar registros e horários sem copiar dados privados.
3. **Avaliar:** quais dados, quantas pessoas, por quanto tempo.
4. **Comunicar:** informar o responsável na hora. A LGPD prevê aviso à ANPD e às pessoas quando há risco relevante; prazo e forma entram na consulta jurídica.
5. **Corrigir e registrar:** teste que reproduz a falha e nota do que mudou.

## Dados coletados

| Dado | Para quê | Com quem é compartilhado |
|---|---|---|
| E-mail, nome, senha protegida por hash ou id do Google | Conta | Neon, Resend (e-mail), Google |
| Confirmação de idade e aceite dos termos | Regras de acesso | Neon |
| Votos, favoritos, matches, planos (com o fuso de quem marcou), mensagens, reações e posição de leitura | Funcionamento do produto | Neon |
| Superfície e cor do planeta, conquistas e peças, sem data nem órbita | Funcionamento do produto | Neon |
| Escolha de som e vibração, ligados ou não | Funcionamento do produto. Os três votos soam iguais e o som nunca diz qual foi o voto | Neon e cookie no aparelho |
| IP e dispositivo da sessão | Segurança | Neon, Vercel |
| IP e código da pessoa com uma órbita aberta, id da órbita e hora de cada mudança visível | Atualização ao vivo | Ably |
| Contador de erros de tela, por dia, tipo e tela, sem pessoa. O endereço IP só limita a quantidade, cifrado, por uma hora | Corrigir defeitos | Neon |
| Código e hora do lembrete | Avisar perto do horário | Neon; Cloudflare, sem ligação com a conta |
| Inscrição de push e hora de cada aviso | Avisos escolhidos pela pessoa | Neon; serviço de push do navegador (Google, Apple, Mozilla ou Microsoft) |

As bases legais serão definidas na consulta jurídica.

## Logs e observabilidade

**Permitido:** rota sem parâmetros, status, duração, código de erro, id aleatório da requisição.

O console de produção descarta a mensagem de todo erro e mantém tipo, código e linhas do código: a mensagem do Prisma repete valores da consulta.

**Proibido:** voto, título do item votado, mensagem, e-mail, nome, token, código de convite, corpo de requisição, gravação de sessão.

Erros do navegador chegam só como tipo, tela sem ids e versão, sem cookie e sem a mensagem ([ADR 0045](adr/0045-copias-recuperacao-e-operacao.md)). Registrar a rota de voto junto com o id da pessoa já revelaria atividade, então o id da pessoa não entra.

## Cache

Respostas autenticadas usam `Cache-Control: private, no-store`. Só catálogo público e arquivos estáticos podem ser compartilhados entre pessoas.

No aparelho, o service worker guarda só a tela "sem internet", com o estilo e a letra dela, pedida sem cookies ([ADR 0042](adr/0042-app-instalavel.md)). `tests/e2e/install.spec.ts` confere tudo o que o navegador guarda, durante o uso e depois de sair.

## Retenção

Prazos no [ADR 0011](adr/0011-retencao.md). Exclusão de conta e destino de denúncias no [ADR 0017](adr/0017-exclusao-de-conta.md). O arquivo exportado traz só os votos e os favoritos de quem pediu, além de matches, planos e conversas das suas órbitas, inclusive das encerradas há menos de 30 dias. A posição de leitura é só a de quem pediu. Ao excluir a conta, as mensagens ficam para a outra pessoa até a órbita ser apagada.

## Idade e legislação

A análise está no [ADR 0010](adr/0010-idade.md). A autodeclaração não é método confiável para a ANPD e só aparece na faixa de baixo risco. O Orbitu pode se enquadrar nela, mas o visual lúdico, o chat e os universos personalizados pesam contra.

A [avaliação de risco](juridico/avaliacao-de-risco.md) e o [material da consulta](juridico/consulta.md) estão escritos, ainda sem leitura de um profissional.

**Antes de abrir ao público:** consulta a um profissional sobre ECA Digital, LGPD, política de privacidade e retenção. A ANPD informou prazo de adaptação até 17/03/2027.

## Condições para cada passo

| Antes de | É preciso |
|---|---|
| Outra pessoa usar cadastro por senha | Domínio próprio verificado na Resend e a trava de convite no ar ([ADR 0046](adr/0046-dominio-email-e-entrada.md)) |
| Qualquer dado real | Backup e restauração testados |
| Fim da Fase 01 | Testes de isolamento, convite e sessão |
| Fim da Fase 02 | Teste de concorrência com Prisma e Neon; varredura de privacidade |
| Lançamento | Consulta jurídica, revisão de segurança e nova análise de RLS |

## Fontes oficiais consultadas em 17/12/2026

- [Lei 15.211/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm) e [Decreto 12.880/2026](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/Decreto/D12880.htm) (decreto lido até o art. 32)
- Guias da ANPD "Mecanismos de aferição de idade" (dez/2026) e "Fornecedores: escopo e obrigações gerais do ECA Digital" (out/2026), trechos relevantes, a partir de [gov.br/anpd](https://www.gov.br/anpd/pt-br/assuntos/eca-digital)
- [Nota do governo sobre o guia e o prazo](https://www.gov.br/secom/pt-br/acompanhe-a-secom/noticias/2026/12/anpd-publica-guia-sobre-mecanismos-de-afericao-de-idade-e-estende-prazo-para-plataformas-se-adaptarem)
- [Termos da Vercel](https://vercel.com/legal/terms), [Better Auth 2FA](https://www.better-auth.com/docs/plugins/2fa), [Better Auth: limites](https://www.better-auth.com/docs/concepts/rate-limit), [Ably: permissões](https://ably.com/docs/auth/capabilities), [Resend: domínio de teste](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)
