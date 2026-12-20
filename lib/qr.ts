import QRCode from 'qrcode'

export type DotShape = string
export type EyeFrame = string
export type EyeBall = string
export type Ecl = 'L' | 'M' | 'Q' | 'H'
export type IconName = 'link' | 'music' | 'video' | 'image' | 'wifi' | 'mail' | 'phone' | 'heart'

export interface QROptions {
  data: string
  ecl: Ecl
  dotShape: DotShape
  roundness: number // 0..1
  eyeFrame: EyeFrame
  eyeBall: EyeBall
  fg: string
  bg: string
  transparentBg: boolean
  gradient: null | { color2: string; type: 'linear' | 'radial'; angle: number }
  eyeColor: string | null
  margin: number // quiet zone in modules
  center:
    | { kind: 'none' }
    | { kind: 'image'; href: string; sizeRatio: number; round: boolean }
    | { kind: 'icon'; icon: IconName; sizeRatio: number; round: boolean }
    | { kind: 'text'; text: string; color: string; bold: boolean; sizeRatio: number; round: boolean }
  bgImage: null | { href: string; overlay: number }
}

/* 24x24 stroke icons (lucide style) */
export const ICON_PATHS: Record<IconName, string> = {
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  video: '<path d="m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.87a.5.5 0 0 0-.75-.43L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.86a10 10 0 0 1 14 0"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
}

const f = (n: number) => +n.toFixed(3)

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/* ================= path primitives ================= */
type Pt = [number, number]
type Corners = [number, number, number, number] // tl, tr, br, bl

/** Rounded rect path with individual corner radii (tl, tr, br, bl). */
function rrect(x: number, y: number, w: number, h: number, tl: number, tr: number, br: number, bl: number) {
  return (
    `M${f(x + tl)} ${f(y)}H${f(x + w - tr)}` +
    (tr ? `A${f(tr)} ${f(tr)} 0 0 1 ${f(x + w)} ${f(y + tr)}` : '') +
    `V${f(y + h - br)}` +
    (br ? `A${f(br)} ${f(br)} 0 0 1 ${f(x + w - br)} ${f(y + h)}` : '') +
    `H${f(x + bl)}` +
    (bl ? `A${f(bl)} ${f(bl)} 0 0 1 ${f(x)} ${f(y + h - bl)}` : '') +
    `V${f(y + tl)}` +
    (tl ? `A${f(tl)} ${f(tl)} 0 0 1 ${f(x + tl)} ${f(y)}` : '') +
    'Z'
  )
}
const rr = (x: number, y: number, w: number, h: number, c: Corners) => rrect(x, y, w, h, c[0], c[1], c[2], c[3])
const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`

/** Circle; ccw=true draws the opposite winding (cuts a hole under nonzero fill). */
function circ(cx: number, cy: number, r: number, ccw = false) {
  const s = ccw ? 0 : 1
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 ${s} ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 ${s} ${f(-2 * r)} 0Z`
}

const poly = (pts: Pt[]) => 'M' + pts.map(([a, b]) => `${f(a)} ${f(b)}`).join('L') + 'Z'

/** Map unit-box points (0..1) into a box at x,y of size s. */
const U = (x: number, y: number, s: number, pts: Pt[]) => pts.map(([u, v]) => [x + u * s, y + v * s] as Pt)

/** Unit-box path spec (absolute M/L/C/Q/Z only) → mapped into box. */
function cpath(x: number, y: number, s: number, spec: string) {
  let i = 0
  return spec.replace(/-?\d*\.?\d+/g, (n) => String(f(i++ % 2 === 0 ? x + +n * s : y + +n * s)))
}

const DEG = Math.PI / 180
function regPts(n: number, R: number, rotDeg: number, cx = 0.5, cy = 0.5): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = rotDeg * DEG + (i * 2 * Math.PI) / n
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as Pt
  })
}
function starPts(n: number, outer: number, inner: number, rotDeg = -90, cx = 0.5, cy = 0.5): Pt[] {
  return Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner
    const a = rotDeg * DEG + (i * Math.PI) / n
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt
  })
}
function rotPts(pts: Pt[], deg: number, cx = 0.5, cy = 0.5): Pt[] {
  const a = deg * DEG
  const c = Math.cos(a)
  const s = Math.sin(a)
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c] as Pt)
}
function plusPts(half: number, len: number): Pt[] {
  const a = 0.5 - half
  const b = 0.5 + half
  const lo = 0.5 - len
  const hi = 0.5 + len
  return [[a, lo], [b, lo], [b, a], [hi, a], [hi, b], [b, b], [b, hi], [a, hi], [a, b], [lo, b], [lo, a], [a, a]]
}
function ellipsePts(rx: number, ry: number, rotDeg = 0, cx = 0.5, cy = 0.5, n = 28): Pt[] {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as Pt
  })
  return rotDeg ? rotPts(pts, rotDeg, cx, cy) : pts
}
/** Thick line segment between two points as a polygon. */
function bar(x1: number, y1: number, x2: number, y2: number, w: number) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const nx = (-(y2 - y1) / len) * (w / 2)
  const ny = ((x2 - x1) / len) * (w / 2)
  return poly([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]])
}
/** Deterministic pseudo random 0..1 for a module. */
function hash(r: number, c: number) {
  const v = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453
  return v - Math.floor(v)
}

