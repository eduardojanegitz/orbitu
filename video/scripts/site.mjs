// Prepara o vídeo para um site, depois de "npm run render": node scripts/site.mjs
// Grava em out/site/ o MP4 leve (720p, que toca antes de baixar tudo), a capa e as legendas pt e en.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { RAIZ } from './webpack.mjs'

const SAIDA = join(RAIZ, 'out/site')
const ORIGEM = join(RAIZ, 'out/orbitu.mp4')
const CAPA_EM = '34.8' // "Deu match!", com a dupla e a carta
mkdirSync(SAIDA, { recursive: true })

const ler = (f) => JSON.parse(readFileSync(join(RAIZ, 'src', f), 'utf8'))
const FALAS = ler('narracao.json')
const DURACAO = ler('narracao-duracao.json')
const hora = (q) => new Date((q / 60) * 1000).toISOString().slice(11, 23)

for (const [lang, campo] of [
  ['pt', 'texto'],
  ['en', 'en'],
]) {
  const blocos = FALAS.map((n, i) => {
    if (!n[campo]) throw new Error(`Falta a legenda ${lang} da fala ${n.id}`)
    // A legenda fica um pouco mais na tela, sem encostar na próxima.
    const fim = Math.min(n.inicio + DURACAO[n.id] + 24, (FALAS[i + 1]?.inicio ?? Infinity) - 2)
    return `${hora(n.inicio)} --> ${hora(fim)}\n${n[campo]}`
  })
  writeFileSync(join(SAIDA, `orbitu-video.${lang}.vtt`), `WEBVTT\n\n${blocos.join('\n\n')}\n`)
}

const ffmpeg = (...args) =>
  execFileSync(
    process.execPath,
    [
      join(RAIZ, 'node_modules/@remotion/cli/remotion-cli.js'),
      'ffmpeg',
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      ...args,
    ],
    { cwd: RAIZ, stdio: 'inherit' },
  )
const escala = ['-vf', 'scale=1280:720:flags=lanczos']
ffmpeg(
  '-i',
  ORIGEM,
  ...escala,
  '-r',
  '30',
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-crf',
  '24',
  '-pix_fmt',
  'yuv420p',
  '-c:a',
  'aac',
  '-b:a',
  '128k',
  '-movflags',
  '+faststart',
  join(SAIDA, 'orbitu-video.mp4'),
)
ffmpeg(
  '-ss',
  CAPA_EM,
  '-i',
  ORIGEM,
  '-frames:v',
  '1',
  ...escala,
  '-q:v',
  '3',
  join(SAIDA, 'orbitu-video.jpg'),
)

for (const f of [
  'orbitu-video.mp4',
  'orbitu-video.jpg',
  'orbitu-video.pt.vtt',
  'orbitu-video.en.vtt',
])
  console.log(`${f}: ${(statSync(join(SAIDA, f)).size / 1024).toFixed(0)} KB`)
