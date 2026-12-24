// Trilha e efeitos sonoros originais, sintetizados por código (nada de áudio de terceiros).
// Uso: node scripts/music.mjs → public/audio/trilha.wav, trilha-vertical.wav e sfx-*.wav
// Os instrumentos vêm do vídeo do DeResenha, também nosso; a música é outra.
// A trilha segue src/tempo.json: 120 BPM, 1 compasso = 2 s = 120 quadros a 60 fps.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const TEMPO = JSON.parse(readFileSync(join(RAIZ, 'src/tempo.json'), 'utf8'))
const SR = 44100
const BEAT = 60 / TEMPO.bpm
const BAR = BEAT * 4

/* ---------- utilitários ---------- */
const mtof = (m) => 440 * 2 ** ((m - 69) / 12)
let seed = 7
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1

function buffer(seconds) {
  const n = Math.ceil(seconds * SR)
  return { L: new Float32Array(n), R: new Float32Array(n), n }
}
/** Soma um som (função de t em segundos → amostra) num ponto do buffer, com pan (-1..1). */
function add(buf, start, dur, fn, gain = 1, pan = 0) {
  const s0 = Math.floor(start * SR)
  const n = Math.floor(dur * SR)
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2
  for (let i = 0; i < n; i++) {
    const j = s0 + i
    if (j < 0 || j >= buf.n) continue
    const v = fn(i / SR, i)
    buf.L[j] += v * gl
    buf.R[j] += v * gr
  }
}
const lp = (fc) => {
  const a = 1 - Math.exp((-2 * Math.PI * fc) / SR)
  let y = 0
  return (x, f) => {
    const aa = f ? 1 - Math.exp((-2 * Math.PI * f) / SR) : a
    return (y += aa * (x - y))
  }
}
const hp = (fc) => {
  const low = lp(fc)
  return (x) => x - low(x)
}
const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5))
const tri = (ph) => 1 - 4 * Math.abs(ph - Math.floor(ph + 0.5))
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d))

/* ---------- instrumentos ---------- */
const kick = (buf, t, g = 1) => {
  let ph = 0
  add(
    buf,
    t,
    0.5,
    (x) => {
      const f = 45 + 110 * Math.exp(-x * 28)
      ph += f / SR
      return Math.sin(2 * Math.PI * ph) * Math.exp(-x * 7) + (x < 0.004 ? rnd() * 0.4 : 0)
    },
    0.9 * g,
  )
}
const clap = (buf, t, g = 1) => {
  const h = hp(900)
  const l = lp(5000)
  add(
    buf,
    t,
    0.3,
    (x) => {
      const burst = x < 0.03 ? Math.exp(-((x % 0.01) * 300)) : 1
      return (
        l(h(rnd())) * Math.exp(-x * 14) * burst +
        Math.sin(2 * Math.PI * 190 * x) * Math.exp(-x * 30) * 0.4
      )
    },
    0.5 * g,
    0.05,
  )
}
const hat = (buf, t, g = 1, open = false) => {
  const h = hp(7000)
  add(buf, t, open ? 0.3 : 0.06, (x) => h(rnd()) * Math.exp(-x * (open ? 12 : 60)), 0.22 * g, 0.25)
}
const crash = (buf, t, g = 1) => {
  const h = hp(4000)
  add(buf, t, 2.2, (x) => h(rnd()) * Math.exp(-x * 1.9), 0.28 * g, -0.2)
}
const bass = (buf, t, m, dur, g = 1) => {
  const f = mtof(m)
  const l = lp(500)
  add(
    buf,
    t,
    dur,
    (x) =>
      l(saw(f * x) * 0.6 + Math.sin(2 * Math.PI * f * x) * 0.6, 300 + 1500 * Math.exp(-x * 9)) *
      env(x, 0.005, dur * 0.6),
    0.5 * g,
  )
}
/** Pluck de marimba/brinquedo: o som "festa" da trilha. */
const pluck = (buf, t, m, g = 1, pan = 0, dec = 0.25) => {
  const f = mtof(m)
  add(
    buf,
    t,
    dec * 5,
    (x) =>
      (Math.sin(2 * Math.PI * f * x) +
        0.35 * Math.sin(2 * Math.PI * f * 4 * x) * Math.exp(-x * 30) +
        0.2 * tri(f * 2 * x)) *
      env(x, 0.002, dec),
    0.18 * g,
    pan,
  )
}
const lead = (buf, t, m, dur, g = 1) => {
  const f = mtof(m)
  const l = lp(2500)
  add(
    buf,
    t,
    dur + 0.2,
    (x) => {
      const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * x) * Math.min(1, x * 4)
      const sq = Math.sign(Math.sin(2 * Math.PI * f * vib * x)) * 0.5 + saw(f * 1.005 * x) * 0.4
      return l(sq) * (x < dur ? env(x, 0.01, 0.5) : Math.exp(-(x - dur) * 30) * env(dur, 0.01, 0.5))
    },
    0.11 * g,
    0.15,
  )
}
const pad = (buf, t, notes, dur, g = 1) => {
  for (const [k, m] of notes.entries()) {
    const f = mtof(m)
    const l = lp(900)
    add(
      buf,
      t,
      dur + 0.6,
      (x) => {
        const a = Math.min(1, x / 0.5) * (x > dur ? Math.exp(-(x - dur) * 4) : 1)
        return l(saw(f * x) + saw(f * 1.006 * x)) * a
      },
      0.05 * g,
      k % 2 ? 0.4 : -0.4,
    )
  }
}
/** Acorde "metal" das pancadas da abertura. */
const stab = (buf, t, notes, g = 1) => {
  for (const m of notes) {
    const f = mtof(m)
    const l = lp(3000)
    add(
      buf,
      t,
      0.6,
      (x) =>
        l(saw(f * x) + saw(f * 1.01 * x), 400 + 4000 * Math.exp(-x * 10)) * env(x, 0.004, 0.16),
      0.09 * g,
    )
  }
}
const jingle = (buf, t, g = 1) => {
  const h = hp(6000)
  add(
    buf,
    t,
    0.12,
    (x) => h(rnd()) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 5200 * x)) * Math.exp(-x * 35),
    0.16 * g,
    0.5,
  )
}
const riser = (buf, t, dur, g = 1) => {
  const h = hp(500)
  let ph = 0
  add(
    buf,
    t,
    dur,
    (x) => {
      const p = x / dur
      ph += (180 + 1600 * p * p) / SR
      return (h(rnd()) * 0.5 + saw(ph) * 0.25) * p * p
    },
    0.35 * g,
  )
}

