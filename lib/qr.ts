import QRCode from 'qrcode'

export type DotShape = 'smooth' | 'fluid' | 'circle' | 'star' | 'square' | 'diamond'
export type EyeShape = 'square' | 'rounded' | 'circle' | 'leaf'
export type Ecl = 'L' | 'M' | 'Q' | 'H'
export type IconName = 'link' | 'music' | 'video' | 'image' | 'wifi' | 'mail' | 'phone' | 'heart'

export interface QROptions {
  data: string
  ecl: Ecl
  dotShape: DotShape
  roundness: number // 0..1
  eyeShape: EyeShape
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

function starPath(cx: number, cy: number, outer: number, inner: number) {
  let d = ''
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    d += (i === 0 ? 'M' : 'L') + f(cx + r * Math.cos(a)) + ' ' + f(cy + r * Math.sin(a))
  }
  return d + 'Z'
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
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!dark(r, c)) continue
      const x = c + M
      const y = r + M
      switch (o.dotShape) {
        case 'square': {
          // merge horizontal runs to avoid seams
          let run = 1
          while (c + run < n && dark(r, c + run)) run++
          d += `M${x} ${y}h${run}v1.02h-${run}Z`
          c += run - 1
          break
        }
        case 'circle':
          d += `M${f(x + 0.5)} ${f(y + 0.05)}a0.45 0.45 0 1 1 0 0.9a0.45 0.45 0 1 1 0-0.9Z`
          break
        case 'star':
          d += starPath(x + 0.5, y + 0.53, 0.6, 0.27)
          break
        case 'diamond':
          d += `M${f(x + 0.5)} ${f(y - 0.04)}L${f(x + 1.04)} ${f(y + 0.5)}L${f(x + 0.5)} ${f(y + 1.04)}L${f(x - 0.04)} ${f(y + 0.5)}Z`
          break
        case 'fluid': {
          const R = 0.5 * k
          const up = dark(r - 1, c), dn = dark(r + 1, c), lf = dark(r, c - 1), rt = dark(r, c + 1)
          const w = 1 + (rt ? 0.02 : 0)
          const h = 1 + (dn ? 0.02 : 0)
          d += rrect(x, y, w, h, !up && !lf ? R : 0, !up && !rt ? R : 0, !dn && !rt ? R : 0, !dn && !lf ? R : 0)
          break
        }
        default: {
          // smooth: separate rounded squares
          const s = 0.9
          const g = (1 - s) / 2
          const R = (s / 2) * k
          d += rrect(x + g, y + g, s, s, R, R, R, R)
        }
      }
    }
  }

  // ---- finder eyes ----
  const radii: Record<EyeShape, [number, number, number]> = {
    square: [0, 0, 0],
    rounded: [2.2, 1.4, 0.9],
    circle: [3.5, 2.5, 1.5],
    leaf: [3, 2, 1.2],
  }
  const [ro, ri, rd] = radii[o.eyeShape]
  let eyes = ''
  const eyePos: [number, number, 'tl' | 'tr' | 'bl'][] = [
    [0, 0, 'tl'],
    [0, n - 7, 'tr'],
    [n - 7, 0, 'bl'],
  ]
  for (const [r, c, pos] of eyePos) {
    const x = c + M
    const y = r + M
    const corners = (rad: number): [number, number, number, number] => {
      if (o.eyeShape !== 'leaf') return [rad, rad, rad, rad]
      // leaf: point the sharp corner toward the QR center
      if (pos === 'tl') return [rad, rad, 0, rad]
      if (pos === 'tr') return [rad, rad, rad, 0]
      return [rad, 0, rad, rad]
    }
    eyes += rrect(x, y, 7, 7, ...corners(ro))
    // inner hole (drawn reversed via evenodd)
    eyes += rrect(x + 1, y + 1, 5, 5, ...corners(ri))
    eyes += rrect(x + 2, y + 2, 3, 3, ...corners(rd))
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
    `<path d="${eyes}" fill="${eyeFill}" fill-rule="evenodd"/>` +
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
