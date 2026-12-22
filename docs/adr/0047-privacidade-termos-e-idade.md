# ADR 0047: Privacidade, termos e idade

- **Status:** Proposta em 22/12/2026. As seis escolhas marcadas com ✔ já foram aprovadas
- **Data:** 2026-12-22
- **Complementa:** [plano da Fase 06](../planos/fase-06.md), [ADR 0010](0010-idade.md), [ADR 0011](0011-retencao.md), [ADR 0017](0017-exclusao-de-conta.md) e [ADR 0037](0037-moderacao.md)

## Contexto

A página de privacidade misturava aviso e contrato, prometia pedir o aceite de novo sem que o app fizesse isso e omitia três fatos: o destino das mensagens de quem exclui a conta, o registro da moderação e o envio de dados a empresas de fora. Quem tinha a conta suspensa não conseguia contestar, baixar nem excluir nada.

## Decisões

| Tema | Decisão | Alternativa recusada |
|---|---|---|
| Idade ✔ | Continua a declaração, com [avaliação de risco](../juridico/avaliacao-de-risco.md) escrita e o motivo de denúncia "Parece ter menos de 18 anos" | Documento ou rosto: caro e invasivo para o risco que vemos |
| Textos ✔ | `/termos` e `/privacidade`, cada uma com resumo no topo. A privacidade se lê; os termos se aceitam | Uma página só: mistura aviso e contrato |
| Aceite novo ✔ | `TERMS_VERSION` diferente da aceita leva a `/aceite`. Sem aceitar, só funcionam baixar os dados, excluir a conta, desligar os avisos e sair | E-mail: não prova o aceite |
| Versão | A tela envia a versão que mostrou, e o servidor recusa se já houver outra | Gravar a atual sem conferir: valeria um texto que a pessoa não leu |
| O que fica do aceite | Só o último: versão e momento. A idade não é pedida de novo | Histórico: mais um dado, sem uso hoje |
| Quem responde ✔ | `OPERATOR_NAME` e `CONTACT_EMAIL`. Sem os dois, a página diz que faltam | Nome fixo no código, que é público |
| Conta suspensa ✔ | Contesta e pede os dados pelo contato. O comando `data-link` cria um link de 48 horas, e só a pessoa vê o conteúdo | Comando que gera o arquivo: poria votos e conversas na mão de quem atende |
| Consulta ✔ | [Material pronto](../juridico/consulta.md); as páginas seguem provisórias até a resposta | Abrir sem consulta |

## O link de dados

`npm run moderation -- data-link E-MAIL "motivo"` grava só o hash do código e deixa registro. O código vai depois de `#`, e as rotas usam POST, para ele não ficar em logs. Não abre sessão, não tira a suspensão e morre com a conta.

## Consequências

- Mudar `TERMS_VERSION` interrompe todas as pessoas na próxima entrada. Correção de português não muda a versão.
- Conta suspensa pode ser excluída por quem a tem, e a pessoa pode criar outra se tiver convite. A denúncia continua por até 180 dias, com nome e e-mail.
- Quem tem o link tem os dados por 48 horas. Ele só deve ir para o e-mail da conta.
- O texto promete avisar antes de encerrar o serviço. É um compromisso de quem mantém o Orbitu.
- O TMDB exige também o logotipo, que ainda depende de autorização.
- Migration `report_underage`: só acrescenta um valor, e precisa entrar antes do código.
- O aceite da entrega depende de um profissional ler e do que ele pedir.
