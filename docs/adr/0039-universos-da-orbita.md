# ADR 0039: Universos da órbita

- **Status:** Aceita em 21/12/2026
- **Data:** 2026-12-21
- **Complementa:** [plano da Fase 05](../planos/fase-05.md), [ADR 0019](0019-votos-e-matches.md), [ADR 0025](0025-conversa.md), [ADR 0037](0037-moderacao.md) e [ADR 0038](0038-catalogo-e-categorias.md)

## Contexto

A 5.4 deixa a dupla criar os próprios universos: listas livres, como restaurantes ou passeios, votadas como uma série. O plano da fase já tinha decidido quem edita o quê, as capas desenhadas e os limites. As sete decisões que faltavam foram aprovadas em 21/12/2026.

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Quem pode o quê | Os dois adicionam itens; cada um edita e apaga só os próprios. Quem criou o universo muda nome, descrição e capa, e é quem o apaga, levando os itens dos dois. A confirmação diz quantos itens da outra pessoa vão junto. Os dois mudam a ordem | Apagar só quando todos os itens forem de quem criou: trava a dupla |
| Apagar item com match | Votos dos dois saem; o match fica inativo, como um match desfeito, e sai de Nossos. O nome e os detalhes saem do banco; a linha do item fica sem texto, para o card da conversa mostrar "Item apagado". Sem match, o item sai inteiro | Apagar match, plano e cards: some um pedaço da conversa da outra pessoa |
| Ordem | O baralho de um universo da órbita segue a ordem da dupla, igual para os dois; item novo vai para o fim | Ordem sorteada, como no TMDB |
| Capas | 8 desenhos com cor própria (pipoca, prato, mapa, livro, fone, controle, mala, estrela). O item repete a capa do universo, gravada como `cover:<nome>` no lugar da imagem do TMDB | Foto enviada: pede o R2, pagamento e moderação de imagem |
| Aviso à outra pessoa | Card na conversa quando um universo é criado ou apagado, sem aviso no aparelho. Item novo não avisa | Nenhum card: apagar levaria o trabalho do outro sem registro |
| Denúncia | Quem denuncia pode escolher o que a outra pessoa escreveu nos universos (nome, descrição e itens), como escolhe mensagens. O trecho guarda o tipo (`excerpt_kind`) | Universo fora da denúncia: ofensa num item ficaria sem prova |
| Conquistas e céu | Universo da órbita não conta para Temporada inteira nem Volta completa. O céu mostra a explicação dos filmes. A roleta funciona | Contar: 3 itens dariam uma conquista |

## Isolamento

- O universo guarda `orbit_id`, `source = ORBIT` e `kind = LIST`. O banco recusa um universo de órbita sem dona e autor, publicado ou numa categoria.
- Qualquer outra órbita, quem não entrou e o painel recebem o mesmo 404 de um id inexistente: no seletor, no voto, nas rotas de edição e no baralho, que confere a dona de novo.
- O painel e a sincronização olham só `source = TMDB`.
- Apagar a órbita leva universos, itens, votos e matches no mesmo comando: as chaves de voto e de match para o item passaram de `RESTRICT` para `NO ACTION`, conferidas no fim do comando.
- Nenhuma tela ou resposta de edição diz se alguém votou. A prova de privacidade apaga um item com voto e outro sem, e confere que a outra pessoa recebe as mesmas mudanças.

## Consequências

- Universos da órbita entram na exportação dos dois, com quem criou cada item, e saem com a órbita, 30 dias depois do fim ([ADR 0011](0011-retencao.md)).
- Limites: 10 universos por órbita, 500 itens por universo, 80 caracteres no nome e 500 na descrição.
- Textos que falavam só de episódio ganharam versão para item da órbita: a etiqueta "Da órbita", "Sem detalhes." e a comemoração do match.
