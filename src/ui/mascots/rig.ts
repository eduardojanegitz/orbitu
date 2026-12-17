import { isStill, onMotionChange } from '../motion'
import { sparkle } from '../icons'

export type MascotKind = 'planet' | 'star'
export type MascotPose =
  'idle' | 'like' | 'maybe' | 'no' | 'wait' | 'match' | 'five' | 'oops' | 'sleep'

// Cores próprias da ilustração: não mudam com o tema. Só o contorno usa var(--line).
const INK = '#282139',
  LAV = '#B7A1ED',
  CORAL = '#FF7656',
  YEL = '#FBCB48',
  EYE = '#FFFBF1'
let uid = 0
const n1 = (v: number) => v.toFixed(1)

const BASE = {
  x: 0,
  y: 0,
  rot: 0,
  sq: 1,
  lhx: 50,
  lhy: 196,
  rhx: 250,
  rhy: 190,
  lfx: 124,
  lfy: 290,
  rfx: 178,
  rfy: 290,
  lx: 0,
  ly: 0,
  lidL: 0,
  lidR: 0,
  bL: 0,
  bR: 0,
  bt: 0,
  mw: 20,
  mc: 0.5,
  mo: 0,
  mt: 0,
  ring: -11,
  happy: 0,
  hop: 0,
}
type Param = keyof typeof BASE
type Pose = Record<Param, number>
const PARAMS = Object.keys(BASE) as Param[]

