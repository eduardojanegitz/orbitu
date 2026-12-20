# Plano da Fase 04, Cosmic Experience

> **Status:** aprovado em 19/12/2026, com as oito recomendações. Cada publicação ainda pede autorização própria.

**Objetivo:** o que a dupla já tem em comum ganha forma, e fica mais fácil escolher o que fazer hoje.

## Já decidido

Não volta à discussão: cada match é uma estrela, e match desfeito vira estrela inativa; a estrela reativada é a mesma; a constelação sai dos matches, sem tabela própria; o sorteio é decidido antes da animação; sem compras, sem caixas-surpresa pagas e sem 3D pesado; raios e explosões só em match e conquista; mascotes e planeta pessoal são coisas diferentes.

## Entregas

| Entrega | Conteúdo | Aceite |
|---|---|---|
| 4.1 Modo surpresa | Roleta em Nossos: filtros, sorteio, resultado e atalho para o plano | O servidor sorteia e a animação só mostra; em 10 mil sorteios simulados, todos os matches têm a mesma chance; com movimento reduzido, o resultado é o mesmo |
| 4.2 Céu da órbita | Constelação por temporada, estrela que abre o match, resumo do que a dupla tem em comum | Uma estrela nova não muda as outras de lugar; tudo funciona por teclado e tem lista equivalente; nenhum número depende de voto |
| 4.3 Planeta e conquistas | Planeta em Você, conquistas e peças para decorar | Conquista não se repete nem se perde; a outra pessoa não recebe nenhuma delas, nem pela API |
| 4.4 Sons e segredos | Sons, vibração e easter eggs | Tudo desligado por padrão; os três votos têm o mesmo som |
| 4.5 Prova final | Privacidade, desempenho em celular lento, acessibilidade | Critérios da fase cumpridos |

A roleta vem primeiro porque responde à pergunta que deu origem ao produto: "o que a gente faz hoje?". As entregas são independentes, e a ordem pode mudar.

O céu (4.2) e o planeta (4.3) começam por um desenho para você aprovar, antes do código. Para o céu, o escolhido foi o A, "Prancha"; para o planeta, o B, "Álbum". Para os sons (4.4), o timbre A, "Caixinha" ([ADR 0034](../adr/0034-sons-e-segredos.md)).

## Decisões aprovadas

Vale a opção marcada como recomendada.

### 1. Afinidade

O blueprint define `likes mútuos ÷ itens avaliados pelos dois`. Em [PRODUCT.md](../PRODUCT.md), eu recomendei mostrar isso em faixas. **Refiz a conta, e as faixas também revelam votos.**

Os matches são visíveis. Quem conhece o resultado descobre o número que falta: em quantos itens a outra pessoa votou.

| Exemplo: Lia curtiu 100 episódios, e 30 viraram match | O que Lia descobre |
|---|---|
| O app mostra 30% | Téo votou nos 100. Os outros 70 ele não curtiu, um por um |
| O app mostra a faixa "até um terço" | Téo votou em pelo menos 90. Pelo menos 60 dos 70 ele não curtiu |

Mínimo de itens e atualização semanal só atrasam a descoberta. O progresso também é secreto, pela regra 13.

- **Resumo feito só de matches (recomendado):** "23 matches, 6 já vistos, e a temporada 5 é a que mais rendeu". Os dois já veem esses dados, então não há o que deduzir. O nome seria "O que vocês têm em comum", sem percentual.
- **Faixas com mínimo e intervalo.** Mais perto do blueprint, com o vazamento acima.
- **Percentual.** Cumpre a fórmula e revela votos.

A própria seção 18.1 do blueprint manda priorizar a privacidade quando a estatística não puder ser segura. Aprovar a primeira opção substitui a fórmula.

### 2. Quem vê o planeta e as conquistas

Dois vazamentos possíveis. Uma peça ganha por terminar um universo mostraria o progresso de alguém. E uma peça ganha em uma órbita, vista em outra, mostraria que a pessoa tem outra órbita.

- **Conquistas e peças só para o dono; a outra pessoa vê o planeta básico (recomendado).** Forma e cor são livres desde o início e aparecem no céu da órbita. Anéis, luas e enfeites conquistados só o dono vê.
- **Planeta totalmente privado.** Mais simples, e o céu perde os dois planetas.
- **Planeta completo visível aos dois.** Mais social, com os dois vazamentos.

### 3. Conquistas

Nomes, critérios e recompensas propostos:

