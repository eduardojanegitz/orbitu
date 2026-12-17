# Orbitu: marca e design system

**Slogan:** Dois mundos. Infinitas descobertas.

| Item | Status |
|---|---|
| Direção Cosmic Pop e paleta | Aprovada (blueprint v1.0) |
| Lettering Almanaque, Dupla Borracha, Bricolage Grotesque e DM Sans | Aprovados em 17/12/2026, refinados na Rodada 2 |
| Protótipo da descoberta e do match | Aprovado em 17/12/2026 |
| Tokens, componentes e microcopy deste documento | Aprovados em 17/12/2026 |
| Nomes dos mascotes | **Em aberto.** Sugestão: Giro (Planeta) e Pisca (Estrela) |
| Símbolo "o encontro" | Aprovado em 17/12/2026 |
| Favicon, ícone do iOS e imagem de compartilhamento | Aplicados na entrega 1.5 |
| Ícones PWA | Pendente, Fase 06 |

Referências vivas, abertas pelo servidor local `brand-board`:

- Catálogo do design system: `npm run dev` e http://localhost:3000/design-system ([versão aprovada na Fase 00](design-system/index.html))
- [Protótipo da descoberta](brand/rodada-2/index.html)
- [Folha da marca](brand/rodada-2/marca.html)
- [Estudos da Rodada 1](brand/rodada-1/index.html)

## Posicionamento

O Orbitu fortalece conexões que já existem. Não é aplicativo de namoro nem rede social. Arquétipos: Explorador e Companheiro.

## Direção visual

Um gibi espacial impresso, não um céu estrelado digital: papel creme, tinta escura, cor chapada e sombra sólida.

**O Almanaque organiza, o Gibi comemora.** A interface do dia a dia é editorial e calma. Raios, letras caindo e explosões ficam reservados para match e conquista.

Evitar: gradiente decorativo, neon, glassmorphism, emoji no lugar dos mascotes, sombra difusa e fotos de galáxia.

## Cor

Fonte única: [tokens.css](../src/ui/styles/tokens.css). Componentes usam tokens semânticos, nunca a paleta nem hexadecimais.

| Token | Hexadecimal | Papel |
|---|---|---|
| Cosmic Cream | `#F8EFDC` | Fundo do Day, tinta do Night |
| Deep Cosmos | `#282139` | Tinta do Day, texto sobre cor viva |
| Meteor Coral | `#FF7656` | Ação principal, curtir |
| Stellar Yellow | `#FBCB48` | Destaque, etiqueta, talvez |
| Orbit Lavender | `#B7A1ED` | Apoio, profundidade, sombra do Night |

- Cor viva é superfície, nunca cor de texto sobre fundo claro.
- Sobre cor viva, o texto é sempre `--color-on-vivid`, nos dois temas. Creme ou branco sobre coral reprova.
- Estado nunca depende só de cor: usar também ícone, forma ou texto.
- Vermelho de erro e verde de sucesso são complementares e só aparecem em mensagens e ações destrutivas.

### Cosmic Day e Cosmic Night

O Night não é inversão. Fundo e superfícies têm roxos próprios, o contorno vira creme e a sombra vira lavanda. Nos mascotes, só contorno, braços e pernas mudam; os rostos continuam com tinta escura.

### Contraste

Meta: WCAG 2.2 AA. Após qualquer mudança em tokens, rodar:

```powershell
npm test
```

Os testes verificam 18 pares nos dois temas e falham se algum reprovar. Pares novos entram em `CONTRAST_PAIRS`. Ele não cobre texto sobre ilustrações nem elementos desabilitados.

## Tipografia

- **Bricolage Grotesque 800** para títulos, com espaçamento de -0,035em.
- **DM Sans 400, 500 e 700** para texto e controles.
- Mínimo de 14 px. Texto de leitura em 17 px.
- Sem rótulos em caixa alta e sem destacar uma palavra isolada do título com cor.
- O lettering nunca é digitado com fonte. Em produção, as fontes serão servidas pelo próprio site.

## Símbolo

Dois mundos de tamanhos diferentes se cruzam, e a estrela do lettering brilha no que têm em comum. O estudo está em [brand/simbolo](brand/simbolo/index.html).

- Coral à esquerda, lavanda à direita, interseção creme. Contorno sempre em Deep Cosmos.
- Como ícone de app, vai sobre Stellar Yellow até a borda; o sistema arredonda.
- Abaixo de 48 px, sem a estrela e com traço mais grosso.
- Em uma cor, a interseção fica vazada.
- Área de proteção: um quarto da largura do símbolo em cada lado.
- Não girar, inverter as cores, igualar os círculos nem usar como mascote.
- Falta pesquisar marcas registradas antes do lançamento: círculos sobrepostos são uma forma comum.

