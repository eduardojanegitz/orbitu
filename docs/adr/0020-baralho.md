# ADR 0020: Baralho e tela Descobrir

- **Status:** Proposta, aguardando aprovação
- **Data:** 2026-12-18
- **Complementa:** [ADR 0018](0018-catalogo.md) e [ADR 0019](0019-votos-e-matches.md)

## Contexto

A entrega 2.3 põe a votação real na tela. O plano pedia um embaralhamento próprio de cada pessoa, "guardado na conta", igual em qualquer aparelho e sem repetir card votado.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Ordem | Calculada por hash da pessoa, da órbita e do item. Nada a guardar | Semente ou lista gravada: mais uma coluna para exportar, apagar e proteger, com o mesmo resultado |
| Próximos cards | Sempre "os que ainda não votei", 12 por vez | Páginas numeradas, que pulam ou repetem card quando se vota em dois aparelhos |
| Envio do voto | O card sai na hora e o voto segue em segundo plano. Se falhar, o card volta com aviso | Esperar a resposta a cada card, o que trava o ritmo |
| Like já virou match em outro aparelho | O voto anterior fica, com aviso. Desfazer é na 2.4, com confirmação | Desfazer o match sem querer |
| Match nesta entrega | Aviso curto, só depois da resposta do servidor | Antecipar a comemoração da 2.5, ou esconder o match |
| Filtro de temporada | No endereço da página | Estado só na memória, perdido ao recarregar |
| Imagem | Inteira, em 16:9, direto do TMDB e sem informar a página de origem | Recortar, ou copiar para o nosso servidor |

## Consequências

- Item novo no catálogo entra no meio da ordem de quem ainda não votou nele. A ordem relativa dos outros não muda.
- Conhecer os ids não revela votos: a ordem independe deles, e a lista do que falta só é entregue à própria pessoa.
- O aviso de match some em 8 segundos, e a lista de matches só chega na 2.5.
- `getDeck` usa SQL manual, que o lint de votos não enxerga. Fica no módulo `discovery` e filtra pela vaga da própria pessoa.
