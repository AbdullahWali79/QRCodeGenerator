'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  buildQrSvg,
  contrast,
  effectiveEcl,
  isDarkerThan,
  svgToPngBlob,
  ICON_PATHS,
  DOT_SHAPES,
  DOT_CATEGORIES,
  EYE_FRAMES,
  EYE_BALLS,
  EYE_CATEGORIES,
  dotPreviewPath,
  eyePreviewPaths,
  type DotShape,
  type Ecl,
  type EyeFrame,
  type EyeBall,
  type IconName,
  type QROptions,
} from '../../lib/qr'
import AccountButton from '@/components/AccountButton'
import { authClient, signInWithGoogle } from '@/lib/auth/client'

/* ---------------- content types ---------------- */
type ContentType =
  | 'link'
  | 'text'
  | 'music'
  | 'video'
  | 'image'
  | 'wifi'
  | 'whatsapp'
  | 'email'
  | 'phone'
  | 'contact'

const CONTENT_TYPES: { id: ContentType; label: string; icon: IconName | 'text' | 'chat' | 'user' }[] = [
  { id: 'link', label: 'Link', icon: 'link' },
  { id: 'text', label: 'Text', icon: 'text' },
  { id: 'music', label: 'Music', icon: 'music' },
  { id: 'video', label: 'Video', icon: 'video' },
  { id: 'image', label: 'Image', icon: 'image' },
  { id: 'wifi', label: 'WiFi', icon: 'wifi' },
  { id: 'whatsapp', label: 'WhatsApp', icon: 'chat' },
  { id: 'email', label: 'Email', icon: 'mail' },
  { id: 'phone', label: 'Phone', icon: 'phone' },
  { id: 'contact', label: 'Contact', icon: 'user' },
]

const URL_HINTS: Record<string, { label: string; placeholder: string }> = {
  link: { label: 'Paste a website or any link (URL)', placeholder: 'https://example.com' },
  music: { label: 'Paste a Spotify, SoundCloud, YouTube Music or audio file link', placeholder: 'https://open.spotify.com/track/...' },
  video: { label: 'Paste a YouTube, TikTok, Vimeo or Google Drive video link', placeholder: 'https://youtu.be/...' },
  image: { label: 'Paste a Google Drive, Instagram, Imgur or any image link', placeholder: 'https://drive.google.com/...' },
}

const PRESETS: { fg: string; c2: string; bg: string; name: string }[] = [
  { fg: '#0F172A', c2: '#334155', bg: '#FFFFFF', name: 'Ink' },
  { fg: '#4F46E5', c2: '#9333EA', bg: '#FFFFFF', name: 'Indigo' },
  { fg: '#047857', c2: '#10B981', bg: '#FFFFFF', name: 'Emerald' },
  { fg: '#BE123C', c2: '#F97316', bg: '#FFFFFF', name: 'Sunset' },
  { fg: '#1E1B4B', c2: '#4F46E5', bg: '#FFFFFF', name: 'Night' },
  { fg: '#0369A1', c2: '#06B6D4', bg: '#F0F9FF', name: 'Ocean' },
  { fg: '#FFFFFF', c2: '#C7D2FE', bg: '#111827', name: 'Dark' },
]

const ICON_PRESETS: IconName[] = ['link', 'music', 'video', 'image', 'wifi', 'mail', 'phone', 'heart']

/* ---------------- tiny icons ---------------- */
function Icon({ name, className = 'w-4 h-4' }: { name: string; className?: string }) {
  const extra: Record<string, string> = {
    text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.97 6.01 17.46 2 12 2z"/>',
    settings: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    shapes: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><circle cx="17.5" cy="17.5" r="3.5"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    sparkle: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  }
  const inner = (ICON_PATHS as Record<string, string>)[name] || extra[name] || ''
  return (
    <svg
      viewBox="0 0 24 24"
      className={'shrink-0 ' + className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  )
}

function ShapeGlyph({ shape, k = 0.85, className = 'w-7 h-7' }: { shape: DotShape; k?: number; className?: string }) {
  const d = useMemo(() => dotPreviewPath(shape, k), [shape, k])
  return (
    <svg viewBox="-0.15 -0.15 3.3 3.3" className={className} fill="currentColor">
      <path d={d} />
    </svg>
  )
}

function EyeGlyph({ frame, ball, className = 'w-7 h-7' }: { frame: EyeFrame; ball: EyeBall; className?: string }) {
  const p = useMemo(() => eyePreviewPaths(frame, ball), [frame, ball])
  return (
    <svg viewBox="-0.3 -0.3 7.6 7.6" className={className} fill="currentColor">
      <path d={p.frame} fillRule="evenodd" />
      <path d={p.ball} />
    </svg>
  )
}

/* ---------------- ui helpers ---------------- */
const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-[15px] text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100'

function Section({ n, title, children, right }: { n: number; title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="qr-fade">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15px] font-semibold text-slate-800">
          <span className="text-indigo-500">{n}.</span> {title}
        </h2>
        {right}
      </div>
      {children}
    </section>
  )
}

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix = '%',
  display,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  suffix?: string
  display?: string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="flex items-center gap-4">
      <span className="text-sm text-slate-600 w-28 sm:w-44 shrink-0">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="qr-range flex-1 min-w-0"
        style={{ background: `linear-gradient(to right, #4f46e5 ${pct}%, #e2e8f0 ${pct}%)` }}
      />
      <span className="text-sm font-semibold text-indigo-600 w-12 text-right tabular-nums">{display ?? `${value}${suffix}`}</span>
    </div>
  )
}

