# ADR 0043: Revisão de segurança antes do lançamento

- **Status:** Aceita em 22/12/2026, sem RLS por enquanto
- **Data:** 2026-12-21
- **Complementa:** [plano da Fase 06](../planos/fase-06.md), [ADR 0006](0006-autorizacao-no-dominio.md), [ADR 0008](0008-limites-de-tentativas.md) e [ADR 0013](0013-regras-da-conta.md)

## Contexto

Antes de abrir ao público, o código foi relido como quem tenta atacá-lo: todas as rotas, regras de órbita, conta, painel, tarefas agendadas, scripts de operação e os trechos do Better Auth 1.7.30 que decidem entrada, vínculo com Google e segundo fator. Foi uma revisão de quem também escreveu o código. Ela não substitui a de uma pessoa de fora ([roteiro](../planos/revisao-externa.md)).

## Falhas encontradas e corrigidas

Nenhuma crítica ou alta. Cada uma tem um teste em `tests/integration/security-review.test.ts`, que falhava antes da correção.

| Falha | Gravidade | O que permitia | Correção |
|---|---|---|---|
| Confirmar o e-mail aceitava um código inventado | Média | O e-mail era lido do código antes de conferir a assinatura. Dava para testar uma senha comum em muitas contas a partir de um só IP, sem o limite por IP da entrada | A assinatura é conferida primeiro. Código inventado responde igual para todos e não tenta senha nenhuma |
| Com uma sessão aberta, senha e código só tinham limite por IP | Média | Quem roubasse uma sessão trocaria de IP para continuar tentando. No painel, descobriria um código válido por uma rota sem o limite de 5 tentativas e o usaria na porta | 10 conferências de senha e 10 de código a cada 15 minutos por conta, em qualquer IP |
| Mudanças numa órbita não tinham teto diário | Média | Uma conta podia criar universos, itens, cards e mensagens até encher o banco gratuito e parar o site para todos | 3.000 mudanças por pessoa por dia, votos incluídos. Encerrar a órbita e cancelar convite nunca são recusados |

O teste que procura SQL manual fora do módulo `discovery` cobria só votos. Agora cobre também favoritos.

## O que foi conferido e está certo

- Toda rota de órbita passa pela mesma conferência; item ou universo de outra órbita responde como inexistente.
- Escrita vinda de outro site é recusada; destino de retorno em outro site também.
- Google só se vincula a conta com e-mail já confirmado. Religar o segundo fator exige desligá-lo antes, e isso tira os papéis do painel.
- Convite, aceite, bloqueio e exclusão de conta resistem a pedidos simultâneos.
- O servidor só chama endereços de push conhecidos, e nenhum segredo segue um redirecionamento.
- `npm audit` sem alertas, no app e no agendador. Nenhum segredo nos 77 commits. A versão 1.7.31 do Better Auth não traz correção que nos afete, então ficamos na 1.7.30.
- No site: cabeçalhos e CSP presentes; design system, e-mails de desenvolvimento e rotas fechadas da biblioteca respondem 404.

## Riscos que continuam

| Risco | Situação |
|---|---|
| Quem é da Moderação vê uma denúncia contra si, com o nome de quem denunciou | Hoje só você tem papéis. **Precisa de decisão antes de uma segunda pessoa entrar na equipe** (abaixo) |
| Quem sabe o e-mail de alguém pode bloquear a entrada por senha por uma hora | Aceito no ADR 0013. Passa a importar quando o cadastro por senha abrir, na 6.5 |
| Várias contas juntas ainda gastam a cota do banco | O teto diário de contas novas, na 6.5, e o aviso de consumo em Saúde, na 6.3, completam a proteção |
| Tamanho do pedido depende do limite da Vercel | Aceito: o app só roda lá |
| O app usa o papel dono do banco, que pode desligar a trava do registro de auditoria | Um papel restrito resolveria. É o mesmo passo que a RLS pede |

**Denúncia contra a própria Moderação.** Recomendo esconder a denúncia de quem é citado nela e mostrar à Administração só que existe uma sem ninguém para atender. Com uma única pessoa na equipe isso deixaria a denúncia sem resposta, por isso não mudei nada.

## Segunda barreira no banco (RLS)

Testada num banco local temporário com 2.000 órbitas e 236 itens, cerca de metade votada. SQL e medição em `docs/experimentos/rls`.

**Protege?** Sim. Uma consulta sem filtro de pessoa vê as duas vagas hoje; com RLS, vê só a própria, e nenhuma se a pessoa não foi definida.

**Custa quanto?** Cada leitura precisa de uma transação que diga quem é a pessoa: quatro idas ao banco em vez de uma. Tempo mediano, com um pedido por vez, em duas rodadas:

| Operação | Hoje | Com RLS |
|---|---|---|
| Baralho | 1,2 e 1,3 ms | 3,8 e 3,1 ms |
| Meus votos | 1,6 e 1,9 ms | 3,7 e 3,7 ms |
| Votar | 5,6 e 5,7 ms | 5,8 e 6,2 ms |

Com 20 pedidos ao mesmo tempo, as leituras atendidas por segundo caíram entre 38% e 70%, e os votos, entre 12% e 16%. São números da máquina local; no site, as três idas a mais somam a distância até o Neon, que não foi medida.

**O que exige:**

- O papel padrão do Neon ignora essas regras (`BYPASSRLS`). Seria preciso criar outro papel por SQL, dar permissões a ele e trocar `DATABASE_URL` no site.
- Match e item apagado precisam tocar no voto da outra pessoa, por funções especiais no banco.
- Baralho, votos, favoritos, exportação e apagar item seriam reescritos: o caminho mais sensível do app, pouco antes de abrir.

**Decisão: não adotar agora.** O custo por consulta é pequeno para quem usa. O que pesa é o risco da mudança. A RLS protegeria contra um erro futuro dentro do módulo `discovery`, mas não contra quem tomasse o servidor, que também diz ao banco quem é a pessoa. Esse erro já é procurado pela varredura de privacidade, pelo lint e pelo teste de SQL manual. Reavaliar se outra pessoa passar a escrever código ou se surgir outro acesso ao banco.

Alternativas descartadas:

- **Adotar em votos e favoritos.** Barreira real, com uma entrega própria e troca de papel no Neon.
- **Só um papel restrito, sem RLS.** Protege o registro de auditoria sem custo por consulta, mas não separa os votos das duas pessoas. Não foi testado.

## Não verificado

- Configuração na Vercel (variáveis separadas para preview), no Neon, no Google e no Ably: ficam nas suas contas. O [roteiro externo](../planos/revisao-externa.md) lista o que conferir.
- RLS contra o Neon e com o pool dele.
- Ataque volumoso ao site.

## Consequências

- Rota da biblioteca que peça senha ou código a quem já entrou precisa entrar em `CHECKS` (`auth-routes.ts`).
- Mudança de órbita que nunca possa ser recusada usa `changeOrbit(..., { always: true })`.
