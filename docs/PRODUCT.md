# Orbitu: produto

> Aprovações registradas até 17/12/2026. O texto original do escopo está em [BLUEPRINT.md](BLUEPRINT.md).

## Visão

Orbitu ajuda duas pessoas que já se conhecem a descobrir o que as duas querem fazer. Cada uma vota sozinha em conteúdos. Só quando as duas curtem o mesmo, acontece um match.

**O problema:** "o que a gente faz hoje?" costuma acabar em quem insiste mais ou em ninguém sugerir nada.
**A aposta:** votar em segredo deixa as pessoas mais sinceras, e o match vira um plano.

**Público:** casais, amigos, familiares e outros vínculos, com 18 anos ou mais. A comunicação nunca presume romance.

**Não é:** aplicativo de namoro, lugar para conhecer desconhecidos, rede social pública, streaming ou clone do Tinder.

**Modelo:** gratuito, sem anúncios, assinaturas ou pagamentos.

## Estrutura

| Área | Conteúdo |
|---|---|
| Público | Landing, privacidade, cadastro, entrada, convite recebido |
| Descobrir | Cards, filtros, universos, Talvez, meus votos |
| Nossos | Matches, planos e realizados |
| Chat | Conversa da órbita |
| Você | Perfil, preferências, notificações, segurança, órbitas |

A órbita ativa aparece no topo de todas as áreas internas. Os fluxos estão nos [wireframes navegáveis](wireframes/index.html).

## Jornada principal

1. **Quem convida:** landing, cadastro, verificação, treino, criar órbita, convidar, começar a votar.
2. **Quem recebe:** convite, cadastro, verificação, aceite explícito, votar.
3. **Os dois:** match, plano, conversa, Nossos.

## Regras de negócio

### Órbitas e convites

1. Uma órbita tem no máximo duas pessoas. Fica em espera até o aceite e só então é ativa.
2. Cada pessoa pode ter várias órbitas, e nada passa de uma para outra.
3. Cada par de pessoas tem no máximo uma órbita ativa.
4. Tipos: Casal, Amizade, Família e Personalizado. O tipo muda a apresentação, nunca permissões.
5. O convite vale 7 dias, serve para uma pessoa e pode ser cancelado. Link, QR Code e código levam ao mesmo convite.
6. Expirado, cancelado ou usado mostra a mesma mensagem.
7. O convite não informa se já existem votos.
8. Aceitar é sempre um gesto próprio. Criar conta ou entrar não aceita nada.
9. É possível votar antes do aceite. Ao convidar outra pessoa, o app pergunta se mantém ou apaga os votos.
10. Qualquer um pode encerrar. A órbita sai do app na hora, pode ser exportada por 30 dias e depois é apagada.
11. Bloquear encerra a órbita e impede novos convites, sem informar o bloqueio.

### Votos

12. Três opções: Curtir, Não curtir e Talvez, por gesto, botão ou teclado.
13. A outra pessoa não vê votos, Talvez, progresso, conclusão, horários nem histórico. Nenhum texto do app insinua isso.
14. A ordem é aleatória e estável: continua igual entre dispositivos, sem repetir cards votados.
15. O Talvez fica em uma lista privada, pode ser revisto e nunca gera match.

### Matches

16. Só Curtir dos dois gera match, um único por órbita e conteúdo.
17. A comemoração só aparece depois da confirmação do servidor, e só para quem completou o par. A outra pessoa encontra o match na lista.
18. Validade (ativo, inativo) e experiência (pendente, planejado, realizado) são estados separados.
19. Retirar um like de um match pede confirmação e o deixa inativo. O histórico permanece, e o app não diz quem mudou nem o novo voto.
20. Se os dois voltarem a curtir, o mesmo match é reativado, com a mesma comemoração e sem dizer que voltou.
21. Qualquer um pode criar, mudar ou desmarcar um plano, e marcar ou desfazer o realizado. A mudança aparece na conversa, com quem a fez. Se os dois mudarem juntos, quem salvar depois é avisado. Desfazer o match desmarca o plano, com aviso antes; o realizado continua registrado. Favoritos são de cada pessoa: a outra nunca sabe.

