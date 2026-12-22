# Roteiro: domínio, e-mail e entrada

> **Status:** proposto em 22/12/2026. Cada publicação e cada mudança em serviço externo pede um "sim" próprio. Os exemplos usam `orbitu.com.br`; troque pelo domínio comprado.

**A ordem importa.** O código com a trava de convite precisa estar no ar **antes** de ligar o e-mail ou publicar o app no Google. Ao contrário, qualquer pessoa cria conta.

Nenhuma chave vai para o chat. Se algum serviço pedir cartão, pare.

## 1. Comprar o domínio

1. Procure "Orbitu" na [busca de marcas do INPI](https://busca.inpi.gov.br/pePI/), nas classes de software e serviços on-line.
2. Compre no [Registro.br](https://registro.br). Ligue a verificação em duas etapas da conta: quem controla o domínio controla os e-mails.
3. Ligue a renovação automática ou anote a data. Um domínio vencido derruba o site e a recuperação de senha.

## 2. DNS na Cloudflare

1. Crie a conta gratuita, com segundo fator, e adicione o domínio no plano *Free*.
2. No Registro.br, troque os servidores DNS pelos dois que a Cloudflare mostrar. Pode levar algumas horas.
3. Em *Email Routing*, crie `contato@orbitu.com.br` e encaminhe para o seu e-mail. Confirme o link que chegar.

## 3. Domínio na Vercel, ainda sem trocar o app

1. No projeto, em *Settings*, *Domains*, adicione `orbitu.com.br` como principal, e `www.orbitu.com.br` redirecionando para ele. A Vercel costuma sugerir o contrário: não aceite, porque o app e a Vercel ficariam mandando a pessoa de um para o outro.
2. Copie para a Cloudflare os registros que a Vercel mostrar, com a nuvem **cinza** (*DNS only*). Com a nuvem laranja, os limites de tentativa tratam todas as pessoas como uma só.
3. Espere a Vercel mostrar os dois como válidos.

## 4. Google, com o endereço novo ao lado do antigo

No Google Cloud, no cliente OAuth, **acrescente** sem apagar os antigos:

- Origem: `https://orbitu.com.br`
- Redirecionamento: `https://orbitu.com.br/api/auth/callback/google`

Deixe o app em modo de teste por enquanto.

## 5. Resend

1. Crie a conta gratuita, com segundo fator.
2. Adicione o domínio `mail.orbitu.com.br`, na região São Paulo. Deixe desligados *Open tracking* e *Click tracking*: o segundo trocaria o endereço dos links de senha.
3. Copie os registros para a Cloudflare e espere *Verified*.
4. Ainda na Cloudflare, crie um registro TXT em `_dmarc` com `v=DMARC1; p=none`. Depois de duas semanas sem problema, troque `none` por `quarantine`.
5. Crie uma chave só com *Sending access*, limitada a esse domínio.

## 6. Trocar o endereço

Escolha um horário calmo e avise quem usa: todos entram de novo, religam os avisos e instalam o app outra vez.

Na Vercel, só em *Production*:

| Nome | Valor |
|---|---|
| `APP_URL` | `https://orbitu.com.br` |
| `EMAIL_TRANSPORT` | `resend` |
| `RESEND_API_KEY` | A chave do passo 5, marcada como sensível |
| `EMAIL_FROM` | `Orbitu <conta@mail.orbitu.com.br>` |
| `EMAIL_REPLY_TO` | `contato@orbitu.com.br` |
| `SIGNUP_MODE` | `invite` |
| `OPERATOR_NAME` | Seu nome completo. Fica público em Termos e Privacidade |
| `CONTACT_EMAIL` | `contato@orbitu.com.br` |

Se o agendador de lembretes já estiver publicado, troque também o `APP_URL` dele ([passos](../../workers/reminders/README.md)).

Faça um novo deploy. Se algo der errado, volte `APP_URL` ao valor antigo, esvazie `EMAIL_TRANSPORT` e publique de novo.

## 7. Provas

| O quê | Esperado |
|---|---|
| Abrir o endereço antigo em `/entrar` | Vai para o domínio novo, na mesma página |
| Abrir um convite com o endereço antigo | Abre no novo, com o convite |
| `/cadastro` em janela anônima, sem convite | "Só com convite" |
| Entrar com Google e com senha | Funciona |
| Recuperar a sua senha | O e-mail chega, com o link certo, e fora do spam |
| "Mostrar original" no Gmail | SPF, DKIM e DMARC com *PASS* |
| Responder ao e-mail | Chega ao seu e-mail, por `contato@` |
| Fim de `/termos` e `/privacidade` | Seu nome e o `contato@` |
| Saúde | E-mail "funcionando", sem falha |

**Aceite da entrega:** uma pessoa de fora abre um convite seu, cria conta com senha, confirma o e-mail, sai e recupera a senha. De preferência com um provedor que não seja o Gmail.

## 8. Publicar o app no Google

Só depois da prova "Só com convite":

1. No [Search Console](https://search.google.com/search-console), confirme a posse do domínio com a mesma conta do Google Cloud.
2. Na tela de consentimento, preencha a página inicial, `https://orbitu.com.br/privacidade` e o domínio autorizado.
3. Escolha *Publish app* e envie a marca para verificação. Pedimos só nome e e-mail, então não há revisão de dados sensíveis.
4. Entre com uma conta Google fora da antiga lista: com convite, entra; sem convite, é recusada.

## Abrir ao público

Só na 6.7, depois da consulta jurídica: `SIGNUP_MODE` passa a `open`, e um novo deploy. `SIGNUP_DAILY_MAX` muda o número de vagas; `EMAIL_DAILY_MAX` acompanha o plano da Resend.
