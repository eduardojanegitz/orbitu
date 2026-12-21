# ADR 0036: Papéis e entrada do painel

- **Status:** Aceita em 21/12/2026
- **Data:** 2026-12-21
- **Complementa:** [plano da Fase 05](../planos/fase-05.md), decisões 1 a 3, e [ADR 0013](0013-regras-da-conta.md)

## Contexto

O painel de quem opera o Orbitu precisa existir antes da moderação, do catálogo e das métricas. O blueprint exige RBAC, segundo fator obrigatório e auditoria. Também proíbe acesso rotineiro a dados privados e impersonação. O segundo fator de hoje só vale para quem entra com senha.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Onde fica | `/admin`, no mesmo app, com moldura própria, sem barra de órbita nem mascote | App ou domínio separado: mais custo e outra conta para cuidar |
| Papéis | Operação, Editor, Moderação e Administração, somáveis numa mesma conta, na tabela `staff_role`. A matriz fica em `src/modules/staff/rules.ts` | Um papel único de administrador |
| Primeiro administrador | Só pelo terminal: `npm run staff -- grant`, com motivo e `--confirm`, registrado sem autor | Pela tela: alguém precisaria já ter o papel |
| Quem muda papéis | A Administração, nunca nos próprios papéis | Liberdade total: uma pessoa sozinha se daria qualquer papel |
| Porta | Sem papel, senha ou segundo fator, todo o painel responde 404, igual a uma rota inexistente | Página de "acesso negado": confirmaria que o painel existe |
| Segundo fator | O código do autenticador na entrada do painel, conferido pelo servidor, vale 12 horas e só naquela sessão (`staff_entry`). Sair ou encerrar a sessão o apaga | Exigir no login: quem entra pelo Google não passa pelo segundo fator |
| Tentativas | Cinco códigos errados em 15 minutos fecham a porta, por conta | Só o limite da biblioteca, que não vale com a sessão aberta |
| Códigos reserva | Não abrem o painel; quem perdeu o aplicativo recupera o acesso pelo terminal | Aceitar: um papel inteiro dependeria de um papel guardado |
| Segundo fator desligado | Tira todos os papéis na hora, com registro. Para voltar, outra pessoa ou o terminal dá o papel de novo | Manter os papéis: com a senha e uma sessão aberta, alguém religaria o segundo fator com o próprio aplicativo e entraria |
| Registro | Tabela `audit_entry` só de acréscimo. Uma trava no banco recusa alterar e esvaziar, e só apaga o que passou de um ano. A limpeza diária faz isso | Log da Vercel: some em dias e não se consulta pelo painel |
| O que se registra | Entradas, códigos errados, limite, áreas sem permissão e cada mudança de papel com motivo. Só identificadores e nomes fixos, nunca texto de pessoa | Registrar só o que deu certo |
| Quem lê o registro | A Administração lê tudo; os outros papéis, só as próprias ações | Todos leem tudo: mostraria a moderação a quem cuida do catálogo |
| Conta excluída | Os papéis somem com a conta; o registro fica, com o identificador | Apagar o registro junto: quebraria a auditoria |

## Consequências

- Quem só entra pelo Google precisa criar uma senha e ligar o segundo fator antes de receber papel.
- Uma rota nova em `/api/admin` entra sozinha na prova de que responde 404 a quem não passou pela porta (`tests/integration/staff.test.ts`).
- Os papéis entram na exportação da própria conta. O registro não entra, porque cita outras pessoas.
- O mesmo código pode ser usado de novo dentro dos mesmos 30 segundos. O risco é pequeno, porque exige também a sessão.
- Não testado: o segundo fator num aplicativo autenticador de verdade (os testes calculam o código) e o painel no Safari e no Firefox.
