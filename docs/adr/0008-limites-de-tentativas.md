# ADR 0008: Limites de tentativas no PostgreSQL

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17

## Contexto

Login, código de convite e envio de e-mail precisam de limites que valham em todas as instâncias.

## Problema

O padrão do Better Auth guarda contadores em memória, e cada instância da Vercel tem a sua.

## Alternativas

- **Memória:** grátis, mas ineficaz em ambiente serverless.
- **Redis gerenciado:** adequado, com mais um fornecedor.
- **PostgreSQL:** sem serviço novo, com uma escrita por tentativa.

## Decisão

Better Auth com `storage: "database"` e uma tabela nossa, com incremento atômico, para convites e e-mails. Limites iniciais: 5 logins por minuto por conta e IP, 10 códigos por hora por conta e 5 e-mails por hora por destinatário.

## Justificativa

O volume é baixo e o banco já existe.

## Consequências

Um ataque volumoso gasta cota do Neon. Nesse caso, migramos para Redis ou usamos o firewall da Vercel.
