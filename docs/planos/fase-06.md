# Plano da Fase 06, Ready for Launch

> **Status:** aprovado em 21/12/2026, com as oito recomendações. Cada publicação, conta nova, compra ou mudança em serviço externo ainda pede autorização própria.

**Objetivo:** deixar o Orbitu pronto para abrir ao público: instalável, revisado por fora, com e-mail, textos legais, cópias e recuperação testadas.

**Aceite da fase** ([PRODUCT.md](../PRODUCT.md)): todos os itens da seção 34 do [blueprint](../BLUEPRINT.md) e a consulta jurídica.

## Já decidido

Não volta à discussão:

- Nenhum dado privado no cache do aparelho. Não se vota sem internet.
- Só para maiores de 18 anos, com consulta jurídica antes de abrir ([ADR 0010](../adr/0010-idade.md)).
- O site fica fora dos buscadores até o lançamento.
- Sem custo mensal. O domínio é a única despesa prevista, e só com o seu "sim".
- As ideias da Fase 07 continuam de fora.

## Entregas

| Entrega | Conteúdo | Aceite |
|---|---|---|
| 6.1 App instalável | Convite para instalar, com o passo a passo do iPhone; tela "sem internet"; aviso de versão nova | Sem internet, o app explica e volta sozinho; depois de sair da conta, nada privado resta no aparelho |
| 6.2 Revisão de segurança | Código, dependências, permissões, limites e segredos; nova análise de RLS; roteiro para quem revisar de fora | Nenhuma falha crítica ou alta sem tratamento; cada falha corrigida ganha um teste |
| 6.3 Navegadores, acessibilidade e carga | Safari e Firefox nos testes, leitor de tela, celulares reais e uso simultâneo | Metas de velocidade e WCAG 2.2 AA conferidas; sabemos quantas duplas o plano gratuito aguenta |
| 6.4 Cópias, recuperação e operação | Cópia diária automática, ensaio de recuperação, agendador de lembretes, erros do navegador e roteiro de incidente | Um banco perdido volta a funcionar seguindo só o roteiro, com o tempo medido |
| 6.5 Domínio, e-mail e entrada | Domínio, envio pela Resend, cadastro por senha e Google aberto a todos | Uma pessoa de fora cria conta, confirma o e-mail e recupera a senha |
| 6.6 Privacidade, termos e idade | Textos finais, avaliação de risco e material para a consulta jurídica | Um profissional leu e o que ele pediu foi feito |
| 6.7 Prova e lançamento | Lista da seção 34, prova por item, abertura e conferência depois de publicar | Todos os itens com prova, e o seu "sim" para abrir |

As quatro primeiras não dependem de compra nem de terceiros. A 6.5 e a 6.6 dependem de você e podem correr em paralelo.

## Decisões para aprovar

Vale a opção marcada como recomendada.

### 1. O que funciona sem internet

- **Só uma tela "sem internet", com volta automática (recomendado).** Guarda no aparelho apenas essa tela, a letra e o desenho. Nada da dupla, nada da conta.
- **Guardar também a lista de episódios.** São dados públicos, mas a ordem do baralho e o que já saiu dele mostram o progresso de quem usou o celular.

### 2. Quem faz a revisão de segurança

- **Revisão minha, por escrito, e depois uma pessoa de fora (recomendado).** Quem escreveu o código tem pontos cegos. Eu preparo o roteiro e duas contas de teste; você convida alguém de confiança da área. Se ninguém puder, a revisão externa fica registrada como não feita, e você decide se abre assim.
- **Contratar um teste de invasão.** Mais rigoroso e pago. Vale quando houver muitas pessoas ou receita.
- **Só a minha revisão.** Sem custo nem espera, e a mais fraca.

### 3. Segunda barreira no banco (RLS)

O [ADR 0006](../adr/0006-autorizacao-no-dominio.md) deixou esta análise para agora.

- **Testar primeiro em votos e favoritos, os dados mais sensíveis, e decidir com a medição (recomendado).** Se o custo por consulta for baixo e não houver conflito com o pool do Neon, entra só nessas tabelas.
- **Em todas as tabelas.** Mais proteção, e obriga a rever todas as consultas, o painel e as rotinas diárias pouco antes de abrir.
- **Manter como está.** A porta única e os testes de isolamento protegem as rotas, mas não um SQL escrito fora do padrão.

### 4. Domínio

Sem domínio próprio não há cadastro por senha para outras pessoas, e o Google também o exige para verificar a marca de um app aberto a todos.

- **Um `.com.br` no Registro.br (recomendado).** Cerca de R$ 40 por ano, segundo revendedores; não consegui ler a tabela oficial. Pede CPF ou CNPJ.
- **Um `.app` ou `.com`.** Mais internacional, com preço em dólar que varia.
- **Sem domínio.** Custo zero, só entrada pelo Google e só para a lista de testes: não é um lançamento público.

