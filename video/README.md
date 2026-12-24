# Vídeo de divulgação do Orbitu

Remotion, em projeto separado: tem o próprio `package.json`, e nada daqui vai para o site. O roteiro está em [docs/planos/video.md](../docs/planos/video.md).

Os mascotes, as capas, o letreiro e as cores são os do app, usados direto de `../src` pelo atalho `@app`. Se a marca mudar lá, o próximo vídeo já sai igual.

```powershell
cd video
npm install
npm run voz
npm run audio
npm run studio
npm run render
npm run render:vertical
npm run site
```

| Comando                      | Faz                                                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `voz`                        | Gera a narração. Pede `pip install edge-tts` e internet. Só algumas falas: `python scripts/voz.py t1 e1` |
| `audio`                      | Sintetiza a trilha e os efeitos, sem áudio de terceiros                                                  |
| `render` e `render:vertical` | `out/orbitu.mp4` (1080p, 80 s) e `out/orbitu-vertical.mp4` (30 s)                                        |
| `site`                       | Versão leve, capa e legendas, em `out/site`                                                              |

- Tempos das cenas: `src/tempo.json`, em quadros (120 quadros = 1 compasso = 2 s). A trilha lê o mesmo arquivo.
- Falas, legendas em inglês e a hora de cada uma: `src/narracao.json`.
- Endereço e chamada final: `TEXTOS`, em `src/Root.tsx`.
- Quadros soltos para revisar: `node scripts/quadros.mjs 100 900`, com `--vertical` para o corte em pé.
