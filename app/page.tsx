'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { buildQrSvg, type DotShape, type EyeFrame, type IconName, type QROptions } from '../lib/qr'

/* ---------- demo QR styles shown in the hero + gallery ---------- */
type Demo = { name: string; shape: DotShape; eye: EyeFrame; fg: string; c2?: string; bg: string; icon?: IconName; data: string }

const DEMOS: Demo[] = [
  { name: 'Smooth', shape: 'smooth', eye: 'rounded', fg: '#0030A0', c2: '#0050D0', bg: '#FFFFFF', icon: 'link', data: 'https://example.com' },
  { name: 'Fluid', shape: 'fluid', eye: 'leaf', fg: '#BE123C', c2: '#F97316', bg: '#FFFFFF', icon: 'music', data: 'https://open.spotify.com' },
  { name: 'Circle', shape: 'circle', eye: 'circle', fg: '#047857', c2: '#10B981', bg: '#FFFFFF', icon: 'wifi', data: 'WIFI:T:WPA;S:Home;P:12345678;;' },
  { name: 'Star', shape: 'star', eye: 'rounded', fg: '#7C3AED', c2: '#0070F0', bg: '#FFFFFF', icon: 'heart', data: 'Hello from Easy QR' },
  { name: 'Diamond', shape: 'diamond', eye: 'square', fg: '#0369A1', c2: '#06B6D4', bg: '#FFFFFF', icon: 'video', data: 'https://youtu.be' },
  { name: 'Square', shape: 'square', eye: 'square', fg: '#0F172A', bg: '#FFFFFF', icon: 'phone', data: 'tel:+923046983794' },
]

function demoSvg(d: Demo, withLogo = true) {
  const o: QROptions = {
    data: d.data,
    ecl: 'H',
    dotShape: d.shape,
    roundness: 0.85,
    eyeFrame: d.eye,
    eyeBall: d.eye,
    fg: d.fg,
    bg: d.bg,
    transparentBg: false,
    gradient: d.c2 ? { color2: d.c2, type: 'linear', angle: 45 } : null,
    eyeColor: null,
    margin: 2,
    center: withLogo && d.icon ? { kind: 'icon', icon: d.icon, sizeRatio: 0.22, round: true } : { kind: 'none' },
    bgImage: null,
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildQrSvg(o, 600))}`
}

/* ---------- scroll reveal ---------- */
function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.15 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'} ${className}`}
    >
      {children}
    </div>
  )
}

/* ---------- icons ---------- */
const I: Record<string, string> = {
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  shapes: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><circle cx="17.5" cy="17.5" r="3.5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.97 6.01 17.46 2 12 2z"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
}
function Icon({ n, className = 'w-5 h-5' }: { n: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={'shrink-0 ' + className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: I[n] }} />
  )
}

const FEATURES = [
  { icon: 'layers', title: '10 content types', text: 'Links, music, video, images, WiFi, WhatsApp, email, phone, contact cards and text.', color: 'from-brand-600 to-brand-400' },
  { icon: 'shapes', title: 'Smooth shapes', text: '55+ dot shapes, 16 eye frames and 18 eye centers — hearts, stars, hexagons, lines and more, with filters and search.', color: 'from-brand-500 to-cyan-400' },
  { icon: 'image', title: 'Logo in the center', text: 'Upload your logo, pick an icon or write text, in a round or square frame.', color: 'from-sky-500 to-brand-600' },
  { icon: 'palette', title: 'Gradients & presets', text: 'Linear or radial gradients, eye colors, transparent or photo backgrounds.', color: 'from-cyan-500 to-sky-600' },
  { icon: 'scan', title: 'Live scan check', text: 'Instant preview with a contrast check so every phone camera can read it.', color: 'from-sky-500 to-cyan-500' },
  { icon: 'download', title: 'HD PNG & SVG', text: 'Download up to 4096px PNG or vector SVG for print, or copy it to the clipboard.', color: 'from-cyan-500 to-sky-500' },
]

const STEPS = [
  { n: '01', title: 'Add your content', text: 'Paste a link or fill in WiFi, WhatsApp, email or contact details.' },
  { n: '02', title: 'Make it yours', text: 'Pick a shape, colors, gradient and drop your logo in the middle.' },
  { n: '03', title: 'Download & share', text: 'Get an HD PNG or SVG and print it anywhere. It scans instantly.' },
]

