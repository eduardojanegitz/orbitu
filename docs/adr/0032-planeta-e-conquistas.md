# ADR 0032: Planeta e conquistas

- **Status:** Aceita em 19/12/2026
- **Data:** 2026-12-19
- **Complementa:** [ADR 0019](0019-votos-e-matches.md) e [ADR 0031](0031-ceu-da-orbita.md)

## Contexto

O [plano da fase](../planos/fase-04.md) define oito conquistas, cada uma com uma peça para o planeta da pessoa. Só o dono as vê: uma peça ganha por votar mostraria progresso, e uma ganha em outra órbita mostraria que ela existe. O desenho escolhido foi o B, "Álbum", entre três [estudos](../prototipos/planeta/index.html).

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Quando nasce | Na mesma transação do aceite, do match, do realizado ou do voto que a cumpriu | Calcular ao abrir o álbum: perderia o que foi desfeito antes disso |
| Repetição | A chave da tabela é a pessoa mais a conquista | Conferir antes de gravar: falha com dois pedidos ao mesmo tempo |
| O que se guarda | A conquista, se a peça está no planeta e se já foi vista. Sem data nem órbita | Guardar data e órbita: diriam quando e com quem |
| Resposta da API | Traz em `earned` só as conquistas novas de quem agiu | Devolver as dos dois: contaria a uma pessoa as da outra |
| Sem match | `earned` depende só dos votos de quem votou | Nenhuma: é a regra de privacidade dos votos |
| Temporada e universo | Contam qualquer voto, na mesma órbita | Contar curtidas: empurraria a pessoa a curtir |
| Aviso | Uma vez, dentro do app. Se houver match junto, ele vem primeiro | Push: é chamada de volta |
| A outra pessoa | Encontra as dela em Você, com uma etiqueta. Nada avisa em outra tela | Aviso ao vivo: interromperia sem necessidade |
| Cintura do planeta | Anel simples, anel duplo e asteroides: um por vez, garantido no servidor | Só na tela: dois aparelhos deixariam duas peças |
| No céu | Superfície e cor dos dois. Nem o dono vê ali as próprias peças | Mostrar as próprias: os dois veriam telas diferentes sem saber por quê |
| Antes de escolher | Superfície e cor calculadas do id da pessoa, sempre iguais | Guardar no cadastro: seria dado sem escolha |
| Quem já usa o app | A migration concede o que já foi cumprido, como novidade em Você | Um aviso para cada uma, todos de uma vez |

## Consequências

- O catálogo pode ganhar episódios. Quem já tem Temporada inteira ou Volta completa continua com elas.
- As regras vivem em dois lugares: `src/modules/planet/rules.ts` e o SQL da migration. Depois de publicada, a migration não muda mais; regra nova vale dali em diante.
- Mudar o cálculo do planeta inicial muda o de quem nunca escolheu.
- Trocar a cor não avisa a outra pessoa: ela vê quando abrir o céu.
- Se a pessoa sair da tela pelo link da comemoração do match, o aviso da conquista não aparece, e ela fica como nova em Você.