/* ================= glyphs (shape inside an s×s box) ================= */
type Glyph = (x: number, y: number, s: number) => string
const SQUIRCLE = 'M .5 0 C .9 0 1 .1 1 .5 C 1 .9 .9 1 .5 1 C .1 1 0 .9 0 .5 C 0 .1 .1 0 .5 0 Z'
const HEART =
  'M .5 .95 C .5 .95 0 .62 0 .32 C 0 .13 .15 .03 .29 .03 C .4 .03 .47 .09 .5 .17 C .53 .09 .6 .03 .71 .03 C .85 .03 1 .13 1 .32 C 1 .62 .5 .95 .5 .95 Z'
const DROP = 'M .5 0 C .62 .2 .92 .42 .92 .64 C .92 .87 .73 1 .5 1 C .27 1 .08 .87 .08 .64 C .08 .42 .38 .2 .5 0 Z'
const SPARKLE = 'M .5 0 Q .58 .42 1 .5 Q .58 .58 .5 1 Q .42 .58 0 .5 Q .42 .42 .5 0 Z'
const SHIELD = 'M .08 .04 L .92 .04 L .92 .45 C .92 .74 .72 .9 .5 1 C .28 .9 .08 .74 .08 .45 Z'

const G: Record<string, Glyph> = {
  square: (x, y, s) => rect(x, y, s, s),
  rounded: (x, y, s) => rrect(x, y, s, s, s * 0.3, s * 0.3, s * 0.3, s * 0.3),
  circle: (x, y, s) => circ(x + s / 2, y + s / 2, s / 2),
  squircle: (x, y, s) => cpath(x, y, s, SQUIRCLE),
  diamond: (x, y, s) => poly(U(x, y, s, [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]])),
  hexagon: (x, y, s) => poly(U(x, y, s, regPts(6, 0.54, -90))),
  hexFlat: (x, y, s) => poly(U(x, y, s, regPts(6, 0.54, 0))),
  octagon: (x, y, s) => poly(U(x, y, s, regPts(8, 0.5 / Math.cos(22.5 * DEG), 22.5))),
  pentagon: (x, y, s) => poly(U(x, y, s, regPts(5, 0.54, -90, 0.5, 0.55))),
  triangle: (x, y, s) => poly(U(x, y, s, [[0.5, 0.02], [1.02, 0.95], [-0.02, 0.95]])),
  triangleDown: (x, y, s) => poly(U(x, y, s, [[-0.02, 0.05], [1.02, 0.05], [0.5, 0.98]])),
  plus: (x, y, s) => poly(U(x, y, s, plusPts(0.21, 0.5))),
  roundCross: (x, y, s) => rrect(x + 0.29 * s, y, 0.42 * s, s, 0.21 * s, 0.21 * s, 0.21 * s, 0.21 * s) + rrect(x, y + 0.29 * s, s, 0.42 * s, 0.21 * s, 0.21 * s, 0.21 * s, 0.21 * s),
  xCross: (x, y, s) => poly(U(x, y, s, rotPts(plusPts(0.17, 0.66), 45))),
  kite: (x, y, s) => poly(U(x, y, s, [[0.5, 0], [0.88, 0.4], [0.5, 1], [0.12, 0.4]])),
  slant: (x, y, s) => poly(U(x, y, s, [[0.25, 0.02], [1.02, 0.02], [0.75, 0.98], [-0.02, 0.98]])),
  chamfer: (x, y, s) => poly(U(x, y, s, [[0.28, 0], [0.72, 0], [1, 0.28], [1, 0.72], [0.72, 1], [0.28, 1], [0, 0.72], [0, 0.28]])),
  arrow: (x, y, s) => poly(U(x, y, s, [[0, 0.3], [0.5, 0.3], [0.5, 0], [1, 0.5], [0.5, 1], [0.5, 0.7], [0, 0.7]])),
  gear: (x, y, s) => poly(U(x, y, s, Array.from({ length: 32 }, (_, i) => {
    const a = (i * Math.PI) / 16 + Math.PI / 32
    const r = Math.floor((i + 1) / 2) % 2 === 0 ? 0.52 : 0.38
    return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)] as Pt
  }))),
  oval: (x, y, s) => poly(U(x, y, s, ellipsePts(0.36, 0.52))),
  ovalH: (x, y, s) => poly(U(x, y, s, ellipsePts(0.52, 0.36))),
  star: (x, y, s) => poly(U(x, y, s, starPts(5, 0.6, 0.27, -90, 0.5, 0.54))),
  star4: (x, y, s) => poly(U(x, y, s, starPts(4, 0.62, 0.22))),
  sparkle: (x, y, s) => cpath(x, y, s, SPARKLE),
  star6: (x, y, s) => poly(U(x, y, s, starPts(6, 0.58, 0.32))),
  star8: (x, y, s) => poly(U(x, y, s, starPts(8, 0.56, 0.38))),
  burst: (x, y, s) => poly(U(x, y, s, starPts(12, 0.56, 0.44))),
  heart: (x, y, s) => cpath(x, y, s, HEART),
  leaf: (x, y, s) => rrect(x, y, s, s, s / 2, 0, s / 2, 0),
  leafAlt: (x, y, s) => rrect(x, y, s, s, 0, s / 2, 0, s / 2),
  petal: (x, y, s) => rrect(x, y, s, s, s / 2, s / 2, 0, s / 2),
  drop: (x, y, s) => cpath(x, y, s, DROP),
  shield: (x, y, s) => cpath(x, y, s, SHIELD),
  flower: (x, y, s) =>
    circ(x + 0.5 * s, y + 0.27 * s, 0.27 * s) + circ(x + 0.73 * s, y + 0.5 * s, 0.27 * s) + circ(x + 0.5 * s, y + 0.73 * s, 0.27 * s) +
    circ(x + 0.27 * s, y + 0.5 * s, 0.27 * s) + circ(x + 0.5 * s, y + 0.5 * s, 0.25 * s),
  clover: (x, y, s) =>
    circ(x + 0.3 * s, y + 0.3 * s, 0.28 * s) + circ(x + 0.7 * s, y + 0.3 * s, 0.28 * s) + circ(x + 0.3 * s, y + 0.7 * s, 0.28 * s) +
    circ(x + 0.7 * s, y + 0.7 * s, 0.28 * s) + circ(x + 0.5 * s, y + 0.5 * s, 0.22 * s),
  target: (x, y, s) => circ(x + s / 2, y + s / 2, s / 2) + circ(x + s / 2, y + s / 2, s * 0.34, true) + circ(x + s / 2, y + s / 2, s * 0.21),
  pixel: (x, y, s) => {
    const q = s * 0.44
    const g = s * 0.04
    return rect(x + g, y + g, q, q) + rect(x + s - g - q, y + g, q, q) + rect(x + g, y + s - g - q, q, q) + rect(x + s - g - q, y + s - g - q, q, q)
  },
  grid: (x, y, s) => {
    let d = ''
    const q = s * 0.28
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) d += rect(x + s * (0.04 + i * 0.33), y + s * (0.04 + j * 0.33), q, q)
    return d
  },
  stitch: (x, y, s) => {
    const a = 0.24
    return poly(U(x, y, s, [[0, a], [a, 0], [1, 1 - a], [1 - a, 1]])) + poly(U(x, y, s, [[1 - a, 0], [1, a], [a, 1], [0, 1 - a]]))
  },
}

