# Agendador dos lembretes

Um Worker da Cloudflare que guarda um código aleatório e uma hora e, na hora, chama `/api/reminders` no Orbitu com esse código. Não conhece planos, órbitas nem pessoas ([ADR 0028](../../docs/adr/0028-lembretes.md)).

```powershell
npm ci --prefix workers/reminders
npm run test:scheduler
```

O teste usa o motor da Cloudflare nesta máquina, sem conta. `npm run measure --prefix workers/reminders` repete a medição de atraso.

## Publicar

Só com aprovação. Crie a conta gratuita em [dash.cloudflare.com](https://dash.cloudflare.com/sign-up); se ela pedir cartão, pare. Depois, dentro desta pasta:

```powershell
npx wrangler login
```

```powershell
npx wrangler deploy
```

```powershell
npx wrangler secret put APP_URL
```

```powershell
npx wrangler secret put SCHEDULER_SECRET
```

`APP_URL` é o endereço do site, sem barra no fim. `SCHEDULER_SECRET` é um valor novo de 32 caracteres ou mais. Na Vercel, em Production, cadastre o mesmo `SCHEDULER_SECRET` e, em `SCHEDULER_URL`, o endereço que o `deploy` mostrou.

Se o segredo vazar, troque nos dois lados. Sem essas duas variáveis na Vercel, o Orbitu funciona e não oferece lembretes.
