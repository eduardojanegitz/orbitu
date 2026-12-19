# ADR 0027: Notificações

- **Status:** Aceita em 18/12/2026
- **Data:** 2026-12-18
- **Complementa:** [plano da Fase 03](../planos/fase-03.md), [ADR 0022](0022-match-e-spoilers.md) e [ADR 0026](0026-tempo-real.md)

## Contexto

O plano pede avisos no app e no aparelho, por categoria, com texto genérico na tela bloqueada. Faltava definir o que avisa, quem recebe, o que o serviço de push fica sabendo e quando a inscrição termina.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| O que avisa no aparelho | Mensagem, mudança de plano, match novo e convite aceito, sempre só à outra pessoa | |
| O que nunca avisa | Voto sem match, favorito, leitura, reação, mensagem apagada, match desfeito ou refeito e fim da órbita | Avisar o match refeito: contaria que alguém mudou de ideia |
| Texto | Um só para tudo: "Tem novidade em uma das suas órbitas." | Dizer a categoria: quem olha a tela bloqueada saberia que houve um match |
| Para onde leva | Sempre à conversa, onde tudo isso aparece | Uma tela por tipo: o tamanho da mensagem cifrada mudaria, e o serviço de push poderia distinguir os tipos |
| Categorias | "Novo match" e "Mensagens, planos e convites". Lembretes entram na 3.5 | Mostrar já a chave de lembretes: não teria função |
| Onde se pede | Na tela do convite e em Você, Notificações, só depois do toque | Pedir ao abrir o app |
| Inscrição | Uma por sessão. Sair, encerrar a sessão ou excluir a conta a apaga no banco, por regra dele | Uma por conta: sobraria aviso em aparelho de quem já saiu |
| Avisos no app | Contador de matches novos em Nossos e na lista de órbitas, ao lado do de mensagens | Central de avisos: repetiria a conversa, que já guarda tudo, e não está nos wireframes |
| Contador de matches | Nasce igual para os dois, e cada um limpa o seu ao abrir Nossos ou o próprio match | Marcar só quem não completou: o banco passaria a guardar quem votou por último |
| App aberto na órbita | Não interrompe. O Safari é exceção, porque cancela a inscrição de quem recebe e não mostra | |
| Vários avisos | Um por órbita no aparelho: o novo toma o lugar do anterior | |
| Falha no envio | Não tenta de novo. O contador continua valendo | Repetir: poderia avisar duas vezes |
| Destino do envio | Só os serviços de Google, Mozilla, Apple e Microsoft | Aceitar qualquer endereço: o nosso servidor faria pedidos a redes internas a mando de alguém |
| Biblioteca | `web-push` 4.0.0, só para cifrar e assinar | Escrever a criptografia |
| Instalação | Manifesto, ícones e um service worker sem cache nenhum | Cache offline: fica para a Fase 06 |
| Configuração | Uma variável, `VAPID_PRIVATE_KEY`. A chave pública é calculada dela. Sem ela, o app não oferece avisos | Três variáveis, que poderiam não combinar |

## Consequências

- O serviço de push do navegador sabe que um aviso chegou, quando e a qual aparelho. Não lê o conteúdo e não consegue ligar as duas pessoas de uma órbita.
- Quem recebe o aviso de match sabe que ele acabou de acontecer, como já sabia pelo card ao vivo. A pessoa pode desligar a categoria.
- Trocar a senha ou mudar a verificação em duas etapas abre uma sessão nova, e o aparelho precisa ser ativado de novo.
- Trocar `VAPID_PRIVATE_KEY` desliga os avisos de todos até ativarem outra vez.
- No iPhone, só funciona com o Orbitu na Tela de Início.
- Se o servidor cair logo depois de salvar uma mudança, aquele aviso se perde.

## O que falta provar

Os testes usam um serviço de push falso, que decifra o que recebe, e o service worker real. Não foram provados: a entrega pelos serviços reais, o aviso desenhado pelo sistema, celulares reais, Safari e Firefox.