/* ================= dot (body) shapes ================= */
export interface Nb {
  up: boolean
  dn: boolean
  lf: boolean
  rt: boolean
  ul: boolean
  ur: boolean
  dl: boolean
  dr: boolean
}
type DotDraw = (x: number, y: number, k: number, nb: Nb, r: number, c: number) => string
export const DOT_CATEGORIES = ['Classic', 'Lines & Connected', 'Geometric', 'Stars', 'Nature & Fun', 'Pixel & Texture'] as const
export type DotCategory = (typeof DOT_CATEGORIES)[number]
export interface DotShapeDef {
  id: string
  label: string
  cat: DotCategory
  tags?: string
  roundness?: boolean
  isNew?: boolean
  draw: DotDraw
}

/** Glyph in one module, `pad` shrinks it (negative grows). */
const g1 = (glyph: Glyph, pad = 0): DotDraw => (x, y) => glyph(x + pad, y + pad, 1 - 2 * pad)
const ext = (on: boolean) => (on ? 0.02 : 0)

export const DOT_SHAPES: DotShapeDef[] = [
  /* ---- classic ---- */
  {
    id: 'smooth', label: 'Smooth', cat: 'Classic', tags: 'rounded soft', roundness: true,
    draw: (x, y, k) => { const s = 0.9, g = 0.05, R = (s / 2) * k; return rrect(x + g, y + g, s, s, R, R, R, R) },
  },
  {
    id: 'fluid', label: 'Fluid', cat: 'Classic', tags: 'connected liquid rounded', roundness: true,
    draw: (x, y, k, nb) => {
      const R = 0.5 * k
      return rrect(x, y, 1 + ext(nb.rt), 1 + ext(nb.dn), !nb.up && !nb.lf ? R : 0, !nb.up && !nb.rt ? R : 0, !nb.dn && !nb.rt ? R : 0, !nb.dn && !nb.lf ? R : 0)
    },
  },
  { id: 'circle', label: 'Circle', cat: 'Classic', tags: 'dot round', draw: (x, y) => circ(x + 0.5, y + 0.5, 0.45) },
  { id: 'square', label: 'Square', cat: 'Classic', tags: 'standard classic sharp', draw: (x, y, _k, nb) => rect(x, y, 1 + ext(nb.rt), 1 + ext(nb.dn)) },
  { id: 'dots-sm', label: 'Small Dots', cat: 'Classic', tags: 'circle tiny dot', isNew: true, draw: (x, y) => circ(x + 0.5, y + 0.5, 0.37) },
  { id: 'mini-square', label: 'Mini Squares', cat: 'Classic', tags: 'small square gap', isNew: true, draw: g1(G.square, 0.11) },
  { id: 'soft-square', label: 'Soft Squares', cat: 'Classic', tags: 'rounded gap', isNew: true, draw: (x, y) => rrect(x + 0.06, y + 0.06, 0.88, 0.88, 0.2, 0.2, 0.2, 0.2) },
  { id: 'squircle', label: 'Squircle', cat: 'Classic', tags: 'ios rounded superellipse', isNew: true, draw: g1(G.squircle, 0.03) },

  /* ---- lines & connected ---- */
  { id: 'h-bars', label: 'H Bars', cat: 'Lines & Connected', tags: 'horizontal lines stripes', isNew: true, draw: (x, y, _k, nb) => rect(x, y + 0.08, 1 + ext(nb.rt), 0.84) },
  { id: 'v-bars', label: 'V Bars', cat: 'Lines & Connected', tags: 'vertical lines stripes', isNew: true, draw: (x, y, _k, nb) => rect(x + 0.08, y, 0.84, 1 + ext(nb.dn)) },
  {
    id: 'h-pills', label: 'H Pills', cat: 'Lines & Connected', tags: 'horizontal capsule rounded lines', isNew: true,
    draw: (x, y, _k, nb) => { const R = 0.42; return rrect(x, y + 0.08, 1 + ext(nb.rt), 0.84, nb.lf ? 0 : R, nb.rt ? 0 : R, nb.rt ? 0 : R, nb.lf ? 0 : R) },
  },
  {
    id: 'v-pills', label: 'V Pills', cat: 'Lines & Connected', tags: 'vertical capsule rounded lines', isNew: true,
    draw: (x, y, _k, nb) => { const R = 0.42; return rrect(x + 0.08, y, 0.84, 1 + ext(nb.dn), nb.up ? 0 : R, nb.up ? 0 : R, nb.dn ? 0 : R, nb.dn ? 0 : R) },
  },
  {
    id: 'h-thin', label: 'Thin H Lines', cat: 'Lines & Connected', tags: 'horizontal slim lines', isNew: true,
    draw: (x, y, _k, nb) => { const R = 0.3; return rrect(x, y + 0.2, 1 + ext(nb.rt), 0.6, nb.lf ? 0 : R, nb.rt ? 0 : R, nb.rt ? 0 : R, nb.lf ? 0 : R) },
  },
  {
    id: 'v-thin', label: 'Thin V Lines', cat: 'Lines & Connected', tags: 'vertical slim lines', isNew: true,
    draw: (x, y, _k, nb) => { const R = 0.3; return rrect(x + 0.2, y, 0.6, 1 + ext(nb.dn), nb.up ? 0 : R, nb.up ? 0 : R, nb.dn ? 0 : R, nb.dn ? 0 : R) },
  },
  {
    id: 'connected', label: 'Connected', cat: 'Lines & Connected', tags: 'blob bubble joined dots', isNew: true,
    draw: (x, y, _k, nb) => circ(x + 0.5, y + 0.5, 0.46) + (nb.rt ? rect(x + 0.5, y + 0.14, 1, 0.72) : '') + (nb.dn ? rect(x + 0.14, y + 0.5, 0.72, 1) : ''),
  },
  {
    id: 'network', label: 'Network', cat: 'Lines & Connected', tags: 'nodes links molecule', isNew: true,
    draw: (x, y, _k, nb) => circ(x + 0.5, y + 0.5, 0.36) + (nb.rt ? rect(x + 0.5, y + 0.37, 1, 0.26) : '') + (nb.dn ? rect(x + 0.37, y + 0.5, 0.26, 1) : ''),
  },
  {
    id: 'lattice', label: 'Lattice', cat: 'Lines & Connected', tags: 'diagonal links web mesh', isNew: true,
    draw: (x, y, _k, nb) => {
      const cx = x + 0.5, cy = y + 0.5, w = 0.24
      return (
        circ(cx, cy, 0.34) +
        (nb.rt ? bar(cx, cy, cx + 1, cy, w) : '') +
        (nb.dn ? bar(cx, cy, cx, cy + 1, w) : '') +
        (nb.dr ? bar(cx, cy, cx + 1, cy + 1, w) : '') +
        (nb.dl ? bar(cx, cy, cx - 1, cy + 1, w) : '')
      )
    },
  },

  /* ---- geometric ---- */
  { id: 'diamond', label: 'Diamond', cat: 'Geometric', tags: 'rhombus', draw: g1(G.diamond, -0.04) },
  { id: 'hexagon', label: 'Hexagon', cat: 'Geometric', tags: 'honeycomb', isNew: true, draw: g1(G.hexagon) },
  { id: 'hex-flat', label: 'Flat Hex', cat: 'Geometric', tags: 'hexagon honeycomb', isNew: true, draw: g1(G.hexFlat) },
  { id: 'octagon', label: 'Octagon', cat: 'Geometric', tags: 'stop', isNew: true, draw: g1(G.octagon, 0.02) },
  { id: 'pentagon', label: 'Pentagon', cat: 'Geometric', tags: 'polygon', isNew: true, draw: g1(G.pentagon) },
  { id: 'triangle', label: 'Triangle', cat: 'Geometric', tags: 'up', isNew: true, draw: g1(G.triangle) },
  { id: 'triangle-down', label: 'Triangle Down', cat: 'Geometric', tags: 'down', isNew: true, draw: g1(G.triangleDown) },
  { id: 'plus', label: 'Plus', cat: 'Geometric', tags: 'cross medical', isNew: true, draw: g1(G.plus, -0.02) },
  { id: 'round-cross', label: 'Round Cross', cat: 'Geometric', tags: 'plus rounded', isNew: true, draw: g1(G.roundCross) },
  { id: 'x-cross', label: 'X Cross', cat: 'Geometric', tags: 'multiply cross', isNew: true, draw: g1(G.xCross) },
  { id: 'kite', label: 'Kite', cat: 'Geometric', tags: 'diamond tall', isNew: true, draw: g1(G.kite, -0.02) },
  { id: 'slant', label: 'Slant', cat: 'Geometric', tags: 'parallelogram italic', isNew: true, draw: g1(G.slant) },
  { id: 'chamfer', label: 'Cut Corner', cat: 'Geometric', tags: 'chamfer bevel octagon', isNew: true, draw: g1(G.chamfer) },
  { id: 'arrow', label: 'Arrow', cat: 'Geometric', tags: 'right direction', isNew: true, draw: g1(G.arrow) },
  { id: 'gear', label: 'Gear', cat: 'Geometric', tags: 'cog settings tech', isNew: true, draw: g1(G.gear) },
  { id: 'oval', label: 'Oval', cat: 'Geometric', tags: 'ellipse egg vertical', isNew: true, draw: g1(G.oval) },
  { id: 'oval-h', label: 'Wide Oval', cat: 'Geometric', tags: 'ellipse horizontal', isNew: true, draw: g1(G.ovalH) },

  /* ---- stars ---- */
  { id: 'star', label: 'Star', cat: 'Stars', tags: '5 point', draw: g1(G.star) },
  { id: 'star4', label: '4-Point Star', cat: 'Stars', tags: 'compass', isNew: true, draw: g1(G.star4) },
  { id: 'sparkle', label: 'Sparkle', cat: 'Stars', tags: 'twinkle shine glitter', isNew: true, draw: g1(G.sparkle, -0.06) },
  { id: 'star6', label: '6-Point Star', cat: 'Stars', tags: 'hexagram', isNew: true, draw: g1(G.star6) },
  { id: 'star8', label: '8-Point Star', cat: 'Stars', tags: 'compass rose', isNew: true, draw: g1(G.star8) },
  { id: 'burst', label: 'Sunburst', cat: 'Stars', tags: 'badge seal sun', isNew: true, draw: g1(G.burst) },

  /* ---- nature & fun ---- */
  { id: 'heart', label: 'Heart', cat: 'Nature & Fun', tags: 'love valentine', isNew: true, draw: g1(G.heart, -0.03) },
  { id: 'leaf', label: 'Leaf', cat: 'Nature & Fun', tags: 'eye lens', isNew: true, draw: g1(G.leaf, 0.04) },
  { id: 'leaf-alt', label: 'Leaf Mirror', cat: 'Nature & Fun', tags: 'eye lens', isNew: true, draw: g1(G.leafAlt, 0.04) },
  { id: 'petal', label: 'Petal', cat: 'Nature & Fun', tags: 'corner drop', isNew: true, draw: g1(G.petal, 0.04) },
  { id: 'drop', label: 'Water Drop', cat: 'Nature & Fun', tags: 'tear rain', isNew: true, draw: g1(G.drop, -0.02) },
  { id: 'flower', label: 'Flower', cat: 'Nature & Fun', tags: 'petals bloom', isNew: true, draw: g1(G.flower) },
  { id: 'clover', label: 'Clover', cat: 'Nature & Fun', tags: 'lucky four leaf', isNew: true, draw: g1(G.clover) },
  { id: 'shield', label: 'Shield', cat: 'Nature & Fun', tags: 'badge security', isNew: true, draw: g1(G.shield) },
  { id: 'target', label: 'Target', cat: 'Nature & Fun', tags: 'bullseye ring', isNew: true, draw: g1(G.target, 0.02) },

  /* ---- pixel & texture ---- */
  { id: 'pixel', label: 'Pixel', cat: 'Pixel & Texture', tags: '8bit retro split', isNew: true, draw: g1(G.pixel) },
  { id: 'grid', label: 'Grid', cat: 'Pixel & Texture', tags: 'mosaic tiles', isNew: true, draw: g1(G.grid) },
  { id: 'stitch', label: 'Stitch', cat: 'Pixel & Texture', tags: 'x cross embroidery', isNew: true, draw: g1(G.stitch) },
  {
    id: 'scatter', label: 'Scatter', cat: 'Pixel & Texture', tags: 'random dots bubbles', isNew: true,
    draw: (x, y, _k, _nb, r, c) => circ(x + 0.5, y + 0.5, 0.36 + hash(r, c) * 0.16),
  },
  {
    id: 'confetti', label: 'Confetti', cat: 'Pixel & Texture', tags: 'random rotated squares', isNew: true,
    draw: (x, y, _k, _nb, r, c) => poly(U(x, y, 1, rotPts([[0.12, 0.12], [0.88, 0.12], [0.88, 0.88], [0.12, 0.88]], hash(r, c) * 90))),
  },
  {
    id: 'pebble', label: 'Pebble', cat: 'Pixel & Texture', tags: 'stone random ellipse organic', isNew: true,
    draw: (x, y, _k, _nb, r, c) => poly(U(x, y, 1, ellipsePts(0.52, 0.4, hash(r, c) * 180))),
  },
]

