# ADR 0013: Regras da conta

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17
- **Complementa:** [ADR 0005](0005-autenticacao.md) e [ADR 0008](0008-limites-de-tentativas.md)

## Contexto

Lemos o código do Better Auth 1.7.30 e testamos ataques contra ele, com banco real. Alguns padrões não atendiam às nossas regras.

## Problema e decisão

| Padrão da biblioteca | Problema | O que fazemos |
|---|---|---|
| O link de confirmação ativa a conta sozinho | Alguém cadastra o e-mail de outra pessoa, ela clica, e a conta ativa tem a senha do invasor | Confirmar exige a senha do cadastro. Recuperar a senha também confirma o e-mail e pede idade e termos de novo |
| Todas as rotas ficam expostas | Entre elas, ler tokens do Google e listar sessões com o segredo | Lista de rotas permitidas, com os campos que cada resposta pode levar |
| Login com e-mail desconhecido levou 20 ms a mais | O tempo revela quem tem conta | Login, cadastro e recuperação levam no mínimo 400 ms; e-mails saem depois da resposta |
| Limite só por IP | Vários IPs podem atacar uma conta | Também 5 tentativas por minuto por conta e IP, e 100 por hora por conta |
| Tokens e foto do Google são guardados | Não usamos nenhum | Descartados antes de gravar |
| Logs citam e-mails | Dado pessoal em log | Filtro próprio, só com o evento e o tipo do erro |
| Tokens depois de `?` no endereço | Vão para logs e histórico de servidores | Ficam depois de `#` |
| Códigos reserva com `l`, `I` e `O` | Difíceis de copiar à mão | Alfabeto sem letras ambíguas |

Também decidimos:

- A sessão dura 30 dias fixos a partir da entrada. Trocar ou recuperar a senha encerra as outras.
- E-mails nunca citam o nome do cadastro, que poderia levar texto de um invasor à caixa de outra pessoa.
- Trocar a senha e desligar o segundo fator geram aviso por e-mail, com cota separada dos links.

## Alternativas

- **Confirmar com um clique:** mais cômodo, mas aceita o pré-cadastro por invasor.
- **Renovar a sessão a cada uso:** menos entradas, com sessão roubada valendo por tempo indefinido.
- **Conferir senhas vazadas no Have I Been Pwned:** melhora a proteção, mas acrescenta um serviço externo. Não adotado; pode ser reavaliado antes do lançamento.

## Consequências

- A pessoa digita a senha mais uma vez ao confirmar o e-mail.
- Quem souber o e-mail de alguém pode gastar as 100 tentativas por hora e impedir o login por senha daquela conta nesse período. Google, recuperação e sessões abertas continuam funcionando.
- Da mesma forma, 5 pedidos por hora esgotam os links daquele endereço.
- Ao atualizar a biblioteca, os testes de `tests/integration/identity.test.ts` precisam passar, e rotas novas continuam fechadas.
