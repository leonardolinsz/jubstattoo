<script setup lang="ts">
// Ilustrações botânicas e de tatuagem tradicional, todas num único componente.
// Formas são geradas por curvas Bézier com deformação determinística (sem aleatoriedade),
// então o SSR e a hidratação produzem o mesmo markup. Só as 5 cores da paleta, sem gradientes.
import { computed, useId } from 'vue'

type OrnamentName =
  | 'rosa'
  | 'margarida'
  | 'anemona'
  | 'ramo-a'
  | 'ramo-b'
  | 'ramo-c'
  | 'divisor-a'
  | 'divisor-b'
  | 'moldura'
  | 'folha'

const props = withDefaults(
  defineProps<{
    name: OrnamentName
    size?: number
    rotate?: number
  }>(),
  { size: 200, rotate: 0 },
)

const INK = '#292724'
const PETROLEO = '#0C2442'
const MOSTARDA = '#E2B94F'
const CLARO = '#F1D98B'
const CREME = '#F0E8D5'

const VIEWBOX: Record<OrnamentName, { w: number; h: number }> = {
  rosa: { w: 400, h: 400 },
  margarida: { w: 400, h: 400 },
  anemona: { w: 400, h: 400 },
  'ramo-a': { w: 600, h: 200 },
  'ramo-b': { w: 600, h: 200 },
  'ramo-c': { w: 400, h: 300 },
  'divisor-a': { w: 1200, h: 80 },
  'divisor-b': { w: 1200, h: 60 },
  moldura: { w: 300, h: 300 },
  folha: { w: 100, h: 100 },
}

interface Cmd {
  op: 'M' | 'L' | 'C' | 'Z'
  pts: [number, number][]
}
interface Pos {
  x: number
  y: number
  t: number
}
interface Shape {
  d: string
  fill?: string
  stroke?: string
  sw?: number
  opacity?: number
  clip?: string
}
interface Clip {
  id: string
  d: string
}
interface Scene {
  uid: string
  clips: Clip[]
  shapes: Shape[]
}
type Quad = [[number, number], [number, number], [number, number], [number, number]]
interface LeafOpts {
  bend?: number
  fillUpper?: string
  fillLower?: string
  hatch?: boolean
  sw?: number
}

const M = (x: number, y: number): Cmd => ({ op: 'M', pts: [[x, y]] })
const L = (x: number, y: number): Cmd => ({ op: 'L', pts: [[x, y]] })
const C = (x1: number, y1: number, x2: number, y2: number, x: number, y: number): Cmd => ({
  op: 'C',
  pts: [
    [x1, y1],
    [x2, y2],
    [x, y],
  ],
})
const Z: Cmd = { op: 'Z', pts: [] }

const round1 = (n: number): string => String(Math.round(n * 10) / 10)

function toD(cmds: Cmd[], p: Pos = { x: 0, y: 0, t: 0 }): string {
  const c = Math.cos(p.t)
  const s = Math.sin(p.t)
  const xy = ([x, y]: [number, number]): string =>
    `${round1(p.x + x * c - y * s)} ${round1(p.y + x * s + y * c)}`
  return cmds.map((cmd) => (cmd.op === 'Z' ? 'Z' : cmd.op + cmd.pts.map(xy).join(' '))).join(' ')
}

// Forma de pétala/folha com base em (0,0) e ponta em (len, bend), contorno levemente assimétrico.
function oval(len: number, wid: number, bend = 0): Cmd[] {
  return [
    M(0, 0),
    C(len * 0.2, -wid, len * 0.75, -wid * 1.05 + bend * 0.3, len, bend),
    C(len * 0.8, bend + wid * 0.95, len * 0.25, wid, 0, 0),
    Z,
  ]
}

function upperHalf(len: number, wid: number, bend: number): Cmd[] {
  return [M(0, 0), C(len * 0.2, -wid, len * 0.75, -wid * 1.05 + bend * 0.3, len, bend), Z]
}