## Forma e espaço

- Espaços em múltiplos de 4 px. Alvos de toque de 48 px, nunca abaixo de 44 px.
- Contorno de 3 a 3,5 px indica objeto.
- Sombra sólida só no que é principal: card do topo, votos e ação principal.
- Rotação de até 5 graus em cards e etiquetas. Campos e textos longos ficam retos.

## Mascotes

| | Planeta | Estrela |
|---|---|---|
| Personalidade | Curioso, impulsivo, desastrado | Observadora, espirituosa, sarcástica |
| Cor | Coral com anel amarelo | Amarela com topete torto |
| Mãos e botas | Lavanda | Coral |
| Assinatura | O anel balança e denuncia a emoção | Pálpebras a meio; só perde a pose no match |

- O brilho dos olhos é a estrela de quatro pontas do logotipo.
- Sem luvas brancas.
- Estados: à espera, curtiu, dúvida, recusa, expectativa, comemoração, erro e soneca, além de "toca aqui" no match.
- Não aparecem em exclusão de conta, segurança, denúncia, bloqueio nem privacidade.

## Movimento

| Ritmo | Duração | Uso |
|---|---|---|
| Toque | 160 ms | Botões, votos, chaves |
| Órbita | 420 ms | Cards, telas, painéis |
| Big bang | 640 ms | Só match e conquista |

- Animação nunca bloqueia a próxima ação.
- O match só é celebrado após confirmação do servidor.
- Com `prefers-reduced-motion`, as mudanças são imediatas e a informação é a mesma.
- Vibração e som dependem de interação prévia e de preferência da pessoa.

## Componentes

Botão, voto, campo, chave, seleção segmentada, etiqueta, estado, card de conteúdo (com versão sem spoiler), linha de match, aviso, toast, diálogo, tela vazia, carregamento, navegação, órbita ativa e balão de chat. Componentes React em [src/ui](../src/ui), com estilos em [components.css](../src/ui/styles/components.css). O Tailwind cuida do layout das telas e usa os mesmos tokens. Radix entra só quando o elemento nativo não bastar.

## Voz e microcopy

Três vozes:

- **Planeta:** frases curtas, entusiasmo. "Essa tem órbita!"
- **Estrela:** ironia gentil, nunca contra a pessoa. "Até que você tem bom gosto."
- **Interface:** clara e direta. "Código copiado."

| Situação | Quem fala | Humor |
|---|---|---|
| Descoberta, match, conquista, vazio | Mascotes e interface | Alto |
| Onboarding, convite, planejamento | Mascotes e interface | Leve |
| Erro comum | Interface | Nenhum na instrução; mascote pode ilustrar |
| Conta, segurança, privacidade, exclusão, denúncia | Só interface | Nenhum |

### Regras

1. O botão diz o que acontece: "Criar convite", não "Enviar". O nome se mantém na confirmação.
2. Erro explica o que houve e como resolver. Sem "Ops" e sem culpar a pessoa.
3. Não presumir gênero nem romance. Preferir "pessoa", "vocês" e "sua órbita". Evitar "bem-vindo(a)" e "casal" como padrão.
4. Uma piada por tela, no máximo. A informação vem antes.
5. Não usar culpa nem urgência para trazer alguém de volta.
6. Afinidade fala de interesses em comum, nunca da qualidade da relação.

### Privacidade também é texto

**Nenhum texto pode indicar se, quando ou como a outra pessoa votou.** Vale para mascotes, notificações, telas vazias e conquistas.

- Nunca: "Lia ainda não votou", "Lia mudou de ideia", "Falta só a Lia".
- Match desativado: "Este match não está mais ativo."
- Tela bloqueada: "Tem novidade na sua órbita.", sem título nem nome.
- Não prometer sigilo absoluto: um match revela interesse mútuo, e sua desativação revela que ele deixou de existir.

### Glossário

| Termo | Significado | Evitar |
|---|---|---|
| Órbita | Vínculo privado entre duas pessoas | Grupo, casal, sala |
| Universo | Conjunto de conteúdos | Categoria, lista |
| Match | Duas pessoas curtiram o mesmo item | Combinação |
| Talvez | Voto de indecisão | Pular |
| Nossos | Área de matches e planos | Wishlist |