### Conversa

- Cada órbita tem uma conversa, que começa com o aceite. Não há "visto", "digitando", "online" nem edição.
- Apagar vale só para a própria mensagem e deixa "Mensagem apagada" para os dois.
- Cada match tem um card, sem hora. Se o match for desfeito, o card muda de estado, sem mensagem nova.
- O contador de não lidas é só de quem o vê.
- A denúncia leva uma cópia só das mensagens marcadas por quem denuncia. Denunciar e bloquear valem por 30 dias depois do fim.

### Céu da órbita

- Os mesmos matches de Nossos, como constelação, uma por temporada. Nossos alterna entre Lista e Céu.
- Cada episódio tem um lugar fixo, que não diz quando o match aconteceu.
- A estrela mostra o estado: sem data, planejado, realizado ou não mais ativo.
- O resumo usa só matches: quantos são, quantos já foram vistos e qual temporada mais rendeu.

### Planeta e conquistas

- Cada pessoa tem um planeta em Você, com 4 superfícies e 4 cores livres desde o início. Não é o mascote.
- Oito conquistas, cada uma com uma figurinha que coloca uma peça no planeta. A lista e os critérios estão no [plano](planos/fase-04.md).
- Conquista não se repete nem se perde. Sem prazo, sequência, ranking nem contagem do que falta, e nenhuma pede curtidas.
- A outra pessoa vê só a superfície e a cor, no horizonte do céu. Conquistas e peças são só do dono.
- O aviso aparece uma vez, dentro do app, para quem agiu. A outra pessoa encontra as dela em Você.

### Modo surpresa

- Sorteia entre os matches ativos e sem data, ou entre os já realizados, para rever. Dá para escolher a temporada.
- Todos têm a mesma chance, e nenhum repete até todos saírem. Fechar a tela recomeça.
- O servidor sorteia; a roda só mostra o resultado. Com um match só, não há sorteio.
- Só quem girou vê, e nada é salvo. A pessoa pode marcar o plano ou levar um texto pronto à conversa, que ela mesma envia.

### Conta, idade e avisos

22. O cadastro exige declarar 18 anos ou mais. Guardamos só a confirmação e o momento ([ADR 0010](adr/0010-idade.md)). Quando os textos mudam de sentido, o app pede novo aceite; quem recusa ainda baixa os dados e exclui a conta ([ADR 0047](adr/0047-privacidade-termos-e-idade.md)).
23. O onboarding é "Aprender jogando": três votos de treino, match de treino, privacidade e criação da órbita. Pode ser pulado e revisto. Nada dele é salvo.
24. O perfil só é visível para quem divide uma órbita. Não há busca de pessoas.
25. O pedido de notificação aparece na tela do convite. A tela bloqueada mostra texto genérico, sem nome, título nem hora. Cada pessoa liga ou desliga match, mensagens (com planos e convites) e lembretes. Voto sem match, favorito, leitura, reação e match desfeito nunca avisam.
26. Sinopse e imagem podem ser ocultadas, por escolha de cada pessoa, e mostradas item a item. Os títulos continuam visíveis.

## Roadmap e critérios de aceite