function lowerHalf(len: number, wid: number, bend: number): Cmd[] {
  return [M(0, 0), C(len * 0.25, wid, len * 0.8, bend + wid * 0.95, len, bend), Z]
}

// Hachuras: linhas paralelas inclinadas, em coordenadas locais (depois clipadas pela forma).
function hatch(x0: number, x1: number, sp: number, wid: number, slope = 0.7): Cmd[] {
  const out: Cmd[] = []
  for (let x = x0; x <= x1; x += sp) out.push(M(x, -wid), L(x + wid * slope, wid))
  return out
}

// Curva suave (Catmull-Rom convertida em Bézier), aberta ou fechada.
function smooth(pts: [number, number][], closed: boolean): Cmd[] {
  const n = pts.length
  const at = (i: number): [number, number] => {
    if (closed) return pts[((i % n) + n) % n] ?? [0, 0]
    return pts[Math.min(Math.max(i, 0), n - 1)] ?? [0, 0]
  }
  const out: Cmd[] = [M(...at(0))]
  const segs = closed ? n : n - 1
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    out.push(
      C(
        p1[0] + (p2[0] - p0[0]) / 6,
        p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6,
        p2[1] - (p3[1] - p1[1]) / 6,
        p2[0],
        p2[1],
      ),
    )
  }
  if (closed) out.push(Z)
  return out
}

// Mancha orgânica (miolo, frutinho, botão): contorno irregular, nunca círculo perfeito.
function blob(cx: number, cy: number, r: number, seed: number, n = 9): Cmd[] {
  const pts: [number, number][] = []
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2
    const rr = r * (1 + 0.07 * Math.sin(seed + k * 2.7))
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)])
  }
  return smooth(pts, true)
}

function cubicAt(P: Quad, t: number): Pos {
  const [a, b, c, d] = P
  const mt = 1 - t
  const x = mt ** 3 * a[0] + 3 * mt * mt * t * b[0] + 3 * mt * t * t * c[0] + t ** 3 * d[0]
  const y = mt ** 3 * a[1] + 3 * mt * mt * t * b[1] + 3 * mt * t * t * c[1] + t ** 3 * d[1]
  const dx = 3 * (mt * mt * (b[0] - a[0]) + 2 * mt * t * (c[0] - b[0]) + t * t * (d[0] - c[0]))
  const dy = 3 * (mt * mt * (b[1] - a[1]) + 2 * mt * t * (c[1] - b[1]) + t * t * (d[1] - c[1]))
  return { x, y, t: Math.atan2(dy, dx) }
}

function stemCmds(P: Quad): Cmd[] {
  const [a, b, c, d] = P
  return [M(a[0], a[1]), C(b[0], b[1], c[0], c[1], d[0], d[1])]
}

function addClip(sc: Scene, d: string): string {
  const id = `${sc.uid}-c${String(sc.clips.length)}`
  sc.clips.push({ id, d })
  return id
}

function leaf(sc: Scene, pos: Pos, len: number, wid: number, o: LeafOpts = {}): void {
  const bend = o.bend ?? 0
  const sw = o.sw ?? 2.2
  const lowerD = toD(lowerHalf(len, wid, bend), pos)
  const id = addClip(sc, lowerD)
  sc.shapes.push({ d: toD(upperHalf(len, wid, bend), pos), fill: o.fillUpper ?? PETROLEO, stroke: INK, sw })
  sc.shapes.push({ d: lowerD, fill: o.fillLower ?? CREME, stroke: INK, sw })
  if (o.hatch !== false) {
    sc.shapes.push({
      d: toD(hatch(len * 0.15, len * 0.9, Math.max(3, wid * 0.42), wid * 0.9), pos),
      stroke: INK,
      sw: 1.2,
      opacity: 0.85,
      clip: id,
    })
  }
  sc.shapes.push({ d: toD([M(0, 0), L(len, bend)], pos), stroke: INK, sw: 1.3 })
  for (const s of [-1, 1]) {
    const vein = [
      M(len * 0.12, 0),
      C(len * 0.38, s * wid * 0.22, len * 0.62, s * wid * 0.5, len * 0.8, bend * 0.8 + s * wid * 0.4),
    ]
    sc.shapes.push({ d: toD(vein, pos), stroke: s < 0 ? CREME : INK, sw: 1.1, opacity: 0.9 })
  }
}