A compra é sua. Antes dela, confira o nome na busca do INPI.

### 5. Como abrir

- **Em duas etapas (recomendado).** Primeiro com um limite de contas novas por dia e fora dos buscadores; duas semanas depois, sem o limite e com busca. Os planos gratuitos têm teto, e o Neon e a Vercel param o serviço quando ele estoura.
- **Tudo de uma vez.** Mais simples, e um pico no primeiro dia pode tirar o site do ar até o mês virar.

### 6. Erros que só acontecem no navegador

Hoje um erro na tela de alguém não chega até nós.

- **Um registro nosso, no banco, com tipo do erro, tela sem id e versão (recomendado).** Aparece em Saúde. Sem conta nova, sem terceiros e sem mudar a CSP. Mostra menos detalhe.
- **Sentry no plano gratuito.** Previsto no blueprint e mais completo. Pede conta, mudança na CSP, filtro de tudo o que sai e mais um terceiro na política de privacidade.

Escolher o registro próprio muda a stack do blueprint, então depende do seu "sim".

### 7. Cópias de segurança

O Neon gratuito guarda só 6 horas de histórico.

- **Tarefa diária no Windows, no seu computador, com aviso em Saúde quando a cópia atrasar (recomendado).** Usa os comandos que já existem. Depende de o computador ligar no dia.
- **Rotina no GitHub.** Não depende do seu computador, mas entrega ao GitHub a senha do banco de produção, e o repositório é público.
- **Cloudflare R2.** Fora da sua casa e sempre disponível; pede conta com cartão.

### 8. Mascotes e nome

O lançamento exige os nomes dos mascotes. A sugestão registrada é **Giro** (Planeta) e **Pisca** (Estrela). Eles aparecem em poucos textos, e trocar depois é fácil.

## O que depende só de você

| O quê | Para qual entrega |
|---|---|
| Convidar quem vai revisar a segurança | 6.2 |
| Testar em um iPhone e em um Android | 6.1 e 6.3 |
| Conta gratuita na Cloudflare, para os lembretes | 6.4 |
| `BACKUP_DIR` e `BACKUP_PASSPHRASE` no `.env.beta` | 6.4 |
| Comprar o domínio e pesquisar a marca | 6.5 |
| Consulta com profissional sobre ECA Digital e LGPD | 6.6 |
| Um endereço de contato para dúvidas, dados e recursos | 6.6 |
| Autorizar o logotipo do TMDB em `/creditos` | 6.7 |

A consulta jurídica costuma ser o item mais demorado, então comece por ela. Preparo o material no início da fase, se você quiser. A ANPD informou prazo de adaptação até 17/03/2027.

## O que a releitura dos provedores mostrou

Conferido em 21/12/2026 nas páginas oficiais de [Neon](https://neon.com/docs/introduction/plans), [Resend](https://resend.com/pricing.md) e [TMDB](https://www.themoviedb.org/api-terms-of-use):

- **Neon:** o plano gratuito agora tem 1 GB por projeto, e o nosso painel ainda calcula com 0,5 GB. Há também 100 horas de computação e 5 GB de tráfego por mês; passando do tráfego, o banco para até o mês virar. O painel não mede esses dois. Entra na 6.3.
- **TMDB:** o aviso exigido nos termos mudou para "is not endorsed, certified, or otherwise approved by TMDB". O nosso usa a frase anterior. Dados não podem ficar guardados por mais de 6 meses. Entra na 6.6.
- **Uso não comercial:** TMDB e Vercel Hobby não permitem receita. Qualquer cobrança ou anúncio muda os dois contratos.
- **Resend:** 100 e-mails por dia e até 3 domínios no gratuito.

## Riscos

- **O CI do GitHub ficou vermelho da 5.4 ao fim da Fase 05, sem que eu avisasse.** Eu conferia só a Vercel. A causa era um teste que dependia de sobras no banco local, não uma falha do app. Daqui em diante, cada publicação confere os dois.
- **Os testes no navegador só usam Chromium.** Safari, o navegador do iPhone, nunca foi testado de forma automática. É o que mais pode trazer surpresa na 6.3.
- **O parecer jurídico pode mudar o produto**, por exemplo a confirmação de idade. Por isso ele não deve ficar para o fim.
- **Suspensão por excesso de uso** no Neon ou na Vercel tira o site do ar. A 6.3 mede o teto, e a decisão 5 reduz o risco.

## Custos

Nenhum custo mensal com as recomendações. Previstos: o domínio, por ano, e a consulta jurídica, cujo valor não tenho como estimar.

## Fora da fase

Será que você me conhece?, Cápsula do tempo, Wrapped e Universo misterioso (07); aplicativo nas lojas; cobrança; envio de fotos; universos públicos criados por pessoas.