/* ---------- harmonia: Fá maior, com sétimas, para soar como noite e espaço ---------- */
const F = [53, 57, 60, 64],
  Dm = [50, 53, 57, 60],
  Bb = [46, 50, 53, 57],
  C = [48, 52, 55, 58],
  Gm = [55, 58, 62, 65]
const PROG = [F, Dm, Bb, C]
const ROOT = new Map([
  [F, 29],
  [Dm, 38],
  [Bb, 34],
  [C, 36],
  [Gm, 31],
])
/** Duas vozes que se respondem, como Giro e Pisca. */
const HOOK = [
  [77, 0, 81, 0, 0, 84, 0, 81],
  [77, 0, 74, 0, 0, 77, 0, 0],
  [74, 0, 77, 0, 0, 81, 0, 79],
  [76, 0, 79, 0, 82, 0, 79, 0],
]

/** Um compasso de groove. Partes: kick, clap, hat, bass, pluck, lead, jingle. */
function groove(buf, bar, parts, i = bar) {
  const t0 = bar * BAR
  const ch = PROG[i % 4]
  const root = ROOT.get(ch)
  for (let b = 0; b < 4; b++) {
    const t = t0 + b * BEAT
    if (parts.kick) kick(buf, t, parts.kick)
    if (parts.clap && b % 2 === 1) clap(buf, t, parts.clap)
    if (parts.hat) {
      hat(buf, t + BEAT / 2, parts.hat)
      if (parts.hat16) {
        hat(buf, t + BEAT / 4, parts.hat * 0.5)
        hat(buf, t + (3 * BEAT) / 4, parts.hat * 0.5)
      }
    }
    if (parts.jingle) {
      jingle(buf, t + BEAT / 2, parts.jingle)
      jingle(buf, t + BEAT / 4, parts.jingle * 0.5)
    }
  }
  if (parts.bass) {
    const pat = [0, 0, 12, 0, 0, 12, 7, 12]
    pat.forEach((o, k) => bass(buf, t0 + (k * BEAT) / 2, root + o, BEAT * 0.45, parts.bass))
  }
  if (parts.pluck) {
    for (const k of [1, 3, 4, 6])
      ch.forEach((m, n) => pluck(buf, t0 + (k * BEAT) / 2 + n * 0.008, m + 12, parts.pluck, n - 1))
  }
  if (parts.lead) {
    HOOK[i % 4].forEach((m, k) => m && lead(buf, t0 + (k * BEAT) / 2, m, BEAT * 0.42, parts.lead))
  }
}