function petal(
  sc: Scene,
  pos: Pos,
  len: number,
  wid: number,
  bend: number,
  fill: string,
  sw: number,
  hatchFrac = 0.35,
): void {
  const shape = oval(len, wid, bend)
  const d = toD(shape, pos)
  const id = addClip(sc, d)
  sc.shapes.push({ d, fill, stroke: INK, sw })
  if (hatchFrac > 0) {
    sc.shapes.push({
      d: toD(hatch(0, len * hatchFrac, 5.5, wid), pos),
      stroke: INK,
      sw: 1.3,
      opacity: 0.5,
      clip: id,
    })
  }
}

function radial(cx: number, cy: number, deg: number, base: number): Pos {
  const t = ((deg - 90) * Math.PI) / 180
  return { x: cx + Math.cos(t) * base, y: cy + Math.sin(t) * base, t }
}

function rosa(sc: Scene): void {
  const cx = 200
  const cy = 205
  for (const deg of [150, 210]) {
    leaf(sc, radial(cx, cy, deg, 6), 118, 22, { fillLower: CREME })
  }
  for (let i = 0; i < 6; i++) {
    const deg = i * 60 + Math.sin(i * 2.3) * 7
    const len = 128 + Math.cos(i * 1.7) * 10
    const wid = 58 + Math.sin(i * 2.9) * 6
    const bend = Math.sin(i * 1.1) * 9
    petal(sc, radial(cx, cy, deg, 16), len, wid, bend, PETROLEO, 3.4, 0.4)
  }
  for (let i = 0; i < 5; i++) {
    const deg = 36 + i * 72 + Math.cos(i * 2.1) * 6
    const len = 96 + Math.sin(i * 1.9) * 8
    const wid = 44 + Math.cos(i * 1.3) * 4
    const pos = radial(cx, cy, deg, 12)
    petal(sc, pos, len, wid, Math.sin(i * 1.4) * 7, CLARO, 2.6, 0.3)
    sc.shapes.push({
      d: toD([M(len * 0.45, -wid * 0.42), C(len * 0.6, -wid * 0.6, len * 0.78, -wid * 0.5, len * 0.82, -wid * 0.2)], pos),
      stroke: CREME,
      sw: 2.2,
      opacity: 0.95,
    })
  }
  for (let i = 0; i < 4; i++) {
    petal(sc, radial(cx, cy, 15 + i * 90 + Math.sin(i) * 5, 6), 60 + i * 2, 28, Math.cos(i) * 5, MOSTARDA, 2, 0.25)
  }
  sc.shapes.push({ d: toD(blob(cx, cy, 14, 1.2, 8)), fill: MOSTARDA, stroke: INK, sw: 2 })
  sc.shapes.push({
    d: toD([M(cx - 9, cy + 2), C(cx - 10, cy - 12, cx + 10, cy - 12, cx + 9, cy), C(cx + 8, cy + 8, cx - 5, cy + 8, cx - 3, cy + 1)]),
    stroke: INK,
    sw: 1.8,
  })
}

