# ADR 0048: Prova e abertura ao público

- **Status:** Aceita em 22/12/2026. A abertura ainda pede um "sim" próprio. As seis escolhas marcadas com ✔ foram aprovadas pelo responsável
- **Data:** 2026-12-22
- **Complementa:** [plano da Fase 06](../planos/fase-06.md), [ADR 0044](0044-navegadores-acessibilidade-e-carga.md) e [ADR 0046](0046-dominio-email-e-entrada.md)

## Contexto

O código está pronto, mas quatro condições dependem de outras pessoas ou de compra. E as vagas aprovadas na 6.5, 30 gerais e 30 para convidados por dia, dariam até 840 contas em duas semanas, contra cerca de 40 duplas ativas que o banco gratuito aguenta.

## Decisões

| Tema | Decisão | Alternativa recusada |
|---|---|---|
| Divisão ✔ | Prova e preparo agora; abertura quando nada mais impedir | Esperar tudo: problemas só apareceriam na véspera |
| O que impede ✔ | Domínio e e-mail, leitura jurídica, um iPhone e um Android, cópia em dia. A revisão externa é esperada, sem impedir | Revisão externa obrigatória |
| Vagas ✔ | 5 gerais e 5 para convidados por dia, também com a variável vazia. Substitui os 30 do ADR 0046 | 30 e 30: o banco poderia parar até o mês virar |
| Segunda etapa ✔ | Depois de 14 dias e só com os critérios do [roteiro](../planos/lancamento.md) cumpridos | Automática |
| Buscadores ✔ | `SEARCH_INDEXING=on` libera quatro páginas públicas. O padrão do app inteiro continua `noindex` | Site inteiro; ou `robots.txt`, que impede a leitura mas não a listagem |
| Logotipo do TMDB ✔ | O responsável baixa da página oficial | Abrir sem ele |
| Mascotes | Giro, o planeta, e Pisca, a estrela. O texto para leitor de tela diz os dois: "Planeta Giro" | Só o nome: quem não vê o desenho não saberia o que é |
| Conferência do site | `npm run site:check`, sem conta e sem gravar nada | Testes completos contra o site: criariam contas e votos em produção |

## Consequências

- Com 5 vagas gerais, uma pessoa mal-intencionada pode gastá-las em um dia: o limite por endereço é 10 por hora. A reserva dos convidados continua de pé. Se acontecer, o caminho é voltar a `invite`.
- `site:check` não vê o que exige conta. Entrar, votar e receber aviso continuam conferidos por pessoas.
- Página nova que deva aparecer na busca usa `searchable` e entra na lista de `tests/unit/search.test.ts`.
