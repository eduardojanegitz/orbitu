# ADR 0021: Talvez e revisão de votos

- **Status:** Proposta, aguardando aprovação
- **Data:** 2026-12-18
- **Complementa:** [ADR 0019](0019-votos-e-matches.md) e [ADR 0020](0020-baralho.md)

## Contexto

A entrega 2.4 deixa a pessoa rever os próprios votos, decidir os Talvez e retirar um like que virou match (regras 15 e 19).

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Ordem das listas | A do catálogo, por temporada e episódio | Mais recentes primeiro: a hora do voto não é guardada, de propósito |
| Talvez em Meus votos | Aparece também ali, com os demais | Escondê-lo, e a pessoa acharia que o voto sumiu |
| Mudar um voto | Uma janela com o voto atual, as outras opções e "Manter como está" em foco | Três botões por linha, fáceis de tocar sem querer ao rolar |
| Desfazer match | A mesma janela mostra o aviso. O servidor recusa se o match nasceu depois que ela abriu, e o aviso aparece | Confirmar só pelo que a tela sabia |
| Texto do aviso | Diz que a outra pessoa pode deduzir quem mudou | Prometer segredo: quem não mudou o próprio voto sabe quem mudou |
| Resposta do servidor | As listas só mudam depois dela | Mudar antes, como no baralho: aqui não há ritmo a preservar |
| Match inativo | Em Meus votos, o like volta a constar só como "Curti" | Marcar ali o match desfeito, que pertence à lista de matches da 2.5 |

## Consequências

- Não há como apagar um voto e devolver o card ao baralho; só trocar entre as três opções. O blueprint não pede isso.
- Até a 2.5, quem teve um match desfeito pela outra pessoa só nota pela falta do "deu match" em Meus votos.