function margarida(sc: Scene): void {
  const cx = 200
  const cy = 200
  for (let i = 0; i < 9; i++) {
    const deg = i * 40 + Math.sin(i * 2.1) * 5
    const len = 116 + Math.cos(i * 1.3) * 9
    const wid = 31 + Math.sin(i * 0.9) * 3
    const bend = i === 3 ? 26 : Math.sin(i) * 4
    const pos = radial(cx, cy, deg, 46)
    petal(sc, pos, len, wid, bend, CREME, 3.2, 0.2)
    sc.shapes.push({
      d: toD([M(len * 0.1, 0), C(len * 0.4, 0, len * 0.6, bend * 0.2, len * 0.8, bend * 0.6)], pos),
      stroke: PETROLEO,
      sw: 1.2,
      opacity: 0.7,
    })
  }
  sc.shapes.push({ d: toD(blob(cx, cy, 38, 0.7, 11)), fill: MOSTARDA, stroke: INK, sw: 3 })
  const half = [M(cx, cy - 38), C(cx - 30, cy - 38, cx - 30, cy + 38, cx, cy + 38), Z]
  const id = addClip(sc, toD(half))
  const lines: Cmd[] = []
  for (let x = cx - 36; x <= cx; x += 3.5) lines.push(M(x, cy - 40), L(x + 14, cy + 40))
  sc.shapes.push({ d: toD(lines), stroke: INK, sw: 1.2, clip: id })
  const dots: Cmd[] = []
  for (let k = 0; k < 42; k++) {
    const r = 34 * Math.sqrt((k + 0.5) / 42)
    const th = k * 2.39996
    const x = cx + r * Math.cos(th)
    const y = cy + r * Math.sin(th)
    if (x > cx + 2) dots.push(M(x, y), L(x + 0.05, y + 0.05))
  }
  sc.shapes.push({ d: toD(dots), stroke: INK, sw: 2.2 })
}

function anemona(sc: Scene): void {
  const cx = 200
  const cy = 170
  sc.shapes.push({ d: toD(stemCmds([[200, 390], [192, 330], [208, 260], [200, cy + 8]])), stroke: INK, sw: 2.6 })
  leaf(sc, { x: 196, y: 318, t: (-155 * Math.PI) / 180 }, 120, 30, { fillUpper: PETROLEO, fillLower: CREME, sw: 2.2 })
  for (let i = 0; i < 6; i++) {
    const deg = -90 + (i - 2.5) * 40 + Math.sin(i * 2.2) * 5
    const len = 104 + Math.cos(i * 1.8) * 8
    const wid = 46 + Math.sin(i * 1.4) * 3
    const pos = radial(cx, cy, deg, 8)
    petal(sc, pos, len, wid, Math.sin(i * 1.9) * 6, CLARO, 2.4, 0.32)
    sc.shapes.push({
      d: toD([M(len * 0.42, -wid * 0.4), C(len * 0.58, -wid * 0.58, len * 0.76, -wid * 0.48, len * 0.8, -wid * 0.18)], pos),
      stroke: CREME, sw: 2, opacity: 0.95,
    })
  }
  for (let k = 0; k < 11; k++) {
    const deg = -90 + (k - 5) * 16
    const p0 = radial(cx, cy, deg, 10)
    const p1 = radial(cx, cy, deg, 46 + (k % 3) * 5)
    sc.shapes.push({ d: toD([M(p0.x, p0.y), L(p1.x, p1.y)]), stroke: INK, sw: 1.6 })
    sc.shapes.push({ d: toD(blob(p1.x, p1.y, 4.2, k, 6)), fill: MOSTARDA, stroke: INK, sw: 1.4 })
  }
}

function ramoA(sc: Scene): void {
  const P: Quad = [[30, 165], [190, 205], [380, 10], [575, 55]]
  const leaves = [
    { t: 0.1, s: 1, len: 74, w: 24 },
    { t: 0.2, s: -1, len: 62, w: 20 },
    { t: 0.3, s: 1, len: 80, w: 26 },
    { t: 0.4, s: -1, len: 58, w: 19 },
    { t: 0.52, s: 1, len: 72, w: 23 },
    { t: 0.62, s: -1, len: 64, w: 21 },
    { t: 0.72, s: 1, len: 50, w: 17 },
    { t: 0.82, s: -1, len: 44, w: 15 },
    { t: 0.9, s: 1, len: 38, w: 13 },
  ]
  sc.shapes.push({ d: toD(stemCmds(P)), stroke: INK, sw: 3.2 })
  for (const lf of leaves) {
    const p = cubicAt(P, lf.t)
    leaf(sc, { x: p.x, y: p.y, t: p.t + lf.s * 0.9 }, lf.len, lf.w)
  }
  const end = cubicAt(P, 1)
  petal(sc, end, 30, 13, 0, MOSTARDA, 2, 0)
  petal(sc, { x: end.x, y: end.y, t: end.t - 0.35 }, 22, 10, 0, MOSTARDA, 2, 0)
}

