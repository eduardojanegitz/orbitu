# Plano da Fase 05, Infinite Worlds

> **Status:** aprovado em 21/12/2026, com as nove recomendações. Concluído em 21/12/2026: as seis entregas estão no ar, e a prova está no [ADR 0041](../adr/0041-prova-da-fase-05.md).

**Objetivo:** a dupla pode criar o próprio universo, e quem opera o Orbitu ganha um painel para cuidar do catálogo, das denúncias e da saúde do serviço sem enxergar o que é privado.

**Aceite da fase** ([PRODUCT.md](../PRODUCT.md)): universo de uma órbita é invisível às outras; administrador sem segundo fator não entra; toda ação administrativa fica registrada.

## Já decidido

Não volta à discussão:

- Administradores não acessam rotineiramente votos, favoritos, Talvez ou conversas.
- Não existe impersonação.
- Universos criados por pessoas nunca são públicos nesta versão.
- Imagens não ficam no PostgreSQL.
- Sem custo mensal: nenhum serviço pago e nenhum recurso faturável sem um "sim" próprio.

## Entregas

| Entrega | Conteúdo | Aceite |
|---|---|---|
| 5.1 Papéis e entrada do painel | `/admin` separado do app, papéis, segundo fator na entrada, registro de toda ação | Sem papel ou sem segundo fator, o painel responde 404; cada ação deixa registro, inclusive as recusadas |
| 5.2 Moderação | Fila de denúncias, trechos com registro de quem leu, suspender conta, encerrar órbita, desfazer bloqueio a pedido | Substitui o `npm run moderation`; ler um trecho sem justificativa é impossível |
| 5.3 Catálogo e categorias | Universos do TMDB pelo painel, sincronização, categorias e escolha do universo dentro da órbita | Friends continua igual; universo novo aparece só depois de sincronizado; votos de um universo não se misturam com os de outro |
| 5.4 Universos da órbita | A dupla cria o próprio universo, com itens, ordem e capa desenhada | Universo de uma órbita é invisível às outras, também pela API e no painel; nada revela voto ao editar ou apagar |
| 5.5 Métricas e monitoramento | Painel com números agregados, saúde das integrações e consumo dos planos gratuitos | Nenhum número permite chegar a uma pessoa ou a um voto; contagens pequenas aparecem como "menos de 10" |
| 5.6 Prova da fase | Privacidade, permissões, auditoria, acessibilidade e celular lento | Critérios da fase cumpridos |

A 5.1 vem primeiro porque tudo depende dela. A moderação vem logo depois porque é o que falta para abrir ao público: hoje, denúncias só são atendidas à mão.

## Decisões para aprovar

Vale a opção marcada como recomendada.

### 1. Papéis e permissões

O blueprint pede a matriz antes de qualquer código.

| Ação | Operação | Editor | Moderação | Administração |
|---|---|---|---|---|
| Ver painel, métricas agregadas e saúde das integrações | Sim | Sim | Sim | Sim |
| Gerenciar universos públicos, categorias e sincronizar o TMDB | Não | Sim | Não | Não |
| Ver a fila de denúncias | Não | Não | Sim | Não |
| Ler trechos denunciados, com justificativa | Não | Não | Sim | Não |
| Suspender e reativar conta, encerrar órbita, desfazer bloqueio | Não | Não | Sim | Não |
| Ver conta: nome, e-mail, criação, último acesso, situação | Não | Não | Sim, só de quem está numa denúncia | Sim |
| Encerrar sessões de uma conta | Não | Não | Sim | Sim |
| Dar e tirar papéis | Não | Não | Não | Sim |
| Ler o registro de auditoria | Não | Não | O das próprias ações | Sim, inteiro |
| Votos, favoritos, Talvez, progresso, conversas, planetas, universos da órbita | Não | Não | Não | Não |

- **Papéis separados, somáveis numa mesma conta (recomendado).** Uma pessoa pode ter mais de um. Ninguém dá papel a si mesmo, e o primeiro administrador é criado por um comando em `scripts/ops`, nunca pela tela.
- **Um papel único de administrador.** Mais simples para a equipe de hoje, que é você. Contraria o pedido de permissões granulares do blueprint.

### 2. Segundo fator

O segundo fator de hoje só vale para quem entra com senha: quem entra pelo Google não passa por ele, e só liga o segundo fator quem tem senha.

- **Código do aplicativo autenticador na entrada do painel, válido por 12 horas (recomendado).** Vale para senha e Google. Quem tem papel precisa ter senha e segundo fator ligados; quem só usa o Google cria uma senha em Segurança antes. Sem isso, o painel responde 404 como uma rota inexistente.
- **Exigir o segundo fator no login de quem tem papel.** Não funciona com o Google, que não passa pelo nosso segundo fator.
- **Contas separadas só para o painel.** Mais isolamento e uma conta a mais para cuidar. Possível depois, sem refazer nada.

### 3. Auditoria

- **Tabela só de acréscimo (recomendado).** Registra quem fez, o quê, sobre o quê, quando, a justificativa e se foi recusado. O banco recusa alteração e exclusão, também para o painel. O registro guarda identificadores, nunca o texto lido. Guarda por 1 ano, até a consulta jurídica dizer outro prazo.
- **Só o log da Vercel.** Já existe, mas some em poucos dias no plano gratuito e não dá para consultar pelo painel.

### 4. Universos da órbita: quem pode o quê