function ColorField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <label
      className={`flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-3 pr-4 transition hover:border-indigo-200 hover:bg-white ${
        disabled ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
      }`}
    >
      <span className="relative w-12 h-12 rounded-xl border border-slate-200 shadow-inner overflow-hidden shrink-0" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 opacity-0 cursor-pointer" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-slate-700">{label}</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-full bg-transparent font-mono text-xs text-slate-500 outline-none"
          maxLength={7}
        />
      </span>
    </label>
  )
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-sm text-slate-600">
      <span
        className={`relative w-9 h-5 rounded-full transition ${checked ? 'bg-indigo-600' : 'bg-slate-300'}`}
        onClick={(e) => {
          e.preventDefault()
          onChange(!checked)
        }}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition ${checked ? 'translate-x-4' : ''}`} />
      </span>
      <span onClick={() => onChange(!checked)}>{label}</span>
    </label>
  )
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

/* ---------------- page ---------------- */
type ShapeView = 'dots' | 'frames' | 'balls'
type CenterMode = 'none' | 'icon' | 'upload' | 'text'
type Tab = 'content' | 'shape' | 'logo' | 'colors' | 'advanced'
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'content', label: 'Content', icon: 'link' },
  { id: 'shape', label: 'Shape', icon: 'shapes' },
  { id: 'logo', label: 'Logo', icon: 'image' },
  { id: 'colors', label: 'Colors', icon: 'palette' },
  { id: 'advanced', label: 'Advanced', icon: 'settings' },
]

const DEFAULTS = {
  type: 'link' as ContentType,
  shape: 'smooth' as DotShape,
  roundness: 85,
  eyeFrame: 'rounded' as EyeFrame,
  eyeBall: 'rounded' as EyeBall,
  fg: '#1E1B4B',
  bg: '#FFFFFF',
  color2: '#4F46E5',
}

export default function GeneratePage() {
  const [tab, setTab] = useState<Tab>('content')
  // content
  const [type, setType] = useState<ContentType>(DEFAULTS.type)
  const [url, setUrl] = useState('https://sites.google.com')
  const [text, setText] = useState('')
  const [wifi, setWifi] = useState({ ssid: '', pass: '', enc: 'WPA', hidden: false })
  const [wa, setWa] = useState({ phone: '', msg: '' })
  const [email, setEmail] = useState({ to: '', subject: '', body: '' })
  const [phone, setPhone] = useState('')
  const [contact, setContact] = useState({ name: '', phone: '', email: '', org: '', site: '' })

  // design
  const [shape, setShape] = useState<DotShape>(DEFAULTS.shape)
  const [roundness, setRoundness] = useState(DEFAULTS.roundness)
  const [eyeFrame, setEyeFrame] = useState<EyeFrame>(DEFAULTS.eyeFrame)
  const [eyeBall, setEyeBall] = useState<EyeBall>(DEFAULTS.eyeBall)
  const [shapeView, setShapeView] = useState<ShapeView>('dots')
  const [shapeCat, setShapeCat] = useState<string>('All')
  const [shapeQuery, setShapeQuery] = useState('')
  const [centerMode, setCenterMode] = useState<CenterMode>('none')
  const [icon, setIcon] = useState<IconName>('link')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [centerText, setCenterText] = useState('SCAN ME')
  const [centerTextColor, setCenterTextColor] = useState('#1E1B4B')
  const [centerTextBold, setCenterTextBold] = useState(true)
  const [logoSize, setLogoSize] = useState(22)
  const [roundLogo, setRoundLogo] = useState(true)
  const [fg, setFg] = useState(DEFAULTS.fg)
  const [bg, setBg] = useState(DEFAULTS.bg)
  const [useGradient, setUseGradient] = useState(false)
  const [color2, setColor2] = useState(DEFAULTS.color2)
  const [gradType, setGradType] = useState<'linear' | 'radial'>('linear')
  const [gradAngle, setGradAngle] = useState(45)
  const [customEye, setCustomEye] = useState(false)
  const [eyeColor, setEyeColor] = useState('#4F46E5')
  const [transparentBg, setTransparentBg] = useState(false)
  const [bgImage, setBgImage] = useState<string | null>(null)
  const [bgOverlay, setBgOverlay] = useState(55)

  // output
  const [ecl, setEcl] = useState<Ecl>('M')
  const [margin, setMargin] = useState(2)
  const [exportSize, setExportSize] = useState(2048)
  const [fileName, setFileName] = useState('qrcode')
  const [toast, setToast] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // saving
  const { data: session } = authClient.useSession()
  const [savedId, setSavedId] = useState<string | null>(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [loadingSaved, setLoadingSaved] = useState(false)

  const logoInput = useRef<HTMLInputElement>(null)
  const bgInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2200)
    return () => clearTimeout(t)
  }, [toast])

  /* ---- build payload ---- */
  const data = useMemo(() => {
    const normUrl = (u: string) => {
      const v = u.trim()
      if (!v) return ''
      return /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`
    }
    const wifiEsc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1')
    switch (type) {
      case 'link':
      case 'music':
      case 'video':
      case 'image':
        return normUrl(url)
      case 'text':
        return text
      case 'wifi':
        if (!wifi.ssid.trim()) return ''
        return `WIFI:T:${wifi.enc === 'nopass' ? 'nopass' : wifi.enc};S:${wifiEsc(wifi.ssid)};${
          wifi.enc === 'nopass' ? '' : `P:${wifiEsc(wifi.pass)};`
        }${wifi.hidden ? 'H:true;' : ''};`
      case 'whatsapp': {
        const digits = wa.phone.replace(/\D/g, '')
        if (!digits) return ''
        return `https://wa.me/${digits}${wa.msg.trim() ? `?text=${encodeURIComponent(wa.msg)}` : ''}`
      }
      case 'email': {
        if (!email.to.trim()) return ''
        const q = [
          email.subject && `subject=${encodeURIComponent(email.subject)}`,
          email.body && `body=${encodeURIComponent(email.body)}`,
        ].filter(Boolean)
        return `mailto:${email.to.trim()}${q.length ? '?' + q.join('&') : ''}`
      }
      case 'phone':
        return phone.trim() ? `tel:${phone.replace(/[^\d+]/g, '')}` : ''
      case 'contact': {
        if (!contact.name.trim() && !contact.phone.trim()) return ''
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `FN:${contact.name}`,
          `N:${contact.name}`,
          contact.org && `ORG:${contact.org}`,
          contact.phone && `TEL;TYPE=CELL:${contact.phone}`,
          contact.email && `EMAIL:${contact.email}`,
          contact.site && `URL:${normUrl(contact.site)}`,
          'END:VCARD',
        ]
          .filter(Boolean)
          .join('\n')
      }
    }
  }, [type, url, text, wifi, wa, email, phone, contact])

  const center: QROptions['center'] = useMemo(() => {
    const sizeRatio = logoSize / 100
    if (centerMode === 'icon') return { kind: 'icon', icon, sizeRatio, round: roundLogo }
    if (centerMode === 'upload' && logoUrl) return { kind: 'image', href: logoUrl, sizeRatio, round: roundLogo }
    if (centerMode === 'text' && centerText.trim())
      return { kind: 'text', text: centerText, color: centerTextColor, bold: centerTextBold, sizeRatio, round: roundLogo }
    return { kind: 'none' }
  }, [centerMode, icon, logoUrl, centerText, centerTextColor, centerTextBold, logoSize, roundLogo])

  /** Everything about the look, without the payload (so a half-filled form can still be kept). */
  const design: QROptions = useMemo(() => {
    return {
      data: '',
      ecl,
      dotShape: shape,
      roundness: roundness / 100,
      eyeFrame,
      eyeBall,
      fg,
      bg,
      transparentBg,
      gradient: useGradient ? { color2, type: gradType, angle: gradAngle } : null,
      eyeColor: customEye ? eyeColor : null,
      margin,
      center,
      bgImage: bgImage ? { href: bgImage, overlay: bgOverlay / 100 } : null,
    }
  }, [ecl, shape, roundness, eyeFrame, eyeBall, fg, bg, transparentBg, useGradient, color2, gradType, gradAngle, customEye, eyeColor, margin, center, bgImage, bgOverlay])

  const options: QROptions | null = useMemo(() => {
    if (!data) return null
    return { ...design, data }
  }, [data, design])

  const { svg, error } = useMemo(() => {
    if (!options) return { svg: null as string | null, error: null as string | null }
    try {
      return { svg: buildQrSvg(options, 1024), error: null }
    } catch (e) {
      return { svg: null, error: e instanceof Error && /too big|amount of data/i.test(e.message) ? 'Too much data for one QR code. Shorten the content or lower error correction.' : 'Could not create the QR code.' }
    }
  }, [options])

  const previewSrc = useMemo(() => (svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : null), [svg])

  /* ---- scan health ---- */
  const level = effectiveEcl({ ecl, center })
  const health = useMemo(() => {
    const bgRef = transparentBg && !bgImage ? '#FFFFFF' : bg
    const ratio = Math.min(contrast(fg, bgRef), useGradient ? contrast(color2, bgRef) : 21, customEye ? contrast(eyeColor, bgRef) : 21)
    if (bgImage) return { ok: false, warn: true, label: `Test scan (${level})`, tip: 'Background images can make scanning harder. Raise the overlay if your phone struggles.' }
    if (ratio < 2.5) return { ok: false, warn: false, label: 'Low contrast', tip: 'QR color and background are too similar — many phones will not scan this.' }
    if (!isDarkerThan(fg, bgRef)) return { ok: false, warn: true, label: `Inverted (${level})`, tip: 'Light-on-dark QR codes work on most new phones but some older scanners fail.' }
    if (ratio < 4) return { ok: false, warn: true, label: `Fair contrast (${level})`, tip: 'Contrast is a little low. A darker QR color will scan faster.' }
    return { ok: true, warn: false, label: `Scan Ready (${level})`, tip: 'Keep strong contrast between the QR color and background so every phone camera scans it easily.' }
  }, [fg, bg, color2, useGradient, customEye, eyeColor, transparentBg, bgImage, level])

  /* ---- shape picker ---- */
  const views = {
    dots: { label: 'Dots', items: DOT_SHAPES, selected: shape, select: setShape },
    frames: { label: 'Frames', items: EYE_FRAMES, selected: eyeFrame, select: setEyeFrame },
    balls: { label: 'Centers', items: EYE_BALLS, selected: eyeBall, select: setEyeBall },
  }
  const SHAPE_VIEWS = (['dots', 'frames', 'balls'] as const).map((id) => ({ id, ...views[id] }))
  const view = views[shapeView]
  const filtered = useMemo(() => {
    const q = shapeQuery.trim().toLowerCase()
    return (view.items as { id: string; label: string; cat: string; tags?: string; isNew?: boolean }[]).filter((it) => {
      if (shapeCat === 'New' ? !it.isNew : shapeCat !== 'All' && it.cat !== shapeCat) return false
      if (!q) return true
      return `${it.label} ${it.cat} ${it.tags || ''} ${it.id}`.toLowerCase().includes(q)
    })
  }, [view.items, shapeCat, shapeQuery])
  const switchView = (v: ShapeView) => {
    setShapeView(v)
    setShapeCat('All')
    setShapeQuery('')
  }
  const surprise = () => {
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
    setShape(pick(DOT_SHAPES).id)
    setEyeFrame(pick(EYE_FRAMES).id)
    setEyeBall(pick(EYE_BALLS).id)
  }

  /* ---- actions ---- */
  const safeName = (fileName.trim() || 'qrcode').replace(/[^\w\-]+/g, '-')

  const download = (blob: Blob, name: string) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const downloadPng = async () => {
    if (!options) return
    setBusy(true)
    try {
      const blob = await svgToPngBlob(buildQrSvg(options, exportSize), exportSize)
      download(blob, `${safeName}.png`)
      setToast(`PNG downloaded (${exportSize}×${exportSize})`)
    } catch {
      setToast('PNG export failed')
    } finally {
      setBusy(false)
    }
  }

  const downloadSvg = () => {
    if (!options) return
    download(new Blob([buildQrSvg(options, exportSize)], { type: 'image/svg+xml' }), `${safeName}.svg`)
    setToast('SVG downloaded')
  }

  const copyPng = async () => {
    if (!options) return
    try {
      const blob = await svgToPngBlob(buildQrSvg(options, 1024), 1024)
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setToast('QR image copied to clipboard')
    } catch {
      setToast('Copy is not supported in this browser')
    }
  }

  /* ---- save / load ---- */
  const content = useMemo(() => ({ type, url, text, wifi, wa, email, phone, contact }), [type, url, text, wifi, wa, email, phone, contact])

  const restore = (c: Partial<typeof content> | undefined, o: Partial<QROptions> | undefined) => {
    if (c) {
      if (c.type) setType(c.type)
      if (typeof c.url === 'string') setUrl(c.url)
      if (typeof c.text === 'string') setText(c.text)
      if (c.wifi) setWifi(c.wifi)
      if (c.wa) setWa(c.wa)
      if (c.email) setEmail(c.email)
      if (typeof c.phone === 'string') setPhone(c.phone)
      if (c.contact) setContact(c.contact)
    }
    if (!o) return
    if (o.ecl) setEcl(o.ecl)
    if (o.dotShape) setShape(o.dotShape)
    if (typeof o.roundness === 'number') setRoundness(Math.round(o.roundness * 100))
    if (o.eyeFrame) setEyeFrame(o.eyeFrame)
    if (o.eyeBall) setEyeBall(o.eyeBall)
    if (o.fg) setFg(o.fg)
    if (o.bg) setBg(o.bg)
    setTransparentBg(!!o.transparentBg)
    setUseGradient(!!o.gradient)
    if (o.gradient) {
      setColor2(o.gradient.color2)
      setGradType(o.gradient.type)
      setGradAngle(o.gradient.angle)
    }
    setCustomEye(!!o.eyeColor)
    if (o.eyeColor) setEyeColor(o.eyeColor)
    if (typeof o.margin === 'number') setMargin(o.margin)
    setBgImage(o.bgImage ? o.bgImage.href : null)
    if (o.bgImage) setBgOverlay(Math.round(o.bgImage.overlay * 100))
    const ctr = o.center
    if (!ctr || ctr.kind === 'none') setCenterMode('none')
    else {
      setLogoSize(Math.round(ctr.sizeRatio * 100))
      setRoundLogo(ctr.round)
      if (ctr.kind === 'icon') {
        setCenterMode('icon')
        setIcon(ctr.icon)
      } else if (ctr.kind === 'image') {
        setCenterMode('upload')
        setLogoUrl(ctr.href)
      } else if (ctr.kind === 'text') {
        setCenterMode('text')
        setCenterText(ctr.text)
        setCenterTextColor(ctr.color)
        setCenterTextBold(ctr.bold)
      }
    }
  }

  const defaultName = () => {
    if (data && /^https?:/i.test(data)) {
      try {
        return new URL(data).hostname.replace(/^www\./, '')
      } catch {}
    }
    if (type === 'wifi' && wifi.ssid) return `WiFi – ${wifi.ssid}`
    if (type === 'contact' && contact.name) return contact.name
    if (type === 'email' && email.to) return email.to
    if (type === 'phone' && phone) return phone
    const label = CONTENT_TYPES.find((c) => c.id === type)?.label || 'QR'
    return `${label} QR code`
  }

  // Load a saved code (?id=) or a design kept while the user went to Google sign-in.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const id = params.get('id')
    const pending = sessionStorage.getItem('qr-pending')
    if (pending) {
      sessionStorage.removeItem('qr-pending')
      try {
        const p = JSON.parse(pending)
        restore(p.content, p.design)
        if (p.savedId) setSavedId(p.savedId)
        if (p.name) setSaveName(p.name)
        if (params.get('save') === '1') setSaveOpen(true)
      } catch {}
      if (params.has('save')) {
        params.delete('save')
        window.history.replaceState(null, '', window.location.pathname + (params.toString() ? `?${params}` : ''))
      }
      return
    }
    if (!id) return
    setLoadingSaved(true)
    fetch(`/api/qr-codes/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 401 ? 'Sign in to open your saved QR code.' : 'That saved QR code was not found.')
        const { code } = await r.json()
        restore(code.content, code.options)
        setSavedId(code.id)
        setSaveName(code.name)
        setToast(`Opened “${code.name}”`)
      })
      .catch((e) => setToast(e.message))
      .finally(() => setLoadingSaved(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openSave = () => {
    if (!options) return
    setSaveError(null)
    if (!saveName) setSaveName(defaultName())
    if (!session?.user) {
      // keep the design through the Google redirect, then reopen this dialog
      sessionStorage.setItem('qr-pending', JSON.stringify({ content, design, savedId, name: saveName || defaultName() }))
      const qs = new URLSearchParams(savedId ? { id: savedId, save: '1' } : { save: '1' })
      signInWithGoogle(`/generate?${qs}`)
      return
    }
    setSaveOpen(true)
  }

  const doSave = async (asNew: boolean) => {
    if (!options) return
    setSaving(true)
    setSaveError(null)
    try {
      const update = savedId && !asNew
      const r = await fetch(update ? `/api/qr-codes/${savedId}` : '/api/qr-codes', {
        method: update ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: saveName.trim() || defaultName(), content, options }),
      })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(body.error || 'Could not save. Please try again.')
      setSavedId(body.code.id)
      setSaveName(body.code.name)
      window.history.replaceState(null, '', `/generate?id=${body.code.id}`)
      setSaveOpen(false)
      setToast(update ? 'Saved changes' : 'Saved to My QR Codes')
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  const resetDesign = () => {
    setShape(DEFAULTS.shape)
    setRoundness(DEFAULTS.roundness)
    setEyeFrame(DEFAULTS.eyeFrame)
    setEyeBall(DEFAULTS.eyeBall)
    setCenterMode('none')
    setFg(DEFAULTS.fg)
    setBg(DEFAULTS.bg)
    setUseGradient(false)
    setColor2(DEFAULTS.color2)
    setCustomEye(false)
    setTransparentBg(false)
    setBgImage(null)
    setLogoSize(22)
    setRoundLogo(true)
    setEcl('M')
    setMargin(2)
  }

  const onLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoUrl(await fileToDataUrl(file))
    setCenterMode('upload')
    e.target.value = ''
  }

  const onBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBgImage(await fileToDataUrl(file))
    e.target.value = ''
  }

  const chooseType = (t: ContentType) => {
    setType(t)
    // pick a matching center icon if the user is already using icons
    if (centerMode === 'icon' && (['link', 'music', 'video', 'image', 'wifi', 'phone'] as string[]).includes(t)) setIcon(t as IconName)
    if (centerMode === 'icon' && t === 'email') setIcon('mail')
  }

  /* ---------------- render ---------------- */
  return (
    <div className="min-h-screen lg:h-[100dvh] lg:overflow-hidden flex flex-col bg-[radial-gradient(ellipse_at_top_left,_#eef2ff,_transparent_50%),radial-gradient(ellipse_at_bottom_right,_#f5f3ff,_transparent_50%)] bg-slate-50">
      {/* header */}
      <header className="shrink-0 border-b border-white/60 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
              <ShapeGlyph shape="smooth" className="w-6 h-6" />
            </span>
            <span className="font-semibold text-slate-800 group-hover:text-indigo-600 transition">Smooth QR Code Generator</span>
          </Link>
          <div className="flex items-center gap-3 sm:gap-4">
            {session?.user && (
              <Link href="/my-codes" className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition">
                <Icon name="bookmark" /> My QR Codes
              </Link>
            )}
            <Link href="/" className="hidden md:flex items-center gap-1 text-sm text-slate-500 hover:text-indigo-600 transition">
              <Icon name="back" /> Home
            </Link>
            <AccountButton onBeforeSignIn={() => sessionStorage.setItem('qr-pending', JSON.stringify({ content, design, savedId, name: saveName }))} />
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0 w-full mx-auto grid grid-cols-1 max-w-7xl gap-5 px-3 sm:px-4 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
        {/* ---------- controls ---------- */}
        <div className="min-w-0 lg:min-h-0 flex flex-col rounded-3xl border border-white bg-white/90 shadow-xl shadow-slate-200/60 overflow-hidden">
          {/* tab bar */}
          <nav className="shrink-0 flex gap-1 overflow-x-auto border-b border-slate-100 bg-slate-50/60 p-2">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex flex-1 min-w-[88px] items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  tab === t.id ? 'bg-white text-indigo-600 shadow-md shadow-slate-200/80 ring-1 ring-indigo-100' : 'text-slate-500 hover:bg-white/70 hover:text-slate-700'
                }`}
              >
                <span className={`grid h-5 w-5 place-items-center rounded-md text-[11px] font-bold ${tab === t.id ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{i + 1}</span>
                {t.label}
              </button>
            ))}
          </nav>
          <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-7">
          {tab === 'content' && (
          <Section n={1} title="What do you want to share?">
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
              {CONTENT_TYPES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => chooseType(c.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-sm font-medium transition ${
                    type === c.id
                      ? 'border-transparent bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600'
                  }`}
                >
                  <Icon name={c.icon} />
                  {c.label}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-3">
              {URL_HINTS[type] && (
                <>
                  <p className="text-sm text-slate-500">{URL_HINTS[type].label}</p>
                  <div className="relative">
                    <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={URL_HINTS[type].placeholder} className={inputCls + ' pr-11'} />
                    {url && (
                      <button onClick={() => setUrl('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600" aria-label="Clear">
                        <Icon name="x" />
                      </button>
                    )}
                  </div>
                </>
              )}
              {type === 'text' && (
                <>
                  <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Type any message, note or code…" className={inputCls} />
                  <p className="text-xs text-slate-400 text-right">{text.length} characters</p>
                </>
              )}
              {type === 'wifi' && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <input value={wifi.ssid} onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })} placeholder="Network name (SSID)" className={inputCls} />
                  <input
                    value={wifi.pass}
                    onChange={(e) => setWifi({ ...wifi, pass: e.target.value })}
                    placeholder="Password"
                    disabled={wifi.enc === 'nopass'}
                    className={inputCls + ' disabled:opacity-50'}
                  />
                  <select value={wifi.enc} onChange={(e) => setWifi({ ...wifi, enc: e.target.value })} className={inputCls}>
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">No password</option>
                  </select>
                  <div className="flex items-center px-1">
                    <Toggle checked={wifi.hidden} onChange={(v) => setWifi({ ...wifi, hidden: v })} label="Hidden network" />
                  </div>
                </div>
              )}
              {type === 'whatsapp' && (
                <div className="space-y-3">
                  <input value={wa.phone} onChange={(e) => setWa({ ...wa, phone: e.target.value })} placeholder="Phone with country code, e.g. 923001234567" className={inputCls} />
                  <textarea value={wa.msg} onChange={(e) => setWa({ ...wa, msg: e.target.value })} rows={2} placeholder="Pre-filled message (optional)" className={inputCls} />
                </div>
              )}
              {type === 'email' && (
                <div className="space-y-3">
                  <input value={email.to} onChange={(e) => setEmail({ ...email, to: e.target.value })} placeholder="name@example.com" className={inputCls} />
                  <input value={email.subject} onChange={(e) => setEmail({ ...email, subject: e.target.value })} placeholder="Subject (optional)" className={inputCls} />
                  <textarea value={email.body} onChange={(e) => setEmail({ ...email, body: e.target.value })} rows={2} placeholder="Message (optional)" className={inputCls} />
                </div>
              )}
              {type === 'phone' && <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+92 300 1234567" className={inputCls} />}
              {type === 'contact' && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="Full name" className={inputCls} />
                  <input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="Phone" className={inputCls} />
                  <input value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="Email" className={inputCls} />
                  <input value={contact.org} onChange={(e) => setContact({ ...contact, org: e.target.value })} placeholder="Company" className={inputCls} />
                  <input value={contact.site} onChange={(e) => setContact({ ...contact, site: e.target.value })} placeholder="Website" className={inputCls + ' sm:col-span-2'} />
                </div>
              )}
            </div>
          </Section>
          )}

          {tab === 'shape' && (
          <Section
            n={2}
            title="QR Code Shape"
            right={
              <button onClick={surprise} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition">
                <Icon name="sparkle" className="w-3.5 h-3.5" /> Surprise me
              </button>
            }
          >
            {/* what to style */}
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
              {SHAPE_VIEWS.map((v) => (
                <button
                  key={v.id}
                  onClick={() => switchView(v.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-sm font-medium transition ${
                    shapeView === v.id ? 'bg-white text-indigo-600 shadow' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {v.id === 'dots' ? (
                    <ShapeGlyph shape={shape} k={roundness / 100} className="w-5 h-5" />
                  ) : (
                    <EyeGlyph frame={v.id === 'frames' ? eyeFrame : 'square'} ball={v.id === 'balls' ? eyeBall : 'square'} className="w-5 h-5" />
                  )}
                  <span className="truncate">{v.label}</span>
                  <span className={`hidden sm:inline rounded-full px-1.5 text-[10px] font-semibold ${shapeView === v.id ? 'bg-indigo-100' : 'bg-slate-200'}`}>{v.items.length}</span>
                </button>
              ))}
            </div>

            {/* filter bar */}
            <div className="mt-4 space-y-3">
              <div className="relative">
                <svg viewBox="0 0 24 24" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  value={shapeQuery}
                  onChange={(e) => setShapeQuery(e.target.value)}
                  placeholder="Search shapes… (heart, star)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                />
                {shapeQuery && (
                  <button onClick={() => setShapeQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600" aria-label="Clear search">
                    <Icon name="x" className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['All', ...(shapeView === 'dots' ? DOT_CATEGORIES : EYE_CATEGORIES), 'New'].map((cat) => {
                  const count = cat === 'All' ? view.items.length : view.items.filter((it) => (cat === 'New' ? it.isNew : it.cat === cat)).length
                  if (!count) return null
                  return (
                    <button
                      key={cat}
                      onClick={() => setShapeCat(cat)}
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        shapeCat === cat
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600'
                      }`}
                    >
                      {cat === 'New' ? '✨ New' : cat} <span className="opacity-60">{count}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="mt-3 mb-2 text-xs text-slate-400">
              Showing {filtered.length} of {view.items.length} {shapeView === 'dots' ? 'dot shapes' : shapeView === 'frames' ? 'eye frames' : 'eye centers'}
            </p>

            {filtered.length ? (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                {filtered.map((it) => {
                  const active = view.selected === it.id
                  return (
                    <button
                      key={it.id}
                      onClick={() => view.select(it.id)}
                      title={it.label}
                      className={`relative flex flex-col items-center gap-1.5 rounded-xl border px-1 py-3 text-[11px] font-medium transition ${
                        active ? 'border-indigo-400 bg-indigo-50 text-indigo-600 ring-4 ring-indigo-100' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600'
                      }`}
                    >
                      {it.isNew && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-violet-500" title="New" />}
                      {shapeView === 'dots' ? (
                        <ShapeGlyph shape={it.id} k={roundness / 100} />
                      ) : shapeView === 'frames' ? (
                        <EyeGlyph frame={it.id} ball={eyeBall} />
                      ) : (
                        <EyeGlyph frame={eyeFrame} ball={it.id} />
                      )}
                      <span className="w-full truncate text-center">{it.label}</span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
                No shapes match “{shapeQuery}”.{' '}
                <button
                  onClick={() => {
                    setShapeQuery('')
                    setShapeCat('All')
                  }}
                  className="text-indigo-600 hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}

            {shapeView === 'dots' && DOT_SHAPES.find((d) => d.id === shape)?.roundness && (
              <div className="mt-5">
                <Slider label="Smoothness (Corner Roundness)" value={roundness} min={0} max={100} onChange={setRoundness} />
              </div>
            )}
            {shapeView === 'dots' && ['Stars', 'Nature & Fun', 'Pixel & Texture'].includes(DOT_SHAPES.find((d) => d.id === shape)?.cat || '') && (
              <p className="mt-4 text-xs text-amber-600">Fancy shapes look great — test-scan with your phone before printing. Higher error correction (Advanced → Q/H) helps.</p>
            )}
          </Section>
          )}

          {tab === 'logo' && (
          <Section n={3} title="Center Image / Logo">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => logoInput.current?.click()}
                className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                  centerMode === 'upload' && logoUrl
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-600 ring-4 ring-indigo-100'
                    : 'border-indigo-100 bg-indigo-50/60 text-indigo-600 hover:bg-indigo-100'
                }`}
              >
                {centerMode === 'upload' && logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt="" className="w-5 h-5 rounded object-cover" />
                ) : (
                  <Icon name="upload" />
                )}
                Upload Image
              </button>
              <input ref={logoInput} type="file" accept="image/*" className="hidden" onChange={onLogo} />

              <button
                onClick={() => setCenterMode('none')}
                title="No logo"
                className={`grid h-11 w-11 place-items-center rounded-xl border transition ${
                  centerMode === 'none' ? 'border-indigo-400 bg-indigo-50 text-indigo-600 ring-4 ring-indigo-100' : 'border-slate-200 text-slate-400 hover:border-indigo-200'
                }`}
              >
                <Icon name="ban" />
              </button>
              <button
                onClick={() => setCenterMode('text')}
                title="Text in center"
                className={`grid h-11 w-11 place-items-center rounded-xl border transition ${
                  centerMode === 'text' ? 'border-indigo-400 bg-indigo-50 text-indigo-600 ring-4 ring-indigo-100' : 'border-slate-200 text-slate-500 hover:border-indigo-200'
                }`}
              >
                <Icon name="type" />
              </button>
              <span className="mx-1 h-6 w-px bg-slate-200" />
              {ICON_PRESETS.map((ic) => (
                <button
                  key={ic}
                  onClick={() => {
                    setIcon(ic)
                    setCenterMode('icon')
                  }}
                  title={ic}
                  className={`grid h-11 w-11 place-items-center rounded-xl border transition ${
                    centerMode === 'icon' && icon === ic
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-600 ring-4 ring-indigo-100'
                      : 'border-slate-200 text-slate-500 hover:border-indigo-200 hover:text-indigo-600'
                  }`}
                >
                  <Icon name={ic} className="w-5 h-5" />
                </button>
              ))}
            </div>

            {centerMode === 'text' && (
              <div className="mt-4 grid sm:grid-cols-[1fr_auto] gap-3 items-start">
                <textarea value={centerText} onChange={(e) => setCenterText(e.target.value)} rows={2} placeholder="e.g. SCAN ME (Enter for new line)" className={inputCls} />
                <div className="flex sm:flex-col gap-3 items-start">
                  <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                    <span className="relative w-8 h-8 rounded-lg border border-slate-200 overflow-hidden" style={{ background: centerTextColor }}>
                      <input type="color" value={centerTextColor} onChange={(e) => setCenterTextColor(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
                    </span>
                    Text color
                  </label>
                  <Toggle checked={centerTextBold} onChange={setCenterTextBold} label="Bold" />
                </div>
              </div>
            )}

            <div className="mt-5 space-y-4">
              <Slider label="Logo Size" value={logoSize} min={12} max={30} onChange={setLogoSize} />
              <Toggle checked={roundLogo} onChange={setRoundLogo} label="Round Logo Frame" />
            </div>
            {centerMode !== 'none' && (
              <p className="mt-3 text-xs text-slate-400">Error correction is automatically set to High (H) so the code still scans with a logo.</p>
            )}
          </Section>
          )}

          {tab === 'colors' && (
          <Section n={4} title="Colors">
            <div className="grid sm:grid-cols-2 gap-3">
              <ColorField label="QR Color" value={fg} onChange={setFg} />
              <ColorField label="Background Color" value={bg} onChange={setBg} disabled={transparentBg && !bgImage} />
            </div>

            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Toggle checked={useGradient} onChange={setUseGradient} label="Smooth Gradient (2nd Color)" />
                <label className={`flex items-center gap-2 ${useGradient ? '' : 'opacity-40 pointer-events-none'}`}>
                  <span className="relative w-8 h-8 rounded-lg border border-slate-200 overflow-hidden" style={{ background: color2 }}>
                    <input type="color" value={color2} onChange={(e) => setColor2(e.target.value.toUpperCase())} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </span>
                  <span className="font-mono text-xs text-slate-400">{color2}</span>
                </label>
              </div>
              {useGradient && (
                <div className="flex flex-wrap items-center gap-4">
                  <div className="inline-flex rounded-lg bg-white p-1 border border-slate-200">
                    {(['linear', 'radial'] as const).map((g) => (
                      <button
                        key={g}
                        onClick={() => setGradType(g)}
                        className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition ${gradType === g ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                  {gradType === 'linear' && (
                    <div className="w-full">
                      <Slider label="Angle" value={gradAngle} min={0} max={360} step={15} onChange={setGradAngle} suffix="°" />
                    </div>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Toggle checked={customEye} onChange={setCustomEye} label="Different color for corner eyes" />
                <label className={`flex items-center gap-2 ${customEye ? '' : 'opacity-40 pointer-events-none'}`}>
                  <span className="relative w-8 h-8 rounded-lg border border-slate-200 overflow-hidden" style={{ background: eyeColor }}>
                    <input type="color" value={eyeColor} onChange={(e) => setEyeColor(e.target.value.toUpperCase())} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </span>
                  <span className="font-mono text-xs text-slate-400">{eyeColor}</span>
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Toggle checked={transparentBg} onChange={setTransparentBg} label="Transparent background" />
                <div className="flex items-center gap-2">
                  {bgImage ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={bgImage} alt="" className="w-8 h-8 rounded-lg object-cover border border-slate-200" />
                      <button onClick={() => setBgImage(null)} className="text-xs text-rose-500 hover:underline">
                        Remove image
                      </button>
                    </>
                  ) : (
                    <button onClick={() => bgInput.current?.click()} className="flex items-center gap-1.5 text-sm text-indigo-600 hover:underline">
                      <Icon name="image" /> Background image
                    </button>
                  )}
                  <input ref={bgInput} type="file" accept="image/*" className="hidden" onChange={onBg} />
                </div>
              </div>
              {bgImage && <Slider label="Image overlay (readability)" value={bgOverlay} min={0} max={90} onChange={setBgOverlay} />}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <span className="text-sm text-slate-500">Presets:</span>
              {PRESETS.map((p) => {
                const active = fg === p.fg && bg === p.bg
                return (
                  <button
                    key={p.name}
                    title={p.name}
                    onClick={() => {
                      setFg(p.fg)
                      setBg(p.bg)
                      setColor2(p.c2)
                      setTransparentBg(false)
                    }}
                    className={`h-8 w-8 rounded-full transition hover:scale-110 ${active ? 'ring-2 ring-offset-2 ring-indigo-500' : 'ring-1 ring-slate-200'}`}
                    style={{ background: `linear-gradient(135deg, ${p.fg} 50%, ${p.c2} 50%)`, boxShadow: p.bg !== '#FFFFFF' ? `inset 0 0 0 3px ${p.bg}` : undefined }}
                  />
                )
              })}
            </div>
          </Section>
          )}

          {tab === 'advanced' && (
          <Section
            n={5}
            title="Advanced"
            right={
              <button onClick={resetDesign} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-600 transition">
                <Icon name="reset" className="w-3.5 h-3.5" /> Reset design
              </button>
            }
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm text-slate-600 w-44 shrink-0">Error correction</span>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {(['L', 'M', 'Q', 'H'] as Ecl[]).map((l) => (
                    <button
                      key={l}
                      onClick={() => setEcl(l)}
                      disabled={centerMode !== 'none'}
                      className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed ${
                        level === l ? 'bg-white text-indigo-600 shadow' : 'text-slate-500'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <Slider label="Quiet zone (margin)" value={margin} min={0} max={6} onChange={setMargin} suffix="" display={`${margin}`} />
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm text-slate-600 w-44 shrink-0">Download size</span>
                <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
                  {[512, 1024, 2048, 4096].map((s) => (
                    <button
                      key={s}
                      onClick={() => setExportSize(s)}
                      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${exportSize === s ? 'bg-white text-indigo-600 shadow' : 'text-slate-500'}`}
                    >
                      {s}px
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm text-slate-600 w-44 shrink-0">File name</span>
                <input value={fileName} onChange={(e) => setFileName(e.target.value)} className={inputCls + ' max-w-xs py-2'} />
              </div>
            </div>
          </Section>
          )}
          </div>
          {/* step footer */}
          <div className="shrink-0 flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <button
              onClick={() => setTab(TABS[Math.max(0, TABS.findIndex((t) => t.id === tab) - 1)].id)}
              disabled={tab === TABS[0].id}
              className="flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 disabled:opacity-0"
            >
              <Icon name="back" /> Back
            </button>
            <div className="flex gap-1.5">
              {TABS.map((t) => (
                <span key={t.id} className={`h-1.5 rounded-full transition-all ${tab === t.id ? 'w-6 bg-indigo-600' : 'w-1.5 bg-slate-300'}`} />
              ))}
            </div>
            <button
              onClick={() => setTab(TABS[Math.min(TABS.length - 1, TABS.findIndex((t) => t.id === tab) + 1)].id)}
              disabled={tab === TABS[TABS.length - 1].id}
              className="flex items-center gap-1 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-0"
            >
              Next <Icon name="next" />
            </button>
          </div>
        </div>

        {/* ---------- preview ---------- */}
        <aside className="order-first lg:order-none lg:min-h-0 flex flex-col">
          <div className="lg:flex-1 lg:min-h-0 flex flex-col rounded-3xl border border-white bg-white/90 p-5 shadow-xl shadow-slate-200/60">
            <div className="shrink-0 flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800">Live Preview</h2>
              {svg && (
                <span
                  title={health.tip}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                    health.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : health.warn
                      ? 'border-amber-200 bg-amber-50 text-amber-700'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${health.ok ? 'bg-emerald-500' : health.warn ? 'bg-amber-500' : 'bg-rose-500'} animate-pulse`} />
                  {health.label}
                </span>
              )}
            </div>

            <div className="h-[300px] sm:h-[360px] lg:h-auto lg:flex-1 lg:min-h-0 rounded-3xl border border-slate-100 bg-[conic-gradient(#f1f5f9_25%,#fff_0_50%,#f1f5f9_0_75%,#fff_0)] bg-[length:20px_20px] p-5">
              <div className="h-full w-full flex items-center justify-center">
                {previewSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={type} src={previewSrc} alt="QR code preview" className="qr-pop max-h-full max-w-full aspect-square object-contain rounded-2xl shadow-2xl shadow-slate-300/60" />
                ) : (
                  <div className="text-center text-slate-400 px-6">
                    <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
                      <Icon name="sparkle" className="w-6 h-6" />
                    </div>
                    <p className="text-sm">{error || 'Fill in the details to see your QR code here.'}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 mt-4 space-y-3">
              <button
                onClick={downloadPng}
                disabled={!svg || busy}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/40 disabled:opacity-50 disabled:hover:translate-y-0"
              >
                <Icon name="download" /> {busy ? 'Preparing…' : 'Download PNG (HD)'}
              </button>
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <button
                  onClick={downloadSvg}
                  disabled={!svg}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-3 font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
                >
                  <Icon name="file" /> Download SVG (Vector)
                </button>
                <button
                  onClick={copyPng}
                  disabled={!svg}
                  title="Copy image"
                  className="grid w-12 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
                >
                  <Icon name="copy" />
                </button>
              </div>
              <button
                onClick={openSave}
                disabled={!svg || loadingSaved}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50 py-3 font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
              >
                <Icon name="bookmark" />
                {loadingSaved ? 'Opening saved code…' : savedId ? 'Save changes' : session?.user ? 'Save to My QR Codes' : 'Sign in to save'}
              </button>
            </div>

            <p className="shrink-0 mt-3 text-center text-xs leading-relaxed text-slate-400">Tip: {health.tip}</p>
          </div>
        </aside>
      </main>

      {/* save dialog */}
      {saveOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 px-4 backdrop-blur-sm" onClick={() => !saving && setSaveOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault()
              doSave(false)
            }}
            className="qr-pop w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center gap-4">
              {previewSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewSrc} alt="" className="h-16 w-16 rounded-xl border border-slate-100" />
              )}
              <div>
                <h3 className="text-lg font-semibold text-slate-800">{savedId ? 'Save changes' : 'Save QR code'}</h3>
                <p className="text-sm text-slate-500">It will appear in My QR Codes.</p>
              </div>
            </div>
            <label className="mt-5 block text-sm font-medium text-slate-600">Name</label>
            <input autoFocus value={saveName} onChange={(e) => setSaveName(e.target.value)} maxLength={80} placeholder="e.g. Shop menu" className={inputCls + ' mt-1.5'} />
            {saveError && <p className="mt-2 text-sm text-rose-600">{saveError}</p>}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setSaveOpen(false)} disabled={saving} className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100">
                Cancel
              </button>
              {savedId && (
                <button type="button" onClick={() => doSave(true)} disabled={saving} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-indigo-300">
                  Save as copy
                </button>
              )}
              <button type="submit" disabled={saving} className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 disabled:opacity-60">
                {saving ? 'Saving…' : savedId ? 'Save changes' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* toast */}
      <div
        className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 transition-all duration-300 ${toast ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none'}`}
      >
        <div className="flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm text-white shadow-xl">
          <Icon name="check" className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      </div>
    </div>
  )
}