const DOT_MAP = new Map(DOT_SHAPES.map((d) => [d.id, d]))

/* ================= finder eyes ================= */
export type EyePos = 'tl' | 'tr' | 'bl'
export const EYE_CATEGORIES = ['Square', 'Rounded', 'Circle', 'Fancy'] as const
export type EyeCategory = (typeof EYE_CATEGORIES)[number]
export interface EyeDef {
  id: string
  label: string
  cat: EyeCategory
  tags?: string
  isNew?: boolean
  /** x,y = top-left of the 7×7 frame (frames) or of the 3×3 center (balls) */
  draw: (x: number, y: number, pos: EyePos) => string
}

/** Corner radii are written for the top-left eye; mirror them for the other eyes. */
function orient(pos: EyePos, c: Corners): Corners {
  if (pos === 'tr') return [c[1], c[0], c[3], c[2]]
  if (pos === 'bl') return [c[3], c[2], c[1], c[0]]
  return c
}
/** 7×7 frame with a 5×5 hole (drawn with evenodd). */
const ring = (outer: Corners, inner: Corners, oriented = false) => (x: number, y: number, pos: EyePos) =>
  rr(x, y, 7, 7, oriented ? orient(pos, outer) : outer) + rr(x + 1, y + 1, 5, 5, oriented ? orient(pos, inner) : inner)