const POSES: Record<MascotKind, Record<MascotPose, Partial<Pose>>> = {
  planet: {
    idle: { mo: 0.12, mw: 22 },
    like: {
      y: -12,
      sq: 1.06,
      lhx: 34,
      lhy: 74,
      rhx: 264,
      rhy: 84,
      bL: 10,
      bR: 12,
      mw: 29,
      mo: 0.55,
      mc: 0.45,
      ring: -20,
      ly: -4,
    },
    maybe: {
      rot: -6,
      lhx: 96,
      lhy: 222,
      rhx: 206,
      rhy: 62,
      lx: 6,
      ly: -8,
      lidL: 0.3,
      bL: -6,
      bR: 12,
      mw: 16,
      mc: -0.25,
      mt: 5,
      ring: 4,
    },
    no: {
      y: 5,
      sq: 0.93,
      rot: 4,
      lhx: 62,
      lhy: 244,
      rhx: 240,
      rhy: 246,
      lx: -4,
      ly: 9,
      lidL: 0.3,
      lidR: 0.3,
      bt: 9,
      mw: 17,
      mc: -0.75,
      ring: 9,
    },
    wait: {
      y: -4,
      sq: 1.04,
      lhx: 134,
      lhy: 208,
      rhx: 168,
      rhy: 206,
      rfx: 160,
      lx: 2,
      ly: -9,
      bL: 8,
      bR: 8,
      bt: 5,
      mw: 10,
      mo: 0.2,
      mc: 0,
    },
    match: {
      y: -26,
      sq: 1.07,
      lhx: 34,
      lhy: 26,
      rhx: 266,
      rhy: 26,
      lfx: 84,
      lfy: 264,
      rfx: 218,
      rfy: 264,
      happy: 1,
      mw: 39,
      mo: 0.95,
      mc: 0.3,
      ring: -16,
      hop: 1,
    },
    five: {
      y: -22,
      x: 10,
      rot: 9,
      sq: 1.06,
      lhx: 46,
      lhy: 74,
      rhx: 296,
      rhy: 70,
      lfx: 92,
      lfy: 270,
      rfx: 190,
      rfy: 290,
      happy: 1,
      mw: 37,
      mo: 0.9,
      mc: 0.3,
      ring: -22,
    },
    oops: {
      rot: 21,
      x: 10,
      y: 4,
      lhx: 26,
      lhy: 104,
      rhx: 282,
      rhy: 172,
      lfx: 74,
      lfy: 252,
      lx: 4,
      ly: 6,
      bL: 13,
      bR: 13,
      bt: 8,
      mw: 15,
      mo: 0.6,
      mc: -0.3,
      ring: 18,
    },
    sleep: {
      y: 8,
      sq: 0.94,
      rot: 8,
      lhx: 116,
      lhy: 222,
      rhx: 190,
      rhy: 226,
      lidL: 0.92,
      lidR: 0.92,
      mw: 9,
      mo: 0.16,
      mc: 0,
      ring: 5,
    },
  },
  star: {
    idle: {
      lhx: 92,
      lhy: 206,
      rhx: 246,
      rhy: 204,
      lidL: 0.38,
      lidR: 0.38,
      lx: 3,
      bR: 5,
      mw: 19,
      mc: 0.35,
      mt: -5,
    },
    like: {
      rot: 5,
      lhx: 92,
      lhy: 206,
      rhx: 262,
      rhy: 84,
      lidL: 0.3,
      lidR: 0.3,
      lx: 4,
      bL: 3,
      bR: 10,
      mw: 25,
      mc: 0.6,
      mo: 0.14,
      mt: -4,
    },
    maybe: {
      rot: -4,
      lhx: 184,
      lhy: 192,
      rhx: 116,
      rhy: 196,
      lidL: 0.55,
      lidR: 0.18,
      lx: -6,
      ly: 1,
      bL: -5,
      bR: 12,
      mw: 14,
      mc: -0.1,
      mt: -4,
    },
    no: {
      rot: 3,
      lhx: 22,
      lhy: 152,
      rhx: 278,
      rhy: 148,
      lidL: 0.5,
      lidR: 0.5,
      lx: 4,
      ly: -5,
      bL: 8,
      bR: 8,
      mw: 16,
      mc: -0.4,
    },
    wait: {
      lhx: 92,
      lhy: 206,
      rhx: 196,
      rhy: 172,
      lx: 7,
      ly: 8,
      lidL: 0.4,
      lidR: 0.4,
      bR: 5,
      mw: 10,
      mc: 0,
      mt: 3,
    },
    match: {
      y: -30,
      sq: 1.07,
      lhx: 34,
      lhy: 30,
      rhx: 266,
      rhy: 30,
      lfx: 92,
      lfy: 262,
      rfx: 212,
      rfy: 270,
      happy: 1,
      mw: 30,
      mo: 0.85,
      mc: 0.4,
      hop: 1,
    },
    five: {
      y: -24,
      x: -10,
      rot: -9,
      sq: 1.06,
      lhx: 4,
      lhy: 70,
      rhx: 252,
      rhy: 78,
      lfx: 112,
      lfy: 290,
      rfx: 210,
      rfy: 268,
      happy: 1,
      mw: 29,
      mo: 0.8,
      mc: 0.4,
    },
    oops: {
      rot: -4,
      lhx: 92,
      lhy: 206,
      rhx: 160,
      rhy: 112,
      lidL: 0.7,
      lidR: 0.7,
      ly: 4,
      bt: 5,
      mw: 18,
      mc: -0.35,
      mt: 3,
    },
    sleep: {
      y: 6,
      rot: -9,
      lhx: 120,
      lhy: 200,
      rhx: 184,
      rhy: 202,
      lidL: 1,
      lidR: 0.62,
      lx: 5,
      ly: 3,
      mw: 11,
      mc: 0.2,
      mt: -3,
    },
  },
}
type Point = [number, number]
type Eye = [x: number, y: number, rx: number, ry: number]
type Anatomy = {
  skin: string
  mitt: string
  sh: [Point, Point]
  hip: [Point, Point]
  eyes: [Eye, Eye]
  mouth: Point
  brow: number
  arm: number
  leg: number
}
const KIND: Record<MascotKind, Anatomy> = {
  planet: {
    skin: CORAL,
    mitt: LAV,
    sh: [
      [80, 150],
      [220, 150],
    ],
    hip: [
      [126, 200],
      [174, 200],
    ],
    eyes: [
      [125, 112, 19, 29],
      [170, 109, 20, 31],
    ],
    mouth: [150, 147],
    brow: 70,
    arm: 96,
    leg: 92,
  },
  star: {
    skin: YEL,
    mitt: CORAL,
    sh: [
      [74, 126],
      [226, 126],
    ],
    hip: [
      [131, 196],
      [169, 196],
    ],
    eyes: [
      [131, 126, 16, 23],
      [168, 124, 16, 24],
    ],
    mouth: [152, 163],
    brow: 93,
    arm: 104,
    leg: 98,
  },
}
// Ponta de cima torta, como um topete, e braços desiguais: a silhueta própria da Estrela.
const STAR_BODY = 'M166 50L178 101L233 110L196 148L206 202L152 178L98 204L106 150L66 112L122 102Z'