Cada fase termina com demonstração e aprovação. Em todas valem os [critérios permanentes](#critérios-permanentes).

### Fase 00, Foundation

Identidade, protótipo, design system, wireframes, arquitetura, segurança e documentação.

### Fase 01, First Orbit

**Objetivo:** duas pessoas reais conseguem formar uma órbita privada.

| Entrega | Conteúdo | Aceite |
|---|---|---|
| 1.1 Base | Projeto, CI, banco local, design system em React, temas | Build e testes passam no CI; catálogo igual ao aprovado |
| 1.2 Conta | Google, senha, verificação, recuperação, sessões, segundo fator | Tentativas limitadas; mesmas respostas para e-mail com e sem conta |
| 1.3 Órbitas | Criar, convidar, aceitar, encerrar, bloquear, denunciar | 8 aceites simultâneos resultam em um; estranho recebe 404 em toda rota |
| 1.4 Onboarding | Treino, caminho curto do convidado, preferências, perfil | Dá para pular e rever; funciona por teclado e com movimento reduzido |
| 1.5 Landing | "Dois mundos se aproximam", com baralho jogável | Rolagem normal; metas de desempenho no celular |
| 1.6 Dados | Exportar e excluir conta | Exportação não contém voto da outra pessoa; exclusão encerra órbitas |

**Riscos:** e-mail de terceiros depende de domínio próprio; a landing pode consumir tempo demais.
**Fora da fase:** catálogo real e votos reais. Descobrir mostra um estado "em breve" honesto.

### Fase 02, Discover Together

**Objetivo:** do primeiro card ao primeiro match verdadeiro.
**Entregas:** sincronização TMDB, universo Friends, filtros, cards, votos, Talvez, revisão, matches, celebração e spoilers.
**Aceite:**

- O teste de votos simultâneos passa com Prisma e Neon, sem match perdido ou duplicado.
- Sincronizar duas vezes não cria nem altera registros sem necessidade.
- A varredura de privacidade não acha voto alheio em respostas, eventos ou logs.
- Título ou sinopse sem tradução aparece no original, com indicação.

### Fase 03, Shared Universe

**Entregas:** chat, Ably, cards de match, wishlist, planos, notificações e lembretes.
**Aceite:** nenhuma mensagem se perde ao reconectar; encerrar interrompe o tempo real na hora; mudar um plano atualiza o lembrete.

### Fase 04, Cosmic Experience

**Entregas:** planeta pessoal, constelação, conquistas, colecionáveis, afinidade, roleta, sons e easter eggs. Detalhes no [plano](planos/fase-04.md).
**Afinidade:** sem percentual nem faixas, que revelariam votos. No lugar, um resumo feito só de matches.
**Aceite:** nenhuma conquista ou estatística permite deduzir voto; o sorteio é decidido antes da animação; nada pressiona a pessoa a voltar.

### Fase 05, Infinite Worlds

**Entregas:** universos personalizados, categorias, painel administrativo, moderação e métricas agregadas.
**Aceite:** universo de uma órbita é invisível às outras; administrador sem segundo fator não entra; toda ação administrativa fica registrada.

### Fase 06, Ready for Launch

**Entregas:** PWA, auditorias, desempenho, privacidade, backup e deploy.
**Aceite:** todos os itens da seção 34 do [blueprint](BLUEPRINT.md) e a consulta jurídica.

### Fase 07, Beyond the Orbit

Apenas registradas, sem implementação antecipada: Será que você me conhece?, Cápsula do tempo, Orbitu Wrapped e Universo misterioso.

## Critérios permanentes

| Tema | Critério |
|---|---|
| Acessibilidade | WCAG 2.2 AA como objetivo; teclado, leitor de tela e alvos de 48 px |
| Movimento | Experiência equivalente com movimento reduzido; animação nunca bloqueia ação |
| Desempenho | No celular, percentil 75: LCP até 2,5 s, INP até 200 ms, CLS até 0,1 |
| Honestidade | Nenhum botão sem função, nenhum dado simulado fora de protótipo |
| Privacidade | Nenhuma tela, resposta ou texto revela voto da outra pessoa |
| Qualidade | Testes passam; falha não é ignorada para fechar a fase |

## Decisões em aberto

| Decisão | Prazo |
|---|---|
| Nomes dos mascotes (sugestão: Giro e Pisca) | Antes do lançamento |
| Pesquisa de marca registrada do nome e do símbolo | Antes do lançamento |
| Domínio próprio para e-mails | Antes de outra pessoa se cadastrar por senha |
| Destino dos backups | Antes de usuários reais |
| Permissões em universos personalizados e papéis administrativos | Antes da Fase 05 |
