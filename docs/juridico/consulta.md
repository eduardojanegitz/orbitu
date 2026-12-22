# Material para a consulta jurídica

> **22/12/2026.** Para o profissional que vai revisar o Orbitu antes da abertura ao público. Escrito por quem desenvolve; nenhuma afirmação jurídica aqui foi validada.

## O que pedimos

1. Ler os [Termos](https://orbitu-one.vercel.app/termos) e a [Privacidade](https://orbitu-one.vercel.app/privacidade) e dizer o que mudar.
2. Ler a [avaliação de risco](avaliacao-de-risco.md) e dizer se a faixa e o método de idade se sustentam.
3. Responder às perguntas abaixo.
4. Dizer o que precisa estar pronto **antes** de abrir e o que pode vir depois.

## O Orbitu em um minuto

Aplicativo web gratuito, sem anúncio e sem receita, mantido por uma pessoa física no Brasil. Duas pessoas que já se conhecem votam em segredo em séries, filmes ou listas próprias. Quando as duas curtem o mesmo item, dá match, e elas podem conversar e marcar um plano. Está em teste com poucas pessoas convidadas.

A abertura será em duas etapas: primeiro com limite de contas novas por dia e fora dos buscadores, depois sem esse limite.

## Perguntas

**Idade e ECA Digital**

1. O serviço é de "acesso provável" por menores, apesar de se declarar só para adultos? Em que faixa de risco ele fica?
2. A autodeclaração basta? Se não, qual método serve com o menor dado possível?
3. Que obrigações valem para um serviço deste porte: supervisão parental, canal de denúncia, prazos, transparência?
4. Ao saber que uma conta é de menor, o que fazer com ela, com os dados e com a outra pessoa? Há dever de comunicar alguém?

**LGPD**

5. Qual a base legal de cada linha da tabela abaixo?
6. Quem mantém o Orbitu se enquadra como agente de pequeno porte (Resolução CD/ANPD 2/2022)? O tratamento é de alto risco? Basta o canal de contato, sem encarregado?
7. Votos e conversas podem revelar vida íntima. Isso muda o enquadramento ou exige relatório de impacto?
8. Os prazos de guarda são adequados? Em especial: 180 dias para denúncia, com nome e e-mail da pessoa denunciada mesmo depois de excluída a conta, e 1 ano para o registro da moderação.
9. Quando uma pessoa exclui a conta, a outra ainda baixa as mensagens por até 30 dias. Isso se sustenta?
10. O que falta para a transferência internacional (Resolução CD/ANPD 19/2024)?
11. Em que prazo e formato comunicar um incidente?

**Termos e responsabilidade**

12. É melhor abrir uma empresa antes do lançamento? O que muda para a pessoa física?
13. A guarda de registros de acesso por 6 meses (Marco Civil, art. 15) se aplica a uma pessoa física sem fim econômico? Hoje não guardamos esse histórico.
14. O pedido de aceite novo, com opção de baixar os dados e sair, é suficiente quando os termos mudam?
15. A contestação de suspensão por e-mail atende ao que a lei pede?
16. O uso de títulos, sinopses e imagens do TMDB, com a atribuição exigida e sem fins comerciais, traz algum risco de marca ou direito autoral?

## O que tratamos

| Dado | Para quê | Quem recebe | Até quando |
|---|---|---|---|
| E-mail, nome, avatar, senha protegida ou identificador do Google | Conta | Neon, Vercel; Resend, só o e-mail; Google, se usado | Exclusão da conta |
| Confirmação de 18 anos e último aceite | Regra de acesso | Neon | Exclusão da conta |
| IP e navegador da sessão | Segurança | Neon, Vercel | Até 30 dias |
| Votos, Talvez e favoritos, sem data | Encontrar matches | Neon | Exclusão da conta, ou 30 dias após o fim da órbita |
| Matches, planos, mensagens, reações e universos | Uso pela dupla | Neon | 30 dias após o fim da órbita |
| Denúncia, relato e trechos escolhidos | Moderação | Neon | 180 dias após a análise |
| Registro da moderação, só com códigos, motivo e hora | Prestação de contas | Neon | 1 ano |
| Endereço de aviso do aparelho | Avisos escolhidos | Neon; serviço de push do navegador | Fim da sessão |
| IP e código sem nome, com órbita aberta | Atualizar a tela | Ably | Conforme o Ably; não verificado |
| Código aleatório e hora do lembrete | Lembrete de plano | Cloudflare, quando for ligada | Até o envio |
| IP ao carregar imagens | Mostrar o catálogo | TMDB | Conforme o TMDB; não verificado |
| Cópia de segurança cifrada | Recuperação | Computador de quem mantém o Orbitu | 14 dias |

O banco e o servidor ficam em São Paulo. Quem administra o banco tem acesso técnico a tudo, inclusive aos votos. O painel não os mostra. O roteiro de incidente está no [guia de operação](../operacao.md).

## O que já existe

- Baixar, corrigir e excluir os dados no próprio app, e por link para quem não consegue entrar.
- Denúncia, bloqueio e encerramento, inclusive 30 dias depois do fim da órbita.
- Moderação com motivo obrigatório para ler trechos e registro que não pode ser alterado.
- Aceite novo quando os textos mudam de sentido.

## Ainda falta

- Nome de quem responde e endereço de contato nas páginas, que dependem do domínio.
- Revisão de segurança por uma pessoa de fora.

## Resposta

| Data | Profissional | O que pediu | O que foi feito |
|---|---|---|---|
| | | | |