const all = (n: number): Corners => [n, n, n, n]
function ringCells(x: number, y: number, cell: (cx: number, cy: number) => string) {
  let d = ''
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (i === 0 || j === 0 || i === 6 || j === 6) d += cell(x + j, y + i)
  return d
}

export const EYE_FRAMES: EyeDef[] = [
  { id: 'square', label: 'Square', cat: 'Square', tags: 'classic sharp', draw: ring(all(0), all(0)) },
  { id: 'soft', label: 'Soft', cat: 'Rounded', tags: 'slightly rounded', isNew: true, draw: ring(all(1), all(0.5)) },
  { id: 'rounded', label: 'Rounded', cat: 'Rounded', draw: ring(all(2.2), all(1.4)) },
  { id: 'extra-round', label: 'Extra Round', cat: 'Rounded', tags: 'pill', isNew: true, draw: ring(all(3), all(2.1)) },
  { id: 'circle', label: 'Circle', cat: 'Circle', tags: 'round', draw: ring(all(3.5), all(2.5)) },
  { id: 'leaf', label: 'Leaf', cat: 'Fancy', tags: 'point center', draw: ring([3, 3, 0, 3], [2, 2, 0, 2], true) },
  { id: 'drop', label: 'Drop', cat: 'Fancy', tags: 'point outside', isNew: true, draw: ring([0, 3, 3, 3], [0, 2, 2, 2], true) },
  { id: 'lens', label: 'Lens', cat: 'Fancy', tags: 'leaf diagonal eye', isNew: true, draw: ring([3.2, 0, 3.2, 0], [2.2, 0, 2.2, 0]) },
  { id: 'lens-alt', label: 'Lens Mirror', cat: 'Fancy', tags: 'leaf diagonal eye', isNew: true, draw: ring([0, 3.2, 0, 3.2], [0, 2.2, 0, 2.2]) },
  { id: 'round-out', label: 'Round Out', cat: 'Circle', tags: 'circle outside square inside', isNew: true, draw: ring(all(3.5), all(0)) },
  { id: 'round-in', label: 'Portal', cat: 'Square', tags: 'square outside circle inside', isNew: true, draw: ring(all(0), all(2.5)) },
  {
    id: 'chamfer', label: 'Octagon', cat: 'Square', tags: 'cut corner bevel', isNew: true,
    draw: (x, y) =>
      poly(U(x, y, 7, [[2 / 7, 0], [5 / 7, 0], [1, 2 / 7], [1, 5 / 7], [5 / 7, 1], [2 / 7, 1], [0, 5 / 7], [0, 2 / 7]])) +
      poly(U(x + 1, y + 1, 5, [[1.3 / 5, 0], [3.7 / 5, 0], [1, 1.3 / 5], [1, 3.7 / 5], [3.7 / 5, 1], [1.3 / 5, 1], [0, 3.7 / 5], [0, 1.3 / 5]])),
  },
  { id: 'squircle', label: 'Squircle', cat: 'Rounded', tags: 'ios superellipse', isNew: true, draw: (x, y) => G.squircle(x, y, 7) + G.squircle(x + 1, y + 1, 5) },
  { id: 'dotted', label: 'Dotted', cat: 'Fancy', tags: 'circles dots', isNew: true, draw: (x, y) => ringCells(x, y, (cx, cy) => circ(cx + 0.5, cy + 0.5, 0.49)) },
  { id: 'pixel', label: 'Pixel', cat: 'Fancy', tags: 'blocks squares', isNew: true, draw: (x, y) => ringCells(x, y, (cx, cy) => rrect(cx + 0.06, cy + 0.06, 0.88, 0.88, 0.22, 0.22, 0.22, 0.22)) },
  {
    id: 'dashed', label: 'Dashed', cat: 'Fancy', tags: 'split bars', isNew: true,
    draw: (x, y) => {
      const R = 0.5
      return (
        rrect(x + 1.15, y, 4.7, 1, R, R, R, R) + rrect(x + 1.15, y + 6, 4.7, 1, R, R, R, R) +
        rrect(x, y + 1.15, 1, 4.7, R, R, R, R) + rrect(x + 6, y + 1.15, 1, 4.7, R, R, R, R) +
        circ(x + 0.5, y + 0.5, 0.45) + circ(x + 6.5, y + 0.5, 0.45) + circ(x + 0.5, y + 6.5, 0.45) + circ(x + 6.5, y + 6.5, 0.45)
      )
    },
  },
]

