# ADR 0030: Modo surpresa

- **Status:** Aceita em 19/12/2026
- **Data:** 2026-12-19
- **Complementa:** [ADR 0022](0022-match-e-spoilers.md), [ADR 0024](0024-nossos-e-planos.md) e [ADR 0025](0025-conversa.md)

## Contexto

O blueprint pede uma roleta que sorteie entre os matches, com resultado que a animação não possa mudar. As regras vieram aprovadas no [plano da fase](../planos/fase-04.md).

## Decisões

| Tema | Decisão | Alternativa descartada |
|---|---|---|
| Quem sorteia | O servidor, com o gerador seguro do Node | O navegador: o resultado poderia depender da animação |
| De onde sai | Só da lista de matches, que os dois já veem | Incluir favoritos: um resultado contado à outra pessoa revelaria um favorito |
| Repetição | O navegador informa o que já saiu nesta tela, e o servidor exclui | Guardar no banco: seria um histórico sem utilidade |
| Volta nova | O último sorteado fica fora do primeiro sorteio | Permitir: o mesmo resultado duas vezes seguidas parece defeito |
| Nomes na roda | Temporada e episódio nas fatias; o título que passa pelo ponteiro aparece embaixo | Título na fatia: ilegível no celular |
| Espera | A roda gira por cerca de 3 segundos, e um botão pula | Sem pular: animação não pode bloquear a pessoa |
| Movimento reduzido | O resultado aparece na hora | Versão lenta da animação |
| Sugerir na conversa | O endereço leva só o código do match; o texto nasce no servidor e espera no campo | Enviar sozinho: a pessoa perderia a escolha |
| Marcar quando ver | Abre o formulário de plano que já existe | Um segundo formulário na roleta |

## Consequências

- Se um match for desfeito ou marcado entre o sorteio e o toque, a tela do match mostra o estado atual.
- A ordem anterior só vale enquanto a tela está aberta: em outro aparelho, o sorteio começa do zero.
- O sorteio responde a um `POST`, mesmo sem gravar nada, porque cada resposta é diferente.