function ramoB(sc: Scene): void {
  const P: Quad = [[20, 165], [210, 30], [390, 185], [585, 70]]
  sc.shapes.push({ d: toD(stemCmds(P)), stroke: INK, sw: 3.4 })
  const big = [
    { t: 0.2, s: 1, len: 130, w: 56, flip: false },
    { t: 0.38, s: -1, len: 118, w: 50, flip: true },
    { t: 0.58, s: 1, len: 128, w: 54, flip: false },
    { t: 0.82, s: -1, len: 104, w: 44, flip: true },
  ]
  for (const lf of big) {
    const p = cubicAt(P, lf.t)
    leaf(sc, { x: p.x, y: p.y, t: p.t + lf.s * 0.95 }, lf.len, lf.w, {
      fillUpper: lf.flip ? CLARO : PETROLEO,
      fillLower: lf.flip ? CLARO : CREME,
      sw: 2.6,
    })
  }
  const mid = cubicAt(P, 0.46)
  const branch: Cmd[] = [M(mid.x, mid.y), C(mid.x + 30, mid.y + 58, mid.x + 80, mid.y + 70, mid.x + 118, mid.y + 40)]
  sc.shapes.push({ d: toD(branch), stroke: INK, sw: 2.8 })
  for (const [dx, dy, seed] of [[118, 40, 0.4], [104, 16, 1.1], [86, 12, 2.2]] as const) {
    const cx = mid.x + dx
    const cy = mid.y + dy
    sc.shapes.push({ d: toD(blob(cx, cy, 13, seed, 8)), fill: MOSTARDA, stroke: INK, sw: 2.4 })
    sc.shapes.push({ d: toD([M(cx - 5, cy - 5), L(cx - 2, cy - 7)]), stroke: CREME, sw: 2 })
  }
}

function ramoC(sc: Scene): void {
  const P: Quad = [[20, 275], [110, 200], [250, 170], [385, 35]]
  sc.shapes.push({ d: toD(stemCmds(P)), stroke: INK, sw: 1.8 })
  for (let t = 0.18; t < 0.95; t += 0.12) {
    const p = cubicAt(P, t)
    const len = 34 - t * 12
    for (const s of [-1, 1]) {
      leaf(sc, { x: p.x, y: p.y, t: p.t + s * 0.85 }, len, len * 0.34, {
        fillUpper: CLARO,
        fillLower: 'none',
        hatch: false,
        sw: 1.5,
      })
    }
  }
}

function divisorA(sc: Scene): void {
  const wave: [number, number][] = []
  for (let x = 0; x <= 1200; x += 60) wave.push([x, 40 + 6 * Math.sin(x / 90)])
  sc.shapes.push({ d: toD(smooth(wave, false)), stroke: INK, sw: 2.4 })
  const cx = 600
  const cy = 40
  for (let i = 0; i < 7; i++) {
    petal(sc, radial(cx, cy, i * 51.4, 5), 34, 15, 0, CREME, 2, 0)
  }
  sc.shapes.push({ d: toD(blob(cx, cy, 11, 0.5, 7)), fill: MOSTARDA, stroke: INK, sw: 2 })
  for (let x = 140; x <= 420; x += 70) {
    const y = 40 + 6 * Math.sin(x / 90)
    leaf(sc, { x, y, t: -0.9 }, 40, 13, { sw: 1.9 })
    leaf(sc, { x: 1200 - x, y: 40 + 6 * Math.sin((1200 - x) / 90), t: Math.PI + 0.9 }, 40, 13, { sw: 1.9 })
  }
}

