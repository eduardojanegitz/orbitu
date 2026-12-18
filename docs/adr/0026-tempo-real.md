# ADR 0026: Tempo real

- **Status:** Aceita em 18/12/2026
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
| Token | JWT assinado pelo nosso servidor: 1 hora, só `message-subscribe`, só o canal da órbita | Entregar a chave ao navegador |
| Identificação | O Ably conta pessoas ativas e recusa quem não tem um código. Enviamos um código derivado com o segredo do servidor, sempre o mesmo para a mesma pessoa | Id, e-mail ou nome: diriam quem é. Código novo a cada token: contaria uma pessoa várias vezes na cota |
| Reconexão | Toda conexão nova relê o estado atual na API | Confiar no histórico do Ably: guarda pouco tempo |
| Biblioteca | `@ably/pubsub-device` 3.4.1 no navegador, só as partes usadas e baixada depois da tela. No servidor, uma chamada HTTP que se declara servidor | `ably` 2.30.0: o serviço real recusa contas cobradas por pessoa ativa (erro 40168). Escrever o cliente: reconexão é a parte difícil |
| Aba escondida | Ignora avisos e se atualiza ao voltar | Consultar em segundo plano: manteria o Neon acordado |
| Queda | Depois de 6 segundos, a conversa diz que a atualização parou e mostra "Buscar novas mensagens" | Esconder a falha |
| Sem chave configurada | O app funciona como na 3.2, com o botão | Exigir o serviço em desenvolvimento |
| Quem lê mensagens antigas | Não é puxado para o fim. Um botão mostra quantas chegaram | Rolar sozinho: perde o lugar da leitura |
| Atualização atrasada | Uma resposta que saiu antes do voto pode chegar depois. Em Talvez e Meus votos, o voto confirmado vale até o servidor alcançá-lo | Aceitar a última resposta: mostraria o voto antigo |
| Plano em edição | Vale a versão que a pessoa tinha diante de si ao abrir o formulário. A tela se atualiza por baixo, e o que foi digitado fica | Usar a versão mais nova: apagaria a mudança da outra pessoa sem aviso |
| Testes | Um Ably falso em localhost confere chave, token e identificação, derruba conexões e recusa publicações. `npm run test:ably` roda à parte, contra o serviço real | Serviço real em todo teste: gasta a cota e depende da rede |

**TanStack Query:** o [ADR 0002](0002-versoes-e-bibliotecas.md) previa usá-la quando houvesse dados em tempo real. Não entrou. Só a conversa e o contador são relidos no navegador; o resto vem pronto do servidor, e uma segunda cópia em cache guardaria dados privados na memória sem ganho. Aprovar esta ADR dispensa a biblioteca.

## Consequências

- O Ably sabe que algo mudou em uma órbita, quando, e o IP de quem está conectado. Não sabe o quê, nem o nome ou o e-mail de ninguém. Pelo código, consegue notar que a mesma pessoa participa de duas órbitas. A região dos dados não é configurável no plano gratuito.
- Um match desfeito não gera aviso, mas aparece na próxima vez que a tela se atualizar, inclusive por causa de outra mudança, como uma mensagem.
- Uma mudança salva no mesmo instante do encerramento ainda pode publicar um aviso, sem conteúdo. Quem for buscar recebe 404.
- Se a publicação falhar e ninguém mudar mais nada, o aviso só sai na tarefa diária. Quem abrir ou voltar à tela vê o estado atual antes disso.
- Cada tela de órbita aberta usa uma das 500 conexões gratuitas. Acima disso, o Ably recusa e o app cai no botão.
- O plano gratuito inclui 500 pessoas por mês. Passar muito disso reduz os limites por um tempo, sem cobrança.
- A CSP só libera os endereços do Ably quando a chave existe.

## Prova no serviço real

Em 18/12/2026, com `npm run test:ably`, contas fictícias e o app rodando localmente, três execuções passaram:

- As mensagens chegaram sozinhas à outra pessoa. Na primeira execução, entre 226 e 353 ms do envio à tela.
- Cinco mensagens enviadas enquanto ela estava sem rede apareceram ao reconectar, sem perda nem repetição.
- O aviso não trouxe conteúdo nem autor. Votos secretos e leitura não geraram aviso.
- Com o token do navegador, o Ably recusou publicar, ler histórico e presença e entrar em outro canal.
- Encerrada a órbita, nada mais saiu, mesmo com um token ainda válido e conectado.
