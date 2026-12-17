# ADR 0011: Retenção e exclusão de dados

- **Status:** Aceita em 17/12/2026, com validação jurídica antes do lançamento
- **Data:** 2026-12-17

## Contexto

Encerrar uma órbita tira o acesso dos dois. Falta decidir quando os dados somem.

## Problema

Apagar na hora impede corrigir um engano e preservar prova de abuso. Guardar sem prazo contraria a promessa de privacidade.

## Alternativas

- **Apagar na hora:** máxima privacidade, sem volta.
- **30 dias e apagar:** tempo para exportar e denunciar.
- **Guardar até a exclusão da conta:** mais dados do que o produto precisa.

## Decisão

| Dado | Prazo |
|---|---|
| Votos, matches, planos e conversa de órbita encerrada | Fora do app na hora; ainda exportáveis por 30 dias; depois, apagados |
| Votos, ao excluir a conta | Apagados na hora; as órbitas são encerradas |
| Convite usado, cancelado ou expirado | 30 dias |
| Trechos anexados a denúncia | 180 dias após a conclusão |
| Registro de ações administrativas | 1 ano, sem conteúdo privado |
| Eventos publicados | 7 dias |
| Backups | 14 dias, então a exclusão completa leva até esse prazo a mais |

## Justificativa

Trinta dias cobrem arrependimento e denúncia sem criar um arquivo permanente.

## Consequências

A política de privacidade precisa dizer que cópias de segurança demoram mais. Os prazos dependem de validação jurídica.