export default function Home() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  const heroSrcs = useMemo(() => DEMOS.map((d) => demoSvg(d)), [])
  const gallerySrcs = useMemo(() => DEMOS.map((d) => demoSvg(d, false)), [])

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setActive((a) => (a + 1) % DEMOS.length), 2600)
    return () => clearInterval(t)
  }, [paused])

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* animated background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="blob absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full bg-brand-300/40 blur-3xl" />
        <div className="blob blob-2 absolute top-40 -right-40 h-[480px] w-[480px] rounded-full bg-sky-300/30 blur-3xl" />
        <div className="blob blob-3 absolute top-[60%] left-1/3 h-[420px] w-[420px] rounded-full bg-sky-300/30 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)] opacity-60" />
      </div>

      {/* nav */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Link href="/" className="flex items-center gap-3" aria-label="We Connect Innovative Solutions - Easy QR home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/we-connect-logo.svg" alt="We Connect Innovative Solutions" className="h-12 w-auto" />
          <span className="hidden font-bold tracking-tight text-brand-800 sm:block">Easy QR</span>
        </Link>
        <nav className="hidden sm:flex items-center gap-7 text-sm text-slate-600">
          <a href="#features" className="hover:text-brand-600 transition">Features</a>
          <a href="#styles" className="hover:text-brand-600 transition">Styles</a>
          <a href="#how" className="hover:text-brand-600 transition">How it works</a>
        </nav>
        <Link href="/generate" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600">
          Create QR
        </Link>
      </header>

      {/* hero */}
      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
        <div className="text-center lg:text-left">
          <span className="fade-up inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 px-4 py-1.5 text-xs font-medium text-brand-600 shadow-sm backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Free · No sign-up · Works in your browser
          </span>
          <h1 className="fade-up mt-6 text-5xl font-extrabold leading-[1.05] tracking-tight md:text-6xl lg:text-7xl" style={{ animationDelay: '80ms' }}>
            Beautiful <span className="shimmer-text">QR codes</span>
            <br />
            in seconds.
          </h1>
          <p className="fade-up mx-auto mt-6 max-w-xl text-lg text-slate-600 md:text-xl lg:mx-0" style={{ animationDelay: '160ms' }}>
            Smooth shapes, gradients and your own logo. Make scan-ready QR codes for links, music, video, WiFi and more. Download them in HD.
          </p>
          <div className="fade-up mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start" style={{ animationDelay: '240ms' }}>
            <Link
              href="/generate"
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 to-cyan-600 px-8 py-4 font-semibold text-white shadow-lg shadow-brand-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-500/40"
            >
              <span className="btn-shine absolute inset-0" />
              <span className="relative">Open QR Generator</span>
              <Icon n="arrow" className="relative w-5 h-5 transition group-hover:translate-x-1" />
            </Link>
            <a
              href="tel:+923046983794"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-6 py-4 font-semibold text-slate-700 backdrop-blur transition hover:border-brand-300 hover:text-brand-600"
            >
              <Icon n="phone" className="w-4 h-4" /> +92 304 6983794
            </a>
          </div>
          <div className="fade-up mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-500 lg:justify-start" style={{ animationDelay: '320ms' }}>
            {['No watermark', 'Unlimited codes', 'Never expires'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <Icon n="check" className="w-4 h-4 text-emerald-500" /> {t}
              </span>
            ))}
          </div>
        </div>

        {/* animated QR showcase */}
        <div className="fade-up relative mx-auto w-full max-w-[420px]" style={{ animationDelay: '200ms' }} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-brand-500/30 via-sky-500/20 to-sky-500/30 blur-2xl spin-slow" />
          <div className="float relative rounded-[2.5rem] border border-white/80 bg-white/80 p-6 shadow-2xl shadow-brand-500/20 backdrop-blur-xl">
            <div className="relative aspect-square overflow-hidden rounded-3xl bg-white">
              {heroSrcs.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt={`${DEMOS[i].name} style QR code`}
                  className={`absolute inset-0 h-full w-full transition-all duration-700 ${i === active ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-90 -rotate-6'}`}
                />
              ))}
              <div className="scan-line absolute inset-x-6 h-1 rounded-full bg-gradient-to-r from-transparent via-brand-500 to-transparent shadow-[0_0_20px_4px_rgba(0,188,240,0.5)]" />
            </div>
            <div className="mt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400">Style</p>
                <p key={active} className="fade-up font-semibold text-slate-800">{DEMOS[active].name}</p>
              </div>
              <div className="flex gap-1.5">
                {DEMOS.map((d, i) => (
                  <button
                    key={d.name}
                    aria-label={d.name}
                    onClick={() => setActive(i)}
                    className={`h-2 rounded-full transition-all ${i === active ? 'w-6 bg-brand-600' : 'w-2 bg-slate-300 hover:bg-slate-400'}`}
                  />
                ))}
              </div>
            </div>
          </div>
          {/* floating chips */}
          <div className="float-2 absolute -left-10 -top-7 hidden rounded-2xl border border-white bg-white/90 px-4 py-3 shadow-xl backdrop-blur sm:block">
            <p className="text-xs text-slate-400">Status</p>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Scan Ready
            </p>
          </div>
          <div className="float-3 absolute -right-8 -bottom-7 hidden rounded-2xl border border-white bg-white/90 px-4 py-3 shadow-xl backdrop-blur sm:block">
            <p className="text-xs text-slate-400">Export</p>
            <p className="text-sm font-semibold text-brand-600">4096px · SVG</p>
          </div>
        </div>
      </section>

      {/* stats */}
      <section className="relative z-10 mx-auto max-w-5xl px-4">
        <Reveal>
          <div className="grid grid-cols-2 gap-4 rounded-3xl border border-white bg-white/70 p-6 shadow-xl shadow-slate-200/50 backdrop-blur md:grid-cols-4">
            {[
              ['10', 'Content types'],
              ['6', 'Dot shapes'],
              ['4K', 'HD downloads'],
              ['100%', 'Free & private'],
            ].map(([v, l]) => (
              <div key={l} className="text-center">
                <p className="bg-gradient-to-r from-brand-600 to-cyan-600 bg-clip-text text-3xl font-extrabold text-transparent md:text-4xl">{v}</p>
                <p className="mt-1 text-sm text-slate-500">{l}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* features */}
      <section id="features" className="relative z-10 mx-auto max-w-6xl px-4 py-24">
        <Reveal className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Features</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-5xl">Everything you need, nothing you don&apos;t</h2>
        </Reveal>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 80}>
              <div className="group h-full rounded-3xl border border-white bg-white/80 p-7 shadow-lg shadow-slate-200/50 backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-brand-200/60">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${f.color} text-white shadow-lg transition duration-300 group-hover:scale-110 group-hover:rotate-6`}>
                  <Icon n={f.icon} />
                </span>
                <h3 className="mt-5 text-lg font-bold text-slate-800">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* styles marquee */}
      <section id="styles" className="relative z-10 py-10">
        <Reveal className="mx-auto max-w-6xl px-4 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Styles</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-5xl">One code, endless looks</h2>
        </Reveal>
        <div className="marquee-mask mt-12 overflow-hidden">
          <div className="marquee flex w-max gap-6">
            {[...gallerySrcs, ...gallerySrcs].map((src, i) => (
              <div key={i} className="w-48 shrink-0 rounded-3xl border border-white bg-white p-4 shadow-lg shadow-slate-200/60 transition hover:-translate-y-2 hover:shadow-2xl md:w-56">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="aspect-square w-full rounded-2xl" />
                <p className="mt-3 text-center text-sm font-semibold text-slate-700">{DEMOS[i % DEMOS.length].name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="relative z-10 mx-auto max-w-6xl px-4 py-24">
        <Reveal className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">How it works</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-5xl">Three steps. That&apos;s it.</h2>
        </Reveal>
        <div className="relative mt-14 grid gap-6 md:grid-cols-3">
          <div aria-hidden className="absolute left-0 right-0 top-10 hidden h-px bg-gradient-to-r from-transparent via-brand-300 to-transparent md:block" />
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 120}>
              <div className="relative rounded-3xl border border-white bg-white/80 p-7 text-center shadow-lg shadow-slate-200/50 backdrop-blur">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-cyan-600 text-lg font-extrabold text-white shadow-lg shadow-brand-500/30">
                  {s.n}
                </span>
                <h3 className="mt-5 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-500">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-brand-600 via-cyan-600 to-sky-600 px-8 py-16 text-center text-white shadow-2xl shadow-brand-500/30">
            <div aria-hidden className="blob absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
            <div aria-hidden className="blob blob-2 absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl" />
            <div className="relative">
              <h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">Ready to make yours?</h2>
              <p className="mx-auto mt-4 max-w-xl text-brand-100">It&apos;s free, needs no account and your data never leaves your browser.</p>
              <Link
                href="/generate"
                className="group mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-8 py-4 font-semibold text-brand-700 shadow-xl transition hover:-translate-y-0.5 hover:shadow-2xl"
              >
                Create QR code now <Icon n="arrow" className="w-5 h-5 transition group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* footer */}
      <footer className="relative z-10 border-t border-slate-200/70 bg-white/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/we-connect-logo.svg" alt="We Connect Innovative Solutions" className="h-11 w-auto" />
            <p>
              Designed by <span className="font-semibold text-slate-700">Muhammad Abdullah</span> · AI Developer
            </p>
          </div>
          <a href="tel:+923046983794" className="inline-flex items-center gap-1.5 hover:text-brand-600 transition">
            <Icon n="phone" className="w-4 h-4" /> Contact # +923046983794
          </a>
        </div>
      </footer>
    </div>
  )
}
