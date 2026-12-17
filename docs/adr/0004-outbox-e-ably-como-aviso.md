# ADR 0004: Outbox e Ably apenas como aviso

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17

## Contexto

Matches e mensagens precisam chegar na hora, e o Neon é a fonte da verdade.

## Problema

Publicar antes do commit anuncia o que pode não existir; publicar depois pode falhar. Conteúdo no Ably cria uma segunda cópia de dados privados.

## Alternativas

- **Conteúdo completo no Ably:** mais rápido, mas replica mensagens em um terceiro.
- **Só aviso, com busca na API:** uma requisição a mais, com permissão sempre conferida.
- **Consulta periódica:** dispensa o Ably, mas manteria o Neon acordado.

## Decisão

O evento é gravado na mesma transação e publicado após o commit, só com tipo e id. Clientes recebem token JWT de até 1 hora com a permissão `message-subscribe` no canal da própria órbita. Só o servidor publica. Votos nunca geram evento.

## Justificativa

Um token vazado revela que algo aconteceu, não o quê. Ao encerrar a órbita, o servidor para de publicar, sem depender de revogação.

## Consequências

O cliente precisa ignorar avisos repetidos e buscar tudo ao reconectar. Se a publicação falhar e ninguém agir na órbita, o aviso só sai no cron diário.