/* ---------- arranjo ---------- */
const nota = (M, t, m, g = 0.8, pan = 0, d = 0.5) => pluck(M, t, m, g, pan, d)

/** "Tanto faz": um baixo teimoso que não resolve, e os balões por cima. */
function tantoFaz(M, b0, n, cheia) {
  for (let b = 0; b < n; b++) {
    const t = (b0 + b) * BAR
    ;[0, 1.5, 2, 3.5].forEach((k) => bass(M, t + k * BEAT, b % 2 ? 36 : 29, BEAT * 0.4, 0.9))
    hat(M, t + BEAT, 0.7)
    hat(M, t + 3 * BEAT, 0.7)
    nota(M, t + BEAT * 0.5, b % 2 ? 67 : 69, 0.7, -0.6, 0.15)
    nota(M, t + BEAT * 2.5, b % 2 ? 70 : 72, 0.7, 0.6, 0.15)
  }
  const fim = (b0 + n) * BAR
  riser(M, cheia, fim - cheia, 0.8)
  for (let t = cheia; t < fim - 0.02; t += BEAT / 4)
    kick(M, t, 0.2 + 0.35 * ((t - cheia) / (fim - cheia)))
}

/** A votação: groove leve, silêncio no suspense e a batida cheia no match. */
function votacao(M, inicio, match, fim) {
  const suspense = match - 2.7
  for (let t = inicio, i = 0; t < suspense - 0.01; t += BAR, i++)
    grooveEm(M, t, { kick: 0.8, hat: 0.8, bass: 0.9, pluck: 0.9, clap: i ? 0.7 : 0 }, i, suspense)
  pad(M, suspense, [53, 58, 60, 65], 2.4, 1.1)
  for (let t = suspense; t < match - 0.35; t += BEAT) {
    kick(M, t, 0.55)
    kick(M, t + 0.17, 0.35)
  }
  riser(M, match - 1.6, 1.6, 0.7)
  festa(M, match, fim)
}
function festa(M, t, fim) {
  crash(M, t, 1.3)
  kick(M, t, 1.4)
  stab(M, t, [53, 60, 65, 69, 72], 1.6)
  ;[77, 81, 84, 89].forEach((m, k) => nota(M, t + 0.08 * k, m, 1, k / 2 - 0.75, 0.6))
  for (let b = 0; t + b * BAR < fim - 0.01; b++)
    grooveEm(
      M,
      t + b * BAR,
      { kick: 1, clap: 1, hat: 1, hat16: true, bass: 1, pluck: 1, lead: 1 },
      b,
      fim,
    )
}
/** O groove em qualquer ponto, que cala no limite. Notas depois do limite não entram. */
function grooveEm(M, t, partes, i, limite) {
  const cheio = buffer(BAR + 1.5)
  groove(cheio, 0, partes, i)
  const s0 = Math.floor(t * SR)
  const corta = Math.floor((limite - t) * SR)
  for (let j = 0; j < cheio.n && s0 + j < M.n; j++) {
    const g = j < corta ? 1 : Math.max(0, 1 - (j - corta) / (0.12 * SR))
    M.L[s0 + j] += cheio.L[j] * g
    M.R[s0 + j] += cheio.R[j] * g
  }
}
/** Encerramento: groove e o acorde que enfim resolve. */
function encerra(M, t, fim) {
  crash(M, t, 1)
  stab(M, t, [53, 60, 65, 69], 1.1)
  const acorde = t + BAR * (fim - t > 5.5 ? 2 : 1.5)
  for (let x = t, i = 0; x < acorde - 0.01; x += BAR, i++)
    grooveEm(M, x, { kick: 1, clap: 1, hat: 0.9, bass: 1, pluck: 1, lead: 0.9 }, i, acorde)
  kick(M, acorde, 1.2)
  crash(M, acorde, 0.9)
  stab(M, acorde, [41, 53, 60, 65, 69], 1)
  pad(M, acorde, [53, 57, 60, 65, 69], fim - acorde, 1.7)
  ;[77, 81, 84, 89].forEach((m, k) => nota(M, acorde + 0.1 * k, m, 0.9, k / 2 - 0.75, 0.7))
}