| Conquista | Critério | Peça |
|---|---|---|
| Decolagem | Formou a primeira órbita | Anel simples |
| Primeiro contato | Primeiro match | Uma lua |
| Saiu do papel | Primeiro match marcado como realizado | Bandeirinha |
| Punhado de estrelas | 5 matches na mesma órbita | Anel duplo |
| Céu cheio | 25 matches na mesma órbita | Poeira de estrelas |
| Maratona | 10 realizados na mesma órbita | Cometa |
| Temporada inteira | Votou em todos os episódios de uma temporada | Selo |
| Volta completa | Votou em todo um universo | Coroa de asteroides |

- Uma conquista nunca é perdida, mesmo se o match for desfeito, a órbita terminar ou o realizado for desmarcado.
- Sem sequência de dias, prazo, ranking, "faltam 3" ou porcentagem.
- As que dependem de votar contam qualquer voto, e nunca pedem curtidas.
- Quem já usa o site recebe o que já cumpriu, menos o que dependia de órbita já apagada.

### 4. Aviso de conquista

O blueprint cita notificação de conquista.

- **Só dentro do app, sem push (recomendado).** Quem completa vê na hora; a outra pessoa encontra quando abrir Você. Push de prêmio é o tipo de chamada de volta que o produto evita.
- **Categoria nova de push, desligada por padrão.**

### 5. Regras da roleta

- Entram os matches ativos e ainda não planejados nem realizados. Um filtro permite escolher a temporada, e outro, sortear algo já visto para rever.
- Todos têm a mesma chance.
- Sortear de novo não repete nenhum resultado até todos passarem. Fechar a tela recomeça.
- Com um match só, não há sorteio: o app mostra o match. Sem nenhum, explica e leva a Descobrir.
- A roda mostra até 8 nomes, com o sorteado entre eles, e informa entre quantos foi o sorteio.

Quem vê o resultado:

- **Só quem girou (recomendado).** De lá, a pessoa marca o plano ou leva uma mensagem pronta para a conversa, que ela mesma envia. Nada é salvo.
- **Os dois ao mesmo tempo.** Mais divertido à distância, mas exige que o app mostre quem está com a tela aberta, o que já recusamos na Fase 03.

### 6. O céu

- **Uma constelação por temporada, dentro de Nossos, com as opções Lista e Céu (recomendado).** Cada tela tem poucas estrelas, grandes o bastante para o toque. A posição é fixa, calculada do episódio, e não diz quando o match aconteceu.
- **Um céu único com tudo.** Mais impacto no início; com muitos matches, as estrelas ficam pequenas demais para tocar e exigem zoom.

### 7. Sons e vibração

- **Gerados pelo próprio navegador (recomendado):** originais, sem licença e sem arquivo para baixar. O timbre é mais simples.
- **Arquivos gravados ou licenciados.** Mais ricos, com custo ou licença a verificar.

Som e vibração são duas chaves em Preferências, desligadas por padrão. **Os três votos têm o mesmo som e a mesma vibração:** quem está ao lado no sofá não pode descobrir o voto pelo ouvido. Só match, roleta e conquista têm som próprio. A vibração só funciona em alguns navegadores, e a chave aparece apenas neles.

### 8. Easter eggs

Três, sem prêmio e sem efeito no app, para não virar obrigação. Nenhum cita Friends, para não sugerir associação oficial.

1. Cutucar o Planeta cinco vezes: o anel dispara e ele fica tonto, com um comentário da Estrela.
2. Segurar o símbolo do Orbitu: os dois lados se encontram de novo.
3. Cutucar um dos planetas no céu: passa uma estrela cadente.

## Custos e infraestrutura

Nenhum serviço externo, conta ou custo novo. Os desenhos usam SVG e CSS, sem biblioteca nova. Haverá migration na 4.3 (planeta e conquistas) e na 4.4 (preferências), só acrescentando dados. Cada publicação pede seu próprio "sim".

## Riscos

- **Conquista pode vazar por caminho indireto.** A varredura de privacidade passa a incluir planeta, conquistas, céu e roleta na mesma entrega em que nascem.
- **Excesso de enfeite.** O Almanaque continua sendo a base: nada disso entra em Descobrir além do som opcional.
- **Desempenho.** Céu e roleta só carregam quando abertos. Meta: responder em até 200 ms em celular lento simulado.
- **Dados novos.** Planeta e conquistas entram na exportação e na exclusão de conta na 4.3.

## Fora da fase

Universos personalizados, painel e moderação (05); auditorias e uso sem internet (06); Wrapped, cápsula do tempo e "Será que você me conhece?" (07).
