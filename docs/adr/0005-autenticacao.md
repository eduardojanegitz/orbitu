# ADR 0005: Autenticação com Better Auth

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17

## Contexto

Login por Google e por senha, com MFA opcional e obrigatório para administradores.

## Problema

Os padrões da biblioteca não cobrem todas as nossas regras: o segundo fator não se aplica ao login com Google, e a exclusão de conta vem desativada.

## Alternativas

- **Aceitar os padrões:** um administrador entraria pelo Google sem segundo fator.
- **Proibir Google para todos com MFA:** seguro, mas ruim para quem não é administrador.
- **Regra própria na área administrativa.**

## Decisão

- `trustedProviders` vazio: o vínculo automático exige e-mail verificado pelo provedor.
- A área administrativa exige sessão recente criada com senha e segundo fator. Sessão do Google não entra.
- O plugin `admin` não é usado, pois inclui a função de entrar como outro usuário. O papel fica em tabela própria.
- Excluir a conta exige senha ou confirmação por e-mail.
- Sem registro de idade e aceite dos termos, a conta não cria nem aceita órbitas.

## Justificativa

Entrar como outra pessoa quebraria a promessa de votos privados.

## Consequências

Mantemos código próprio de papéis e a checagem do segundo fator. Quem usa Google deve ativar a proteção na própria conta Google; a interface precisa dizer isso.
