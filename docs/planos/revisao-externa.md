# Roteiro para a revisão de segurança externa

Para uma pessoa da área, de confiança, que não escreveu o código. O repositório é público. Um dia de trabalho cobre o essencial.

## Regras

- Teste na sua máquina, com o banco local: `npm ci`, `npm run db:up`, `npm run dev`. E-mails aparecem em http://localhost:3000/dev/emails.
- No site, só com as contas de teste combinadas. Sem ataque de volume, sem engenharia social e sem tocar em dados de outras pessoas. Vercel, Neon, Google e Ably estão fora do escopo.
- Encontrou dado de alguém? Pare, não copie e avise.
- Não publique a falha nem abra issue: o repositório é público. Fale direto com o responsável.

## O que mais importa, em ordem

1. **Descobrir o voto da outra pessoa.** Com duas contas numa órbita, tente saber se, quando ou como a outra votou sem match: respostas, tempos, erros, contadores, avisos, exportação, universos criados pela dupla, conquistas.
2. **Entrar na órbita dos outros.** Troque ids em rotas e páginas, inclusive de itens, universos e mensagens. Tente depois de encerrar, bloquear e excluir a conta.
3. **Tomar uma conta.** Cadastro com e-mail alheio, vínculo com Google, recuperação de senha, segundo fator, sessão roubada.
4. **Entrar no painel** (`/admin`) sem papel, sem código ou com papel insuficiente, e agir sem deixar registro.
5. **Convites.** Adivinhar, reutilizar, aceitar duas vezes ao mesmo tempo, passar por um bloqueio.
6. **Injetar conteúdo** em nome, mensagem, universo, item e denúncia.
7. **Derrubar ou encher.** Só na máquina local: que ação barata para quem ataca é cara para o servidor?

## Onde olhar

| Assunto | Arquivos |
|---|---|
| Acesso à órbita | `src/modules/orbits/access.ts`, `orbit-route.ts`, `ended-route.ts` |
| Votos | `src/modules/discovery` |
| Entrada e sessão | `src/modules/identity/auth.ts`, `auth-routes.ts`, `confirm-email.ts` |
| Painel | `src/modules/staff/access.ts`, `rules.ts`, `moderation.ts` |
| Limites, origem e segredos | `src/platform` |
| Cabeçalhos e CSP | `src/proxy.ts`, `next.config.ts` |

Leia antes: [segurança](../SECURITY.md) e o que já foi encontrado e aceito, no [ADR 0043](../adr/0043-revisao-de-seguranca.md). Discorde do que foi aceito, se for o caso.

## Como relatar

Para cada falha: o que permite, passos para repetir, gravidade (crítica, alta, média ou baixa) e, se quiser, a correção. No fim, diga também o que **não** deu tempo de olhar.

## Conferências do dono das contas

Só quem tem acesso às contas consegue fazer:

- [ ] **Vercel:** `DATABASE_URL`, `BETTER_AUTH_SECRET` e as demais variáveis valem só para Production. Preview não tem nenhuma delas.
- [ ] **Vercel, Neon, GitHub e Google:** verificação em duas etapas ligada em todas.
- [ ] **GitHub, em Settings, na parte de segurança:** alertas do Dependabot, bloqueio de envio de segredos e aviso privado de vulnerabilidade ligados.
- [ ] **Neon:** ninguém além de você no projeto.
- [ ] **Google Cloud:** o cliente OAuth aceita só o endereço de retorno do site.

## Resultado

Ainda não feita. Anote aqui quem revisou, quando, o que encontrou e o que foi corrigido. Se ninguém puder, registre como não feita antes de abrir.