O cuidado aqui é não revelar voto. Uma regra como "não dá para editar porque alguém votou" contaria que a outra pessoa votou.

- **Os dois adicionam; cada um edita e apaga só o que criou; editar mantém os votos (recomendado).** Apagar um item apaga também os votos e o match dele, para os dois, e o match some como qualquer match desfeito. Nenhuma tela informa quantos votos um item tem. A edição serve para corrigir. Se mudar o sentido, quem criou apaga e cria de novo.
- **Os dois editam e apagam tudo.** Mais livre, e um pode desfazer o trabalho do outro sem aviso.
- **Editar zera os votos dos dois.** Protege o sentido do voto, mas zerar avisa o outro: ele vê o item de volta no baralho e deduz que houve edição.

Outras regras:

- O universo é da órbita e tem o mesmo destino que ela: some 30 dias depois do fim, como o resto ([ADR 0011](../adr/0011-retencao.md)).
- Entra na exportação dos dois.
- Pode ser denunciado como a conversa: o trecho vai junto da denúncia.
- Limites: 10 universos por órbita, 500 itens por universo, 80 letras no nome e 500 na descrição.

### 5. Imagens dos universos da órbita

O blueprint fala em capa e imagens, e aprovou o Cloudflare R2 para guardá-las.

- **Capas desenhadas, escolhidas numa lista, como os avatares; sem envio de foto nesta fase (recomendado).** Zero custo e nenhuma conta nova. Também tira o maior risco: imagem enviada por pessoa exige moderação de imagem, e uma foto imprópria guardada por nós é problema legal sério. Os itens usam a mesma arte, com a cor do universo.
- **Envio de fotos pelo R2.** Mais pessoal. Pelo que conheço, a Cloudflare pede um meio de pagamento até para o plano gratuito do R2; eu confirmaria na documentação antes. Só entraria com o seu "sim", e com verificação de tipo, tamanho, metadados e moderação.

### 6. Categorias e escolha do universo

Hoje cada órbita vê só Friends.

- **Categorias no banco (Séries, Filmes, Da órbita) e um seletor de universo no topo de Descobrir (recomendado).** O baralho, os matches, o céu e a roleta passam a valer por universo, e a órbita lembra o último escolhido. Um universo novo do TMDB só aparece depois da primeira sincronização completa.
- **Um baralho único misturando tudo.** Menos toques, mas mistura Friends com "restaurantes da cidade" e quebra o céu por temporada.

A escolha de quais séries ou filmes entram é de conteúdo, e fica com você pelo painel. Nenhum universo novo entra no site sem o seu pedido.

### 7. Conquistas e colecionáveis no painel

O blueprint pede gerenciamento de conquistas e colecionáveis.

- **No painel, só leitura: lista, critério e quantas pessoas têm cada uma, com o limite de "menos de 10" (recomendado).** Os critérios continuam no código, testados, porque mudar um critério muda o que já foi ganho.
- **Critérios editáveis pelo painel.** Flexível, e mudar uma regra sem teste pode dar ou tirar conquistas de muita gente de uma vez.

### 8. Métricas

- **Só agregados de contas, órbitas, matches, mensagens e erros, por dia ou semana, com "menos de 10" no lugar de números pequenos (recomendado).** Nada contado a partir de votos, nem por episódio. Com poucos usuários, "episódio mais curtido" já diria quem curtiu.
- **Incluir agregados de votos com limite mínimo.** Mais interessante para conteúdo, e ainda arriscado enquanto a base for pequena.

### 9. Monitoramento

- **Painel com o que já temos no banco (recomendado):** sincronizações do TMDB, falhas de push, avisos do tempo real, lembretes, limites de tentativa e consumo estimado de cada plano gratuito, com alerta visual perto do limite. Tudo gravado sem dado pessoal.
- **Sentry no plano gratuito, além disso.** Está no blueprint e acha erro de navegador que hoje não vemos. Exige criar conta, ajustar a CSP e filtrar tudo antes de enviar. Proponho isso numa entrega à parte, com o seu "sim" para criar a conta.

## Custos e infraestrutura

- Com as recomendações, nenhum serviço novo, nenhuma conta nova e nenhum custo.
- Sentry e R2 só entram com um "sim" próprio.
- Haverá migrations em todas as entregas menos a 5.6, todas só acrescentando dados. Cada uma vai ao site antes do código, como hoje.

## Riscos

- **O painel é o alvo mais valioso do site.** Por isso: 404 para quem não pode entrar, segundo fator na entrada, sessão do painel de 12 horas, limite de tentativas no código, CSP própria e nenhuma ação em massa.
- **Universo da órbita é texto livre escrito por pessoas.** Pode haver ofensa dirigida à outra pessoa. Para isso servem a denúncia com trecho, o bloqueio e o fim da órbita, que já existem.
- **A escolha de universo toca baralho, céu, roleta, conquistas e privacidade.** A varredura de privacidade passa a repetir tudo para cada universo.
- **"Temporada inteira" e "Volta completa" passam a valer por universo.** Um universo da órbita com 3 itens daria uma conquista fácil. Proposta: universos da órbita não contam para essas duas.

## Fora da fase

PWA, auditoria externa e lançamento (06); Será que você me conhece?, Cápsula do tempo, Wrapped e Universo misterioso (07); universos públicos criados por pessoas; envio de fotos, salvo aprovação na decisão 5.
