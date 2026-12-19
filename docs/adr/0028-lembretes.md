# ADR 0028: Lembretes e agendador

- **Status:** Aceita em 18/12/2026
- **Data:** 2026-12-18
- **Conclui:** [ADR 0007](0007-agendamento.md)
- **Complementa:** [ADR 0024](0024-nossos-e-planos.md) e [ADR 0027](0027-notificacoes.md)

## Contexto

O lembrete precisa tocar perto do horário do plano. A Vercel gratuita só executa tarefas uma vez por dia. O plano da fase escolheu o alarme da Cloudflare, se um experimento o aprovasse.

## Experimento

Feito na máquina de desenvolvimento, com o motor real da Cloudflare (`workerd`) e sem conta.

| O que | Resultado |
|---|---|
| 200 alarmes em 25 segundos | Todos tocaram, nenhum repetido; atraso mediano de 18 ms e máximo de 44 ms |
| Site respondendo erro | Tenta de novo, sem seguir desvios |
| Agendador reiniciado | O alarme que venceu nesse tempo toca ao voltar |
| Circuito completo | Plano salvo no app, alarme, volta ao app e aviso nos dois aparelhos simulados |

A Cloudflare informa que o alarme costuma tocar em milissegundos e pode atrasar até um minuto em manutenções. **A precisão na rede real não foi medida**, porque exige a conta.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Agendador | Um Worker em `workers/reminders`, com um alarme por plano | Aviso diário da Vercel: só diria "vocês têm plano hoje". Continua como plano B |
| O que ele recebe | Um código aleatório e a hora. O código é a versão do plano | Ids da órbita ou da conta |
| Mudança de plano | Nada a cancelar: a versão nova tem outro código, e o alarme antigo não encontra plano | Cancelar lá: uma falha de rede deixaria um lembrete errado |
| Quando | Cerca de 1 hora antes. Se faltar menos, no próprio horário | Escolher a antecedência: mais uma decisão na tela, sem pedido para isso |
| Quem decide | A chave do plano vale para os dois, e qualquer um a muda. Cada pessoa pode desligar a categoria | Uma chave por pessoa no plano: não está no wireframe |
| Mudar só o lembrete | Atualiza a tela da outra pessoa, sem card na conversa | Card repetindo a mesma data |
| Repetição | O app marca o lembrete como enviado antes de enviar. Alarme repetido não avisa de novo | Marcar depois: poderia avisar duas vezes |
| Atraso | Passados 15 minutos do início, não lembra mais | Lembrar do que já começou |
| Texto | "Um plano de vocês está chegando.", sem nome, título nem hora | O texto geral "Tem novidade": não seria verdade em um lembrete |
| Tamanho | Todos os avisos têm o mesmo tamanho cifrado | Tamanho natural: o serviço de push distinguiria lembrete de mensagem |
| Segurança | Um segredo, o mesmo nos dois sentidos. Código que existe e código inexistente têm a mesma resposta | |
| Falha ao agendar | O app tenta duas vezes; depois, a tarefa diária agenda o que faltou | |
| Falha ao avisar | O agendador insiste por cerca de 40 minutos e desiste | |
| Sem agendador configurado | A tela não mostra a chave de lembrete | Mostrar uma chave que não faria nada |
| Pacote separado | Dependências e testes próprios | No pacote do app: a Vercel instalaria as ferramentas da Cloudflare à toa |

## Consequências

- A Cloudflare fica sabendo que existe um código e a hora em que ele toca. O código some de lá depois de usado. O de um plano que mudou fica até a hora antiga, no máximo 2 anos, sem ligação com nada fora do nosso banco.
- Se o agendador falhar duas vezes, um plano para o mesmo dia pode ficar sem lembrete, embora a tela diga que há um.
- Se o servidor cair entre marcar e enviar, aquele lembrete se perde.
- Quem não ativou os avisos no aparelho não é lembrado. A tela diz isso.
- Passar da cota gratuita faz o agendador falhar, não cobra. São 100 mil chamadas por dia, e cada lembrete usa poucas.

## O que falta provar

Conta da Cloudflare, e se ela pede cartão; precisão na rede real; entrega em celular real.
