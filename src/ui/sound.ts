/**
 * Sons e vibração do app, gerados pelo navegador na hora: originais, sem arquivo e sem licença
 * (ADR 0034). Os dois começam desligados e só tocam depois de um toque da pessoa.
 *
 * Os três votos são o mesmo `vote`: quem está ao lado não descobre o voto pelo ouvido nem pela
 * vibração. Nenhuma função aqui recebe qual foi o voto.
 */
export const SOUND_COOKIE = 'sound'
export const HAPTICS_COOKIE = 'haptics'
export const parseOn = (value: string | undefined) => value === 'on'
export const onValue = (on: boolean) => (on ? 'on' : 'off')

export type Cue =
  'vote' | 'match' | 'pass' | 'spun' | 'award' | 'dizzy' | 'meet' | 'comet' | 'hello'

const VIBRATION: Partial<Record<Cue, number[]>> = {
  vote: [12],
  match: [30, 60, 30, 60, 90],
  spun: [20, 40, 60],
  award: [20, 50, 60],
}

const enabled = (name: 'sound' | 'haptics') => document.documentElement.dataset[name] === 'on'

export const canVibrate = () => typeof navigator !== 'undefined' && 'vibrate' in navigator

let context: AudioContext | undefined
let output: GainNode | undefined

function audio() {
  if (!context) {
    context = new AudioContext()
    output = context.createGain()
    output.gain.value = 0.6
    output.connect(context.destination)
  }
  // Só um toque libera o som. Os avisos que chegam depois, como o match, reaproveitam este.
  if (context.state === 'suspended') void context.resume()
  return context
}

type Note = { f: number; at?: number; d?: number; g?: number; type?: OscillatorType; cut?: number }

function note({ f, at = 0, d = 0.15, g = 0.3, type = 'sine', cut }: Note) {
  const ctx = audio()
  const start = ctx.currentTime + at
  const oscillator = ctx.createOscillator()
  const volume = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(f, start)
  volume.gain.setValueAtTime(0, start)
  volume.gain.linearRampToValueAtTime(g, start + 0.005)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + d)
  let last: AudioNode = volume
  if (cut) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = cut
    volume.connect(filter)
    last = filter
  }
  oscillator.connect(volume)
  last.connect(output!)
  oscillator.start(start)
  oscillator.stop(start + d + 0.02)
}

/** Um sino pequeno: a nota e dois harmônicos que somem antes. */
const bell = (f: number, at = 0, d = 0.9, g = 0.22) => {
  note({ f, at, d, g })
  note({ f: f * 2, at, d: d * 0.5, g: g * 0.25 })
  note({ f: f * 3.01, at, d: d * 0.25, g: g * 0.1 })
}

/** Timbre "Caixinha", aprovado em 20/12/2026 (docs/prototipos/sons). */
const CUES: Record<Cue, () => void> = {
  vote: () => {
    note({ f: 660, d: 0.12, g: 0.22, cut: 2400 })
    note({ f: 1320, d: 0.06, g: 0.05 })
  },
  match: () => [523, 659, 784, 1047].forEach((f, i) => bell(f, i * 0.09, 1.1)),
  pass: () => note({ type: 'triangle', f: 1800, d: 0.03, g: 0.08, cut: 3000 }),
  spun: () => {
    bell(784, 0, 1.2)
    bell(1175, 0.07, 1.2, 0.14)
  },
  award: () => {
    bell(880, 0, 0.6)
    bell(1319, 0.14, 1.4)
    ;[2093, 2637, 3136].forEach((f, i) => note({ f, at: 0.3 + i * 0.06, d: 0.3, g: 0.05 }))
  },
  dizzy: () => {
    for (let i = 0; i < 6; i++) bell(1047 - i * 70, i * 0.07, 0.4, 0.12)
  },
  meet: () => {
    bell(523, 0, 0.8)
    bell(784, 0.22, 1.2)
  },
  comet: () => {
    note({ f: 2400, d: 0.7, g: 0.1 })
    bell(1568, 0.6, 0.8, 0.08)
  },
  hello: () => bell(784, 0, 0.7),
}

/** Toca, se a pessoa ligou. Uma falha do navegador nunca atrapalha a tela. */
export function cue(name: Cue) {
  try {
    if (enabled('sound')) CUES[name]()
    const pattern = VIBRATION[name]
    if (pattern && enabled('haptics') && canVibrate()) navigator.vibrate(pattern)
  } catch {
    // Sem som neste aparelho: a tela continua igual.
  }
}

export function applySound(name: 'sound' | 'haptics', on: boolean) {
  document.documentElement.dataset[name] = onValue(on)
}
