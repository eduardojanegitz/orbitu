# ADR 0026: Tempo real

- **Status:** Proposta
- **Data:** 2026-12-18
- **Complementa:** [ADR 0004](0004-outbox-e-ably-como-aviso.md), [ADR 0024](0024-nossos-e-planos.md) e [ADR 0025](0025-conversa.md)

## Contexto

O ADR 0004 já decidiu que o Ably só avisa e que o conteúdo vem da nossa API. Faltava definir o que gera aviso, o que ele diz, como a tela se recupera de uma queda e o que acontece sem o serviço.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Conteúdo do aviso | Um nome fixo, `changed`, e o id do evento | Dizer o tipo da mudança, como o ADR 0004 permitia: contaria a um terceiro se foi match ou mensagem, sem utilidade para a tela |
| O que avisa | Mensagem, reação, mensagem apagada, match que nasce ou volta e mudança de plano | |
| O que nunca avisa | Voto sem match, favorito, leitura e match desfeito, com o plano que cai junto | Avisar o match desfeito: mostraria o instante em que alguém mudou de ideia (decisão 2 do plano) |
| Aviso que falhou | Sai com a próxima mudança visível da órbita ou na tarefa diária | Tentar em qualquer ação: um voto secreto soltaria o aviso parado e denunciaria a si mesmo |
| Vários avisos parados | Viram um só, porque quem recebe busca tudo | Um por evento: gasta cota sem informar mais |
| Encerramento | Só órbita ativa publica, e o token não renova | Depender da revogação de tokens |
| Token | JWT assinado pelo nosso servidor: 1 hora, só `message-subscribe`, só o canal da órbita, sem identificar a pessoa | Id da pessoa no token: o Ably não precisa dele |
| Reconexão | Toda conexão nova relê o estado atual na API | Confiar no histórico do Ably: guarda pouco tempo |
| Biblioteca | `ably` 2.30.0 no navegador, só as partes usadas e baixada depois da tela (52 KB comprimidos). No servidor, uma chamada HTTP | O pacote inteiro; ou escrever o cliente: reconexão é a parte difícil |
| Aba escondida | Ignora avisos e se atualiza ao voltar | Consultar em segundo plano: manteria o Neon acordado |
| Queda | Depois de 6 segundos, a conversa diz que a atualização parou e mostra "Buscar novas mensagens" | Esconder a falha |
| Sem chave configurada | O app funciona como na 3.2, com o botão | Exigir o serviço em desenvolvimento |
| Quem lê mensagens antigas | Não é puxado para o fim. Um botão mostra quantas chegaram | Rolar sozinho: perde o lugar da leitura |
| Plano em edição | Vale a versão que a pessoa tinha diante de si ao abrir o formulário. A tela se atualiza por baixo, e o que foi digitado fica | Usar a versão mais nova: apagaria a mudança da outra pessoa sem aviso |
| Testes | Um Ably falso em localhost confere chave e token de verdade, derruba conexões e recusa publicações | Testar contra o serviço real |

**TanStack Query:** o [ADR 0002](0002-versoes-e-bibliotecas.md) previa usá-la quando houvesse dados em tempo real. Não entrou. Só a conversa e o contador são relidos no navegador; o resto vem pronto do servidor, e uma segunda cópia em cache guardaria dados privados na memória sem ganho. Aprovar esta ADR dispensa a biblioteca.

## Consequências

- O Ably sabe que algo mudou em uma órbita, quando, e o IP de quem está conectado. Não sabe o quê, nem quem. A região dos dados não é configurável no plano gratuito.
- Um match desfeito não gera aviso, mas aparece na próxima vez que a tela se atualizar, inclusive por causa de outra mudança, como uma mensagem.
- Uma mudança salva no mesmo instante do encerramento ainda pode publicar um aviso, sem conteúdo. Quem for buscar recebe 404.
- Se a publicação falhar e ninguém mudar mais nada, o aviso só sai na tarefa diária. Quem abrir ou voltar à tela vê o estado atual antes disso.
- Cada tela de órbita aberta usa uma das 500 conexões gratuitas. Acima disso, o Ably recusa e o app cai no botão.
- A CSP só libera os endereços do Ably quando a chave existe.
