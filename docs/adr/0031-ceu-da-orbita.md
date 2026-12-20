# ADR 0031: Céu da órbita

- **Status:** Aceita em 19/12/2026
- **Data:** 2026-12-19
- **Complementa:** [ADR 0022](0022-match-e-spoilers.md) e [ADR 0024](0024-nossos-e-planos.md)

## Contexto

Cada match vira uma estrela. O [plano da fase](../planos/fase-04.md) já definia uma constelação por temporada, dentro de Nossos, e um resumo sem nenhum número que dependa de voto. O desenho escolhido foi o A, "Prancha", entre três [estudos](../prototipos/ceu/index.html).

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Lugar da estrela | Calculado do número da temporada e do episódio | Guardar no banco: seria uma tabela sem necessidade |
| Ordem dos matches | Não entra no cálculo, e as estrelas seguem a ordem dos episódios | Ordem de chegada: ajudaria a deduzir quando alguém votou |
| Espaço entre estrelas | Pelo menos 57 unidades do desenho, que dão 44 px em tela de 320 px | Posição livre: estrelas juntas demais para o dedo |
| Temporada longa | Cada 27 episódios acrescentam um bloco ao céu, sem mover os anteriores | Encolher as estrelas |
| Linhas | Ligam cada estrela ativa à vizinha mais próxima | Ordem dos episódios: as linhas se cruzariam |
| Match desfeito | Fica no lugar, só em contorno e sem linha | Sumir: o match ainda aparece na lista |
| Resumo | Matches ativos, quantos já foram vistos e a temporada que mais rendeu, sem campeã em empate | Percentual ou faixa: revelam votos |
| Toque | Escolher mostra nome e estado; um link abre o match | Abrir direto: ninguém saberia qual é antes de entrar |
| Cores | `--color-sky` e `--color-on-sky`, iguais nos dois temas | Cor da paleta direto no componente |

## Consequências

- As linhas podem mudar quando entra uma estrela nova; os lugares, nunca.
- Mudar o cálculo em `src/modules/planning/sky.ts` redesenha o céu de todas as duplas.
- Abrir o céu não marca os matches novos como vistos, porque ele mostra uma temporada de cada vez. Quem faz isso é a lista.
- Os planetas têm cor fixa até a entrega 4.3, quando cada pessoa escolhe a sua ([ADR 0032](0032-planeta-e-conquistas.md)).
- Item sem temporada ou episódio não aparece no céu. Hoje não existe nenhum; um universo de filmes vai precisar de outra regra.
