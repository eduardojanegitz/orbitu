# Avaliação de risco para crianças e adolescentes

> **Rascunho para a consulta jurídica, 22/12/2026.** Escrito por quem desenvolve o Orbitu, não por profissional do direito. Não declara conformidade.

## O serviço

O Orbitu liga duas pessoas que já se conhecem, por convite. Cada uma vota em segredo em séries, filmes ou listas que a dupla cria. Quando as duas curtem o mesmo item, dá match, e a dupla pode conversar e marcar um plano. É gratuito, sem anúncio, e declarado só para maiores de 18 anos.

## O que aponta para risco menor

- Não há busca de pessoas, sugestão de contatos, perfil público nem grupo: cada órbita tem duas pessoas, e a entrada depende de um convite aceito.
- Não há anúncio, compra, recompensa paga, sorteio com valor nem perfil comercial.
- Não há envio de foto, áudio ou vídeo. O que se escreve só aparece para a outra pessoa da órbita.
- O catálogo traz título, sinopse e imagem de divulgação, sem exibir episódios.
- Sair, bloquear e denunciar estão ao alcance de um toque, e a outra pessoa não é avisada do motivo.

## O que aponta para risco maior

- Mascotes e visual de história em quadrinhos podem atrair menores.
- Existe conversa privada entre duas pessoas, e um adulto pode convidar um menor que ele conhece.
- O texto livre, na conversa e nos universos da órbita, não passa por filtro. A moderação só vê o que alguém denuncia.
- A idade é declarada pela própria pessoa, sem prova.
- O catálogo pode incluir obras com classificação indicativa de 18 anos. O app não mostra a classificação.
- Conquistas e avisos podem incentivar o uso repetido. Não há sequência diária nem prazo que faça perder algo.

## Riscos e o que já fazemos

| Risco | Chance | Dano | O que existe | O que sobra |
|---|---|---|---|---|
| Menor cria conta declarando idade falsa | Média | Médio | Declaração separada do aceite, entrada só com convite, denúncia "parece ter menos de 18 anos", suspensão | Ninguém confere a idade |
| Adulto usa a conversa para aliciar | Baixa | Muito alto | Só com convite aceito, sem busca de pessoas, bloqueio, denúncia com trechos, suspensão | Depende de alguém denunciar |
| Pressão ou vigilância entre as duas pessoas | Média | Alto | Votos nunca revelados, nenhum horário nem pista, saída sem aviso | Pressão fora do app |
| Conteúdo impróprio escrito pela dupla | Baixa | Médio | Visível só para as duas, denúncia com cópia | Sem filtro automático |
| Uso excessivo | Baixa | Baixo | Um aviso de texto fixo, desligado até a pessoa ativar | Sem limite de tempo |
| Vazamento de dados | Baixa | Alto | Isolamento testado, segredos fora do código, cópias cifradas, roteiro de incidente | Revisão por uma pessoa de fora ainda não feita |

A chance e o dano são estimativas de quem desenvolve, sem dados de uso.

## Idade

Escolhemos manter a declaração "Tenho 18 anos ou mais", com um motivo próprio de denúncia ([ADR 0047](../adr/0047-privacidade-termos-e-idade.md)).

O guia da ANPD de dezembro de 2026 trata a autodeclaração como método não confiável. Ele a proíbe em serviço vedado a menores, associa serviço impróprio a risco moderado e coloca a autodeclaração no baixo risco, faixa em que diz não haver necessidade de aferir. O Orbitu não tem conteúdo proibido, o que sugere baixo risco. Mas ele mesmo se declara só para adultos, e isso pode levar a outra leitura. **É a primeira pergunta da consulta.**

Se for preciso outro método, existe um ponto único no cadastro para recebê-lo. Preferimos um que confirme só "maior de 18", sem guardar documento nem rosto.

## Quando refazer

Antes de abrir ao público, e sempre que entrar envio de imagem, grupo, busca de pessoas, universo público, conteúdo para adultos, anúncio ou cobrança.

## Fontes

- [Lei 15.211/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm), lida até o art. 34; o restante, só em resumo
- [Guia da ANPD sobre aferição de idade](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-mecanismos-de-afericao-de-idade.pdf/@@display-file/file), trechos sobre autodeclaração, dispensa e níveis de risco