function divisorB(sc: Scene): void {
  const wave: [number, number][] = []
  for (let x = 0; x <= 1200; x += 40) wave.push([x, 30 + 10 * Math.sin(x / 40)])
  sc.shapes.push({ d: toD(smooth(wave, false)), stroke: INK, sw: 2 })
  let i = 0
  for (let x = 40; x <= 1160; x += 40) {
    const y = 30 + 10 * Math.sin(x / 40)
    if (i % 2 === 0) {
      leaf(sc, { x, y, t: (i % 4 === 0 ? -1 : 1) * 1.05 }, 22, 7, { hatch: false, sw: 1.6 })
    } else {
      sc.shapes.push({ d: toD(blob(x, y, 4, i, 6)), fill: MOSTARDA, stroke: INK, sw: 1.4 })
    }
    i++
  }
}

function moldura(sc: Scene): void {
  const A: Quad = [[6, 6], [80, 30], [170, 20], [296, 70]]
  const B: Quad = [[6, 6], [30, 90], [20, 170], [70, 296]]
  sc.shapes.push({ d: toD(stemCmds(A)), stroke: INK, sw: 3 })
  sc.shapes.push({ d: toD(stemCmds(B)), stroke: INK, sw: 3 })
  for (const t of [0.3, 0.6, 0.86]) {
    const pa = cubicAt(A, t)
    leaf(sc, { x: pa.x, y: pa.y, t: pa.t + 0.9 }, 40 - t * 8, 14, { sw: 1.8 })
    const pb = cubicAt(B, t)
    leaf(sc, { x: pb.x, y: pb.y, t: pb.t - 0.9 }, 40 - t * 8, 14, { sw: 1.8 })
  }
  petal(sc, { x: 14, y: 14, t: 0.8 }, 26, 11, 0, MOSTARDA, 2, 0)
  petal(sc, { x: 14, y: 14, t: 2.3 }, 22, 9, 0, MOSTARDA, 2, 0)
  sc.shapes.push({ d: toD(blob(14, 14, 5, 0.3, 6)), fill: CREME, stroke: INK, sw: 1.4 })
}

function folha(sc: Scene): void {
  leaf(sc, { x: 6, y: 50, t: -0.22 }, 84, 17, { sw: 3.4 })
}

function buildScene(name: OrnamentName, uid: string): Scene {
  const sc: Scene = { uid, clips: [], shapes: [] }
  switch (name) {
    case 'rosa':
      rosa(sc)
      break
    case 'margarida':
      margarida(sc)
      break
    case 'anemona':
      anemona(sc)
      break
    case 'ramo-a':
      ramoA(sc)
      break
    case 'ramo-b':
      ramoB(sc)
      break
    case 'ramo-c':
      ramoC(sc)
      break
    case 'divisor-a':
      divisorA(sc)
      break
    case 'divisor-b':
      divisorB(sc)
      break
    case 'moldura':
      moldura(sc)
      break
    case 'folha':
      folha(sc)
      break
  }
  return sc
}

const uid = useId()
const vb = computed(() => VIEWBOX[props.name])
const scene = computed(() => buildScene(props.name, uid))
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    :viewBox="`0 0 ${vb.w} ${vb.h}`"
    :width="size"
    :height="Math.round((size * vb.h) / vb.w)"
    :style="rotate ? { transform: `rotate(${rotate}deg)` } : undefined"
    class="ornament block max-w-none overflow-visible"
    aria-hidden="true"
    focusable="false"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <defs>
      <clipPath
        v-for="c in scene.clips"
        :id="c.id"
        :key="c.id"
      >
        <path :d="c.d" />
      </clipPath>
    </defs>
    <path
      v-for="(s, i) in scene.shapes"
      :key="i"
      :d="s.d"
      :fill="s.fill ?? 'none'"
      :stroke="s.stroke ?? 'none'"
      :stroke-width="s.sw ?? 2"
      :opacity="s.opacity ?? 1"
      :clip-path="s.clip ? `url(#${s.clip})` : undefined"
    />
  </svg>
</template>