const ballG = (glyph: Glyph, pad = 0) => (x: number, y: number) => glyph(x + pad, y + pad, 3 - 2 * pad)
export const EYE_BALLS: EyeDef[] = [
  { id: 'square', label: 'Square', cat: 'Square', tags: 'classic', draw: ballG(G.square) },
  { id: 'rounded', label: 'Rounded', cat: 'Rounded', draw: (x, y) => rrect(x, y, 3, 3, 0.9, 0.9, 0.9, 0.9) },
  { id: 'circle', label: 'Circle', cat: 'Circle', tags: 'dot', draw: ballG(G.circle) },
  { id: 'leaf', label: 'Leaf', cat: 'Fancy', draw: (x, y, pos) => rr(x, y, 3, 3, orient(pos, [1.2, 1.2, 0, 1.2])) },
  { id: 'drop', label: 'Drop', cat: 'Fancy', tags: 'point outside', isNew: true, draw: (x, y, pos) => rr(x, y, 3, 3, orient(pos, [0, 1.3, 1.3, 1.3])) },
  { id: 'lens', label: 'Lens', cat: 'Fancy', tags: 'leaf diagonal', isNew: true, draw: (x, y) => rrect(x, y, 3, 3, 1.5, 0, 1.5, 0) },
  { id: 'squircle', label: 'Squircle', cat: 'Rounded', tags: 'ios', isNew: true, draw: ballG(G.squircle) },
  { id: 'diamond', label: 'Diamond', cat: 'Fancy', tags: 'rhombus', isNew: true, draw: ballG(G.diamond, -0.15) },
  { id: 'octagon', label: 'Octagon', cat: 'Square', tags: 'cut corner', isNew: true, draw: ballG(G.chamfer) },
  { id: 'hexagon', label: 'Hexagon', cat: 'Fancy', isNew: true, draw: ballG(G.hexagon) },
  { id: 'star', label: 'Star', cat: 'Fancy', isNew: true, draw: ballG(G.star, -0.2) },
  { id: 'sparkle', label: 'Sparkle', cat: 'Fancy', tags: 'twinkle 4 point', isNew: true, draw: ballG(G.star4, -0.1) },
  { id: 'heart', label: 'Heart', cat: 'Fancy', tags: 'love', isNew: true, draw: ballG(G.heart, -0.1) },
  { id: 'plus', label: 'Plus', cat: 'Square', tags: 'cross', isNew: true, draw: ballG(G.roundCross, -0.1) },
  { id: 'flower', label: 'Flower', cat: 'Fancy', tags: 'petals', isNew: true, draw: ballG(G.flower, -0.05) },
  { id: 'shield', label: 'Shield', cat: 'Fancy', tags: 'badge', isNew: true, draw: ballG(G.shield) },
  {
    id: 'pixel', label: 'Pixel', cat: 'Square', tags: 'blocks dots', isNew: true,
    draw: (x, y) => { let d = ''; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) d += rrect(x + j + 0.06, y + i + 0.06, 0.88, 0.88, 0.22, 0.22, 0.22, 0.22); return d },
  },
  { id: 'dots', label: 'Dots', cat: 'Circle', tags: 'circles bubbles', isNew: true, draw: (x, y) => { let d = ''; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) d += circ(x + j + 0.5, y + i + 0.5, 0.49); return d } },
]

