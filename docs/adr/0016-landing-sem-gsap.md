# ADR 0016: Landing sem GSAP

- **Status:** Aceita em 18/12/2026
- **Data:** 2026-12-17
- **Complementa:** [ADR 0009](0009-animacao.md)

## Contexto

O ADR 0009 autorizou a GSAP na landing. O wireframe aprovado pede que os mundos se aproximem com a rolagem normal, sem travar a página.

## Alternativas

- **GSAP com ScrollTrigger:** mesmo efeito em todos os navegadores, com mais JavaScript para baixar.
- **Animação de CSS ligada à rolagem:** sem JavaScript, mas nem todo navegador oferece.

## Decisão

CSS. O estado final é o padrão e a aproximação só entra onde há suporte. Sem suporte, ou com movimento reduzido, os mundos já aparecem juntos e nada se perde.

## Consequências

- A GSAP continua autorizada, se uma narrativa futura exigir.
- Mascote fora da tela não é animado, no app inteiro.
- Na demonstração, deslizar na vertical rola a página: Talvez é votado pelo botão ou pelo teclado, com o foco no baralho.

## Medição

Build de produção local, celular simulado, processador 4 vezes mais lento, rede de 1,6 Mb/s e 150 ms, três medições. Valores de laboratório, não de usuários reais.

| Medida | Resultado | Meta |
|---|---|---|
| LCP | 0,7 a 1,0 s | até 2,5 s |
| CLS | 0,03 | até 0,1 |
| Resposta a um voto | 56 a 72 ms | INP até 200 ms |
| JavaScript transferido | 165 KB | sem meta |
