# ADR 0009: Ferramentas de animação

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17

## Contexto

O protótipo aprovado usa SVG e um conjunto próprio de molas.

## Problema

Escolher ferramentas sem carregar três bibliotecas na tela de votação.

## Alternativas

- **Só código próprio:** leve, mas a narrativa da landing daria muito trabalho.
- **GSAP, Motion e Rive em tudo:** pesado e redundante.
- **Cada uma em seu lugar.**

## Decisão

Mascotes em SVG com o mecanismo do protótipo. Motion para gestos e transições do app. GSAP só na landing, carregado sob demanda. Sem Rive.

## Justificativa

Os mascotes já funcionam sem Rive, que exigiria um editor e arquivos próprios.

## Consequências

O mecanismo dos mascotes precisa de testes e manutenção nossa.