const FRAME_MAP = new Map(EYE_FRAMES.map((d) => [d.id, d]))
const BALL_MAP = new Map(EYE_BALLS.map((d) => [d.id, d]))

/* ================= previews (for the picker UI) ================= */
const SAMPLE = ['110', '101', '011']
/** Path of a 3×3 sample pattern (viewBox 0 0 3 3). */
export function dotPreviewPath(id: DotShape, k = 0.85) {
  const def = DOT_MAP.get(id) || DOT_SHAPES[0]
  const on = (r: number, c: number) => r >= 0 && c >= 0 && r < 3 && c < 3 && SAMPLE[r][c] === '1'
  let d = ''
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      if (on(r, c))
        d += def.draw(c, r, k, { up: on(r - 1, c), dn: on(r + 1, c), lf: on(r, c - 1), rt: on(r, c + 1), ul: on(r - 1, c - 1), ur: on(r - 1, c + 1), dl: on(r + 1, c - 1), dr: on(r + 1, c + 1) }, r + 3, c + 5)
  return d
}
/** Frame path (evenodd) and ball path for a single eye (viewBox 0 0 7 7). */
export function eyePreviewPaths(frame: EyeFrame, ball: EyeBall) {
  return { frame: (FRAME_MAP.get(frame) || EYE_FRAMES[0]).draw(0, 0, 'tl'), ball: (BALL_MAP.get(ball) || EYE_BALLS[0]).draw(2, 2, 'tl') }
}

export function getMatrix(data: string, ecl: Ecl) {
  const qr = QRCode.create(data, { errorCorrectionLevel: ecl })
  const size: number = qr.modules.size
  const bits: Uint8Array = qr.modules.data
  return { size, get: (r: number, c: number) => r >= 0 && c >= 0 && r < size && c < size && bits[r * size + c] === 1 }
}

export function effectiveEcl(o: Pick<QROptions, 'ecl' | 'center'>): Ecl {
  return o.center.kind !== 'none' ? 'H' : o.ecl
}