const seg = (q) => q / TEMPO.fps
const cena = (lista, id) => {
  const c = lista.find((x) => x.id === id)
  return [seg(c.inicio), seg(c.inicio + c.duracao)]
}

/* O vídeo inteiro */
const music = buffer(seg(TEMPO.total) + 0.5)
{
  const M = music
  const L = TEMPO.cenas
  tantoFaz(M, 0, 4, seg(368))
  // Problema: a festa some. Notas soltas de quem não tem assunto.
  const [p] = cena(L, 'problema')
  ;[Dm, Bb, Gm, C].forEach((ch, b) => {
    pad(
      M,
      p + b * BAR,
      ch.map((m) => m),
      BAR * 0.98,
      0.8,
    )
    nota(M, p + b * BAR, ch[2] + 12, 0.7, -0.5, 0.6)
    nota(M, p + b * BAR + BEAT * 2.5, ch[1] + 12, 0.6, 0.5, 0.6)
  })
  // Marca: dois sons se aproximam pelos lados e viram um acorde.
  const [m, mf] = cena(L, 'marca')
  ;[65, 69, 72].forEach((x, k) => {
    nota(M, m + k * 0.18, x, 1, -0.9 + k * 0.3, 0.5)
    nota(M, m + 0.09 + k * 0.18, x + 12, 0.8, 0.9 - k * 0.3, 0.5)
  })
  crash(M, m + BEAT * 1.25, 0.8)
  stab(M, m + BEAT * 1.25, [53, 60, 65, 69], 1)
  for (let b = 1; b < 3; b++)
    grooveEm(
      M,
      m + b * BAR,
      { kick: 0.8, hat: 0.8, bass: 0.9, pluck: 1, clap: b > 1 ? 0.7 : 0 },
      b,
      mf,
    )
  const [v, vf] = cena(L, 'votar')
  votacao(M, v, v + 10, vf)
  // Segredo: só um tapete e uma caixinha de música.
  const [s] = cena(L, 'segredo')
  ;[Bb, F, Gm, F].forEach((ch, b) => {
    pad(M, s + b * BAR, ch, BAR * 0.98, 0.8)
    ;[0, 1, 2, 3].forEach((k) =>
      nota(M, s + b * BAR + k * BEAT, ch[(k * 2) % 4] + 24, 0.45, k / 2 - 0.75, 0.45),
    )
  })
  // Universos: prato a cada troca, de 3 em 3 tempos.
  const [u, uf] = cena(L, 'universos')
  for (let b = 0; b < 6; b++)
    grooveEm(
      M,
      u + b * BAR,
      { kick: 1, clap: 1, hat: 1, hat16: true, bass: 1, pluck: 0.9, lead: b > 1 ? 0.8 : 0 },
      b,
      uf,
    )
  for (let k = 0; k < 7; k++) crash(M, u + k * 1.5, 0.5)
  // Plano: groove, e o céu por último, sem bateria.
  const [l] = cena(L, 'plano')
  for (let b = 0; b < 4; b++)
    grooveEm(
      M,
      l + b * BAR,
      { kick: 0.9, clap: 0.8, hat: 0.8, bass: 1, pluck: 1, lead: b > 2 ? 0.7 : 0 },
      b,
      l + 8,
    )
  ;[Bb, F].forEach((ch, b) => {
    pad(M, l + 8 + b * BAR, ch, BAR, 1.3)
    for (let k = 0; k < 8; k++)
      nota(
        M,
        l + 8 + b * BAR + (k * BEAT) / 2,
        ch[k % 4] + 24 + (k > 3 ? 12 : 0),
        0.5,
        (k % 4) / 2 - 0.75,
        0.5,
      )
  })
  // Volta: o baixo teimoso do começo, e desta vez ele resolve.
  const [w, wf] = cena(L, 'volta')
  ;[0, 1.5, 2, 3.5].forEach((k) => bass(M, w + k * BEAT, 36, BEAT * 0.4, 0.9))
  riser(M, w + 1, 1, 0.7)
  festa(M, w + 2, wf)
  const [z, zf] = cena(L, 'fim')
  encerra(M, z, zf)
}

