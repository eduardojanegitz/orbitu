# ADR 0025: Conversa da órbita

- **Status:** Aceita em 18/12/2026
- **Data:** 2026-12-18
- **Complementa:** [ADR 0003](0003-trava-por-orbita.md), [ADR 0004](0004-outbox-e-ably-como-aviso.md), [ADR 0011](0011-retencao.md), [ADR 0017](0017-exclusao-de-conta.md) e [ADR 0024](0024-nossos-e-planos.md)

## Contexto

Cada órbita tem uma conversa. Ela recebe texto dos dois e cards criados pelo servidor, e é o dado mais sensível depois dos votos. O [plano da fase](../planos/fase-03.md) já aprovou: card de match sem hora, sem "visto" nem edição, 2.000 caracteres, seis reações e denúncia por 30 dias depois do fim.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Ordem | Posição numerada, dada com a órbita travada | Ordenar pela hora: duas mensagens no mesmo instante empatam |
| Reenvio | O aparelho cria um código por mensagem; repetir devolve a que já existe | Comparar o texto: barraria quem escreve "oi" duas vezes |
| Cards | Nascem na transação do match ou do plano. O pedido de envio só aceita código e texto, e o banco recusa formatos impossíveis | Confiar só na validação da API |
| Card de match | Um por match, para sempre. Desfeito ou refeito, muda de estado no mesmo lugar | Um card por mudança: contaria cada ida e volta de voto |
| Hora do match | Nunca sai do servidor, nem na exportação | Mostrar: diria quando alguém votou |
| Plano que cai porque o match acabou | Nada entra na conversa. O card do plano perde a validade | Card "desmarcado": diria quem mudou o voto |
| Quem mudou o plano | Aparece, porque foi uma ação aberta aos dois | Omitir: numa conversa, a pergunta seria imediata |
| Não lidas | Contam textos e mudanças de plano da outra pessoa. Card de match não conta | Contar o match: não tem autor |
| Posição de leitura | Só da própria pessoa. Nenhuma resposta da API a entrega à outra | "Visto": serve a quem controla |
| Apagar | O texto sai do banco, com as reações, e fica "Mensagem apagada" | Só esconder: continuaria guardado |
| Trechos da denúncia | Cópia do que a pessoa marcar, até 10 mensagens da outra. Apagar depois não desfaz a cópia | Guardar a conversa inteira: mais do que o caso precisa |
| Depois do fim | Tela à parte, com nome, data, denunciar e bloquear. O formulário de denúncia mostra até 20 mensagens recentes da outra pessoa, só para escolher | Denunciar sem trechos: perderia a prova de quem foi encerrado primeiro |
| Conta excluída | As mensagens ficam para quem ficou, até a limpeza em 30 dias | Apagar na hora: quem ofendeu apagaria a prova |
| Mensagem que não saiu | Fica na tela, com "Tentar de novo" e "Descartar", na memória da aba. Fechar a aba pede confirmação | `localStorage`: texto privado guardado no aparelho |
| Atualização | Ao abrir, voltar à aba, enviar ou tocar em "Buscar novas mensagens" | Consulta periódica: manteria o Neon acordado (ADR 0004) |
| Emojis | Os do teclado do aparelho, no texto | Seletor próprio: peso sem ganho no celular |
| Matches da Fase 02 | A migration cria os cards, na ordem em que deram match | Criar ao abrir a conversa: dois caminhos para o mesmo card |

## Consequências

- A posição do card de match na conversa sugere um período aproximado, entre a mensagem anterior e a seguinte. Isso foi aceito na decisão 1 do plano.
- Se a outra pessoa excluir a conta, não dá mais para denunciá-la por aqui. Denúncias feitas antes continuam guardadas.
- Quem denuncia depois do fim ainda vê mensagens recentes da outra pessoa no formulário, por até 30 dias.
- A imagem do card some para quem esconde spoilers; o detalhe do match permite mostrá-la.
- Planos marcados antes desta entrega não ganham card próprio: não guardamos quem os marcou. O card do match mostra "Planejado".
- Ao reler uma conversa aberta, o servidor devolve até 500 mensagens. Quem tiver carregado mais do que isso volta a ver as 500 últimas e busca as anteriores.
- `scrollTo` devolve uma promessa no Chrome atual. Um efeito do React que a devolva quebra a tela ao sair.