export function buildQrSvg(o: QROptions, px = 1024): string {
  const ecl = effectiveEcl(o)
  const m = getMatrix(o.data, ecl)
  const n = m.size
  const M = o.margin
  const total = n + M * 2

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7)

  // ---- center excavation ----
  const hasCenter = o.center.kind !== 'none'
  const ratio = hasCenter ? (o.center as { sizeRatio: number }).sizeRatio : 0
  const round = hasCenter ? (o.center as { round: boolean }).round : false
  const L = n * ratio // logo box size in modules
  const mid = n / 2
  const excavated = (r: number, c: number) => {
    if (!hasCenter) return false
    const cx = c + 0.5
    const cy = r + 0.5
    if (round) return Math.hypot(cx - mid, cy - mid) <= L / 2 + 0.6
    const half = L / 2 + 0.5
    return Math.abs(cx - mid) <= half + 0.5 && Math.abs(cy - mid) <= half + 0.5
  }
  const dark = (r: number, c: number) => m.get(r, c) && !isFinder(r, c) && !excavated(r, c)

  // ---- modules ----
  let d = ''
  const k = Math.max(0, Math.min(1, o.roundness))
  const shape = DOT_MAP.get(o.dotShape) || DOT_SHAPES[0]
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!dark(r, c)) continue
      const nb: Nb = {
        up: dark(r - 1, c),
        dn: dark(r + 1, c),
        lf: dark(r, c - 1),
        rt: dark(r, c + 1),
        ul: dark(r - 1, c - 1),
        ur: dark(r - 1, c + 1),
        dl: dark(r + 1, c - 1),
        dr: dark(r + 1, c + 1),
      }
      d += shape.draw(c + M, r + M, k, nb, r, c)
    }
  }

  // ---- finder eyes ----
  const frameDef = FRAME_MAP.get(o.eyeFrame) || EYE_FRAMES[0]
  const ballDef = BALL_MAP.get(o.eyeBall) || EYE_BALLS[0]
  let frames = ''
  let balls = ''
  const eyePos: [number, number, EyePos][] = [
    [0, 0, 'tl'],
    [0, n - 7, 'tr'],
    [n - 7, 0, 'bl'],
  ]
  for (const [r, c, pos] of eyePos) {
    frames += frameDef.draw(c + M, r + M, pos)
    balls += ballDef.draw(c + M + 2, r + M + 2, pos)
  }

  // ---- paints ----
  let defs = ''
  let fill = o.fg
  if (o.gradient) {
    const g = o.gradient
    if (g.type === 'radial') {
      defs += `<radialGradient id="qg" gradientUnits="userSpaceOnUse" cx="${total / 2}" cy="${total / 2}" r="${f(n * 0.72)}"><stop offset="0" stop-color="${o.fg}"/><stop offset="1" stop-color="${g.color2}"/></radialGradient>`
    } else {
      const a = (g.angle * Math.PI) / 180
      const cx = total / 2
      const hl = n / 2
      const x1 = cx - Math.cos(a) * hl
      const y1 = cx - Math.sin(a) * hl
      const x2 = cx + Math.cos(a) * hl
      const y2 = cx + Math.sin(a) * hl
      defs += `<linearGradient id="qg" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"><stop offset="0" stop-color="${o.fg}"/><stop offset="1" stop-color="${g.color2}"/></linearGradient>`
    }
    fill = 'url(#qg)'
  }
  const eyeFill = o.eyeColor || fill

  // ---- background ----
  let bg = ''
  if (o.bgImage) {
    bg += `<image href="${o.bgImage.href}" x="0" y="0" width="${total}" height="${total}" preserveAspectRatio="xMidYMid slice"/>`
    if (o.bgImage.overlay > 0) bg += `<rect width="${total}" height="${total}" fill="${o.bg}" opacity="${o.bgImage.overlay}"/>`
  } else if (!o.transparentBg) {
    bg += `<rect width="${total}" height="${total}" fill="${o.bg}"/>`
  }

  // ---- center content ----
  let center = ''
  if (hasCenter) {
    const cx = M + mid
    const frameFill = o.transparentBg && !o.bgImage ? '#ffffff' : o.bg
    const frame = round
      ? `<circle cx="${f(cx)}" cy="${f(cx)}" r="${f(L / 2)}" fill="${frameFill}"/>`
      : `<rect x="${f(cx - L / 2)}" y="${f(cx - L / 2)}" width="${f(L)}" height="${f(L)}" rx="${f(L * 0.2)}" fill="${frameFill}"/>`
    const c = o.center
    if (c.kind === 'image') {
      const s = L * (round ? 0.86 : 0.88)
      defs += round
        ? `<clipPath id="lc"><circle cx="${f(cx)}" cy="${f(cx)}" r="${f(s / 2)}"/></clipPath>`
        : `<clipPath id="lc"><rect x="${f(cx - s / 2)}" y="${f(cx - s / 2)}" width="${f(s)}" height="${f(s)}" rx="${f(s * 0.16)}"/></clipPath>`
      center = frame + `<image href="${c.href}" x="${f(cx - s / 2)}" y="${f(cx - s / 2)}" width="${f(s)}" height="${f(s)}" preserveAspectRatio="xMidYMid ${round ? 'slice' : 'meet'}" clip-path="url(#lc)"/>`
    } else if (c.kind === 'icon') {
      const s = L * 0.56
      const sc = s / 24
      center = frame + `<g transform="translate(${f(cx - s / 2)} ${f(cx - s / 2)}) scale(${f(sc)})" fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[c.icon]}</g>`
    } else if (c.kind === 'text') {
      const lines = c.text.split('\n').filter((l) => l.trim().length) as string[]
      if (lines.length) {
        const maxChars = Math.max(...lines.map((l) => l.length))
        const avail = L * (round ? 0.72 : 0.84)
        const fs = Math.min(avail / (maxChars * 0.6), avail / (lines.length * 1.2), L * 0.4)
        const startY = cx - ((lines.length - 1) * fs * 1.15) / 2
        const tspans = lines
          .map((l, i) => `<tspan x="${f(cx)}" y="${f(startY + i * fs * 1.15)}">${esc(l)}</tspan>`)
          .join('')
        center = frame + `<text text-anchor="middle" dominant-baseline="central" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="${f(fs)}" font-weight="${c.bold ? 800 : 500}" fill="${c.color}">${tspans}</text>`
      }
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}">` +
    (defs ? `<defs>${defs}</defs>` : '') +
    bg +
    `<path d="${d}" fill="${fill}"/>` +
    `<path d="${frames}" fill="${eyeFill}" fill-rule="evenodd"/>` +
    `<path d="${balls}" fill="${eyeFill}"/>` +
    center +
    `</svg>`
  )
}

/* ---------- color helpers ---------- */
function lum(hex: string) {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h
  const v = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
  const [r, g, b] = v.map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(a) || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(b)) return 21
  const la = lum(a)
  const lb = lum(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export function isDarkerThan(a: string, b: string) {
  try {
    return lum(a) < lum(b)
  } catch {
    return true
  }
}

/* ---------- export helpers ---------- */
export function svgToPngBlob(svg: string, px: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = px
      canvas.height = px
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, px, px)
      URL.revokeObjectURL(url)
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not render QR image'))
    }
    img.src = url
  })
}