/** Mascote articulado em SVG: cada pose é um conjunto de números perseguido por molas. */
export class MascotRig {
  private readonly k: Anatomy
  private cur: Pose
  private goal: Pose
  private readonly vel: Pose
  private readonly el: Record<string, SVGElement> = {}
  private readonly svg: SVGSVGElement
  private t = Math.random() * 9
  /** Só quem está na tela gasta processamento. */
  visible = true
  private readonly watcher =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => {
          this.visible = entries.at(-1)!.isIntersecting
        })
  private readonly blink = 2 + Math.random() * 3

  constructor(
    host: HTMLElement,
    private readonly kind: MascotKind,
    pose: MascotPose,
  ) {
    this.k = KIND[kind]
    this.cur = { ...BASE, ...POSES[kind][pose] }
    this.goal = this.cur
    this.vel = Object.fromEntries(PARAMS.map((p) => [p, 0])) as Pose
    const a = 'm' + ++uid,
      k = this.k,
      st = 'stroke-linecap="round" stroke-linejoin="round"'
    const eye = (i: 0 | 1) => {
      const [x, y, rx, ry] = k.eyes[i]
      return `<g data-p="eye${i}"><clipPath id="${a}e${i}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${EYE}"/><g clip-path="url(#${a}e${i})"><g data-p="pupil${i}"><ellipse cx="${x}" cy="${y}" rx="${rx * 0.62}" ry="${ry * 0.62}" fill="${INK}"/><path d="${sparkle(x + rx * 0.18, y - ry * 0.2, ry * 0.34, rx * 0.36)}" fill="${EYE}"/></g><rect data-p="lid${i}" x="${x - rx}" y="${y - ry}" width="${rx * 2}" height="0" fill="${k.skin}" stroke="${INK}" stroke-width="5"/></g><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="5"/></g><path data-p="joy${i}" d="M${x - rx} ${y + 5}Q${x} ${y - ry * 1.25} ${x + rx} ${y + 5}" fill="none" stroke="${INK}" stroke-width="8" ${st}/>`
    }
    const ring = (n: string, d: string) =>
      `<g data-p="${n}"><path d="${d}" fill="none" stroke="var(--line)" stroke-width="30" ${st}/><path d="${d}" fill="none" stroke="${YEL}" stroke-width="17" ${st}/></g>`
    const body =
      kind === 'planet'
        ? `<path d="M150 47C200 45 234 82 232 132C231 182 196 213 148 212C98 211 67 176 68 128C69 82 104 48 150 47Z" fill="${CORAL}" stroke="var(--line)" stroke-width="7"/><path d="M85 100a70 70 0 0 1 20 -27" fill="none" stroke="#FFC0AE" stroke-width="9" ${st}/><circle cx="212" cy="140" r="8" fill="#E4573A"/><circle cx="91" cy="148" r="6" fill="#E4573A"/><circle cx="203" cy="157" r="4" fill="#E4573A"/>`
        : `<path d="${STAR_BODY}" fill="var(--line)" stroke="var(--line)" stroke-width="40" stroke-linejoin="round"/><path d="${STAR_BODY}" fill="${YEL}" stroke="${YEL}" stroke-width="26" stroke-linejoin="round"/><path d="M146 72Q153 58 160 52" fill="none" stroke="#FFE9AE" stroke-width="8" ${st}/>`
    const mitt = (n: string) =>
      `<g data-p="${n}"><path d="M-15 9C-21 -6 -15 -20 -1 -20C4 -20 8 -18 10 -14C17 -18 24 -11 19 -3C17 1 16 4 14 10C8 17 -9 17 -15 9Z" fill="${k.mitt}" stroke="var(--line)" stroke-width="5.5" stroke-linejoin="round"/></g>`
    const boot = (n: string) =>
      `<g data-p="${n}"><path d="M-10 -14H8C9 -8 14 -8 21 -6C32 -3 32 10 23 10H-10Z" fill="${k.mitt}" stroke="var(--line)" stroke-width="5.5" stroke-linejoin="round"/></g>`
    const limb = (n: string) =>
      `<path data-p="${n}" fill="none" stroke="var(--line)" stroke-width="11" ${st}/>`
    host.innerHTML = `<svg class="mascot" viewBox="-14 -40 328 350" aria-hidden="true">${limb('legL')}${limb('legR')}${boot('footL')}${boot('footR')}<g data-p="body">${kind === 'planet' ? ring('ringB', 'M34 180A116 25 0 0 1 266 180') : ''}${body}${eye(0)}${eye(1)}<path data-p="br0" fill="none" stroke="${INK}" stroke-width="6" ${st}/><path data-p="br1" fill="none" stroke="${INK}" stroke-width="6" ${st}/><clipPath id="${a}m"><path data-p="mclip"/></clipPath><path data-p="mouth" fill="${INK}" stroke="${INK}" stroke-width="5.5" ${st}/><ellipse data-p="tongue" fill="#FFB29E" clip-path="url(#${a}m)"/>${kind === 'planet' ? ring('ringF', 'M34 180A116 25 0 0 0 266 180') : ''}</g>${limb('armL')}${limb('armR')}${mitt('handL')}${mitt('handR')}</svg>`
    host.querySelectorAll<SVGElement>('[data-p]').forEach((e) => {
      this.el[e.dataset.p!] = e
    })
    this.svg = host.firstElementChild as SVGSVGElement
    this.pose(pose, true)
    this.watcher?.observe(this.svg)
    join(this)
  }
  pose(name: MascotPose, instant = false) {
    this.goal = { ...BASE, ...POSES[this.kind][name] }
    if (instant || isStill() || !this.visible) {
      this.settle()
    } else {
      this.vel.sq -= 1.6
      this.vel.y += 60
    } // antecipação: agacha antes de agir
  }
  /** Vai direto à pose final, sem movimento. */
  settle() {
    this.cur = { ...this.goal }
    for (const p of PARAMS) this.vel[p] = 0
    this.render(0)
  }
  step(dt: number) {
    this.t += dt
    for (const p of PARAMS) {
      const loose: [number, number] =
        p === 'ring' ? [90, 6] : p.startsWith('lid') || p === 'happy' ? [260, 30] : [190, 15]
      let goal: number = this.goal[p]
      if (p === 'ring') goal -= this.vel.y * 0.04 + this.vel.rot * 0.05
      this.vel[p] += ((goal - this.cur[p]) * loose[0] - this.vel[p] * loose[1]) * dt
      this.cur[p] += this.vel[p] * dt
    }
    this.render(this.t)
  }
  private render(t: number) {
    const c = this.cur,
      k = this.k,
      e = this.el,
      live = t > 0
    const hop = live ? Math.abs(Math.sin(t * 6)) * 20 * c.hop : 0,
      breath = live ? Math.sin(t * 2.2) * 1.6 : 0
    const sy = c.sq + (live ? Math.sin(t * 2.2) * 0.008 : 0),
      sx = 1 / sy,
      bx = c.x,
      by = c.y - hop + breath,
      r = (c.rot * Math.PI) / 180
    const tf = ([x, y]: Point): Point => {
      const dx = (x - 150) * sx,
        dy = (y - 212) * sy
      return [
        150 + bx + dx * Math.cos(r) - dy * Math.sin(r),
        212 + by + dx * Math.sin(r) + dy * Math.cos(r),
      ]
    }
    e.body!.setAttribute(
      'transform',
      `translate(${n1(150 + bx)} ${n1(212 + by)}) rotate(${n1(c.rot)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-150 -212)`,
    )
    const limb = (
      el: SVGElement | undefined,
      from: Point,
      to: Point,
      len: number,
      side: 1 | -1,
    ) => {
      const dx = to[0] - from[0],
        dy = to[1] - from[1],
        d = Math.hypot(dx, dy) || 1,
        bend = Math.sqrt(Math.max(0, len * len - d * d)) * 0.62 * side
      const qx = (from[0] + to[0]) / 2 - (dy / d) * bend,
        qy = (from[1] + to[1]) / 2 + (dx / d) * bend
      el?.setAttribute(
        'd',
        `M${n1(from[0])} ${n1(from[1])}Q${n1(qx)} ${n1(qy)} ${n1(to[0])} ${n1(to[1])}`,
      )
      return (Math.atan2(to[1] - qy, to[0] - qx) * 180) / Math.PI + 90
    }
    const hL: Point = [c.lhx, c.lhy - hop + breath * 1.5],
      hR: Point = [c.rhx, c.rhy - hop + breath * 1.5]
    const fL: Point = [c.lfx, c.lfy - hop * 0.8],
      fR: Point = [c.rfx, c.rfy - hop * 0.8]
    const aL = limb(e.armL, tf(k.sh[0]), hL, k.arm, 1),
      aR = limb(e.armR, tf(k.sh[1]), hR, k.arm, -1)
    limb(e.legL, tf(k.hip[0]), [fL[0], fL[1] - 10], k.leg, 1)
    limb(e.legR, tf(k.hip[1]), [fR[0], fR[1] - 10], k.leg, -1)
    e.handL!.setAttribute('transform', `translate(${n1(hL[0])} ${n1(hL[1])}) rotate(${n1(aL)})`)
    e.handR!.setAttribute(
      'transform',
      `translate(${n1(hR[0])} ${n1(hR[1])}) rotate(${n1(aR)}) scale(-1 1)`,
    )
    e.footL!.setAttribute('transform', `translate(${n1(fL[0])} ${n1(fL[1])}) scale(-1 1)`)
    e.footR!.setAttribute('transform', `translate(${n1(fR[0])} ${n1(fR[1])})`)
    const phase = live ? t % (this.blink + 2) : 9,
      shut = phase < 0.13 ? 1 : 0,
      joy = c.happy > 0.5
    ;([0, 1] as const).forEach((i) => {
      const [x, , , ry] = k.eyes[i],
        lid = Math.min(1, Math.max(0, i ? c.lidR : c.lidL, shut))
      e['eye' + i]!.style.display = joy ? 'none' : ''
      e['joy' + i]!.style.display = joy ? '' : 'none'
      e['pupil' + i]!.setAttribute(
        'transform',
        `translate(${n1(Math.max(-9, Math.min(9, c.lx)))} ${n1(Math.max(-11, Math.min(11, c.ly)))})`,
      )
      e['lid' + i]!.setAttribute('height', n1(ry * 2 * lid))
      e['lid' + i]!.style.display = lid > 0.02 ? '' : 'none'
      const up = i ? c.bR : c.bL,
        inner = -c.bt,
        outer = c.bt,
        l = i ? inner : outer,
        q = i ? outer : inner
      e['br' + i]!.setAttribute(
        'd',
        `M${x - 16} ${n1(k.brow - up + l)}Q${x} ${n1(k.brow - up - 11)} ${x + 16} ${n1(k.brow - up + q)}`,
      )
      e['br' + i]!.style.display = joy ? 'none' : ''
    })
    const [mx, my] = k.mouth,
      w = c.mw,
      o = Math.max(0, c.mo),
      y0 = my - o * 14,
      q1 = c.mc * w * 0.9,
      q2 = q1 + o * 82
    const d = `M${n1(mx - w)} ${n1(y0 + c.mt * 0.5)}Q${mx} ${n1(y0 + q1)} ${n1(mx + w)} ${n1(y0 - c.mt * 0.5 + (c.mt ? c.mt * 0.3 : 0))}Q${mx} ${n1(y0 + q2)} ${n1(mx - w)} ${n1(y0 + c.mt * 0.5)}Z`
    e.mouth!.setAttribute('d', d)
    e.mclip!.setAttribute('d', d)
    e.tongue!.setAttribute('cx', String(mx))
    e.tongue!.setAttribute('cy', n1(y0 + q2 / 2 + 3))
    e.tongue!.setAttribute('rx', n1(w * 0.55))
    e.tongue!.setAttribute('ry', n1(Math.max(0, o * 15 - 1)))
    for (const p of ['ringB', 'ringF'])
      e[p]?.setAttribute('transform', `rotate(${n1(c.ring)} 150 180)`)
  }
  destroy() {
    this.watcher?.disconnect()
    leave(this)
  }
}

// Um único laço anima todos os mascotes visíveis e para quando não há nenhum.
const rigs = new Set<MascotRig>()
let frame = 0
let last = 0
let stopListening = () => {}

function loop(now: number) {
  const dt = Math.min(0.032, (now - last) / 1000)
  last = now
  for (const rig of rigs)
    if (rig.visible) {
      rig.step(dt / 2)
      rig.step(dt / 2)
    }
  frame = requestAnimationFrame(loop)
}
function sync() {
  cancelAnimationFrame(frame)
  if (isStill()) rigs.forEach((rig) => rig.settle())
  else if (rigs.size) {
    last = performance.now()
    frame = requestAnimationFrame(loop)
  }
}
function join(rig: MascotRig) {
  rigs.add(rig)
  if (rigs.size === 1) stopListening = onMotionChange(sync)
  sync()
}
function leave(rig: MascotRig) {
  rigs.delete(rig)
  if (rigs.size === 0) {
    cancelAnimationFrame(frame)
    stopListening()
  }
}