/* O corte em pé */
const vertical = buffer(seg(TEMPO.vertical.total) + 0.5)
{
  const M = vertical
  const L = TEMPO.vertical.cenas
  tantoFaz(M, 0, 3, seg(298))
  const [v, vf] = cena(L, 'votar')
  votacao(M, v, v + 6, vf)
  const [u, uf] = cena(L, 'universos')
  for (let b = 0; b < 5; b++)
    grooveEm(
      M,
      u + b * BAR,
      { kick: 1, clap: 1, hat: 1, hat16: true, bass: 1, pluck: 0.9, lead: b > 0 ? 0.8 : 0 },
      b,
      uf,
    )
  for (let k = 0; k < 6; k++) crash(M, u + k * 1.5, 0.5)
  const [z, zf] = cena(L, 'fim')
  encerra(M, z, zf)
}

/* ---------- efeitos avulsos (cada um num arquivo, para usar em <Audio> nas cenas) ---------- */
const sfx = {
  carimbo: (b) => {
    kick(b, 0, 1.2)
    const l = lp(1200)
    add(b, 0, 0.25, (x) => l(rnd()) * Math.exp(-x * 25), 0.8)
  },
  pop: (b) => {
    let ph = 0
    add(
      b,
      0,
      0.14,
      (x) => {
        ph += (300 + 1400 * (x / 0.14)) / SR
        return Math.sin(2 * Math.PI * ph) * Math.exp(-x * 30)
      },
      0.6,
    )
  },
  whoosh: (b) => {
    const l = lp(400)
    add(
      b,
      0,
      0.55,
      (x) => {
        const p = x / 0.55
        return l(rnd(), 300 + 5000 * Math.sin(Math.PI * p)) * Math.sin(Math.PI * p) ** 2
      },
      1.1,
    )
  },
  toque: (b) => {
    add(
      b,
      0,
      0.08,
      (x) => (Math.sin(2 * Math.PI * 1800 * x) * 0.6 + rnd() * 0.3) * Math.exp(-x * 80),
      0.7,
    )
  },
  tique: (b) => add(b, 0, 0.05, (x) => Math.sin(2 * Math.PI * 2400 * x) * Math.exp(-x * 120), 0.5),
  taque: (b) => add(b, 0, 0.05, (x) => Math.sin(2 * Math.PI * 1700 * x) * Math.exp(-x * 120), 0.5),
  plim: (b) => {
    for (const [r, g, d] of [
      [1, 1, 0.8],
      [2.76, 0.4, 0.4],
      [5.4, 0.2, 0.2],
    ])
      add(b, 0, 1.2, (x) => Math.sin(2 * Math.PI * 1318 * r * x) * Math.exp(-x / d), 0.3 * g)
  },
  coracao: (b) => {
    for (const [k, m] of [84, 88, 91].entries()) pluck(b, k * 0.06, m, 1.4, 0, 0.3)
  },
  /** A fatia que passa pelo ponteiro da roda. */
  passa: (b) =>
    add(
      b,
      0,
      0.06,
      (x) => (Math.sin(2 * Math.PI * 900 * x) + rnd() * 0.3) * Math.exp(-x * 90),
      0.55,
    ),
  papel: (b) => {
    const h = hp(2500)
    add(b, 0, 0.22, (x) => h(rnd()) * Math.sin((Math.PI * x) / 0.22) ** 2, 0.5)
  },
}

/* ---------- gravação ---------- */
function master(buf, gain = 1) {
  // Limitador suave (tanh) depois de um ganho geral.
  for (const ch of [buf.L, buf.R])
    for (let i = 0; i < ch.length; i++) ch[i] = Math.tanh(ch[i] * gain)
}
function wav(path, buf) {
  const n = buf.n
  const out = Buffer.alloc(44 + n * 4)
  out.write('RIFF', 0)
  out.writeUInt32LE(36 + n * 4, 4)
  out.write('WAVEfmt ', 8)
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20)
  out.writeUInt16LE(2, 22)
  out.writeUInt32LE(SR, 24)
  out.writeUInt32LE(SR * 4, 28)
  out.writeUInt16LE(4, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36)
  out.writeUInt32LE(n * 4, 40)
  for (let i = 0; i < n; i++) {
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf.L[i])) * 32767), 44 + i * 4)
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf.R[i])) * 32767), 46 + i * 4)
  }
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, out)
}

master(music, 1.1)
wav(join(RAIZ, 'public/audio/trilha.wav'), music)
master(vertical, 1.1)
wav(join(RAIZ, 'public/audio/trilha-vertical.wav'), vertical)
for (const [nome, fn] of Object.entries(sfx)) {
  const b = buffer(1.3)
  fn(b)
  master(b, 1)
  wav(join(RAIZ, `public/audio/sfx-${nome}.wav`), b)
}
console.log('Trilha e efeitos gravados em public/audio/')
