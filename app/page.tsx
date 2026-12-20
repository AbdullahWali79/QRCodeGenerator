import Link from 'next/link'

const FEATURES = [
  { title: '10 content types', text: 'Links, music, video, images, WiFi, WhatsApp, email, phone, contact cards and plain text.' },
  { title: 'Smooth shapes', text: 'Smooth, fluid, circle, star, diamond and square dots with custom corner eyes.' },
  { title: 'Logo in the center', text: 'Upload your own logo, pick an icon or write text — with a round or square frame.' },
  { title: 'Gradients & presets', text: 'Linear or radial gradients, eye colors, transparent or image backgrounds.' },
  { title: 'Live scan check', text: 'Instant preview with a contrast check so every phone camera can read it.' },
  { title: 'HD PNG & SVG', text: 'Download up to 4096px PNG or a vector SVG for print — or copy it straight to clipboard.' },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 bg-[radial-gradient(ellipse_at_top_left,_#e0e7ff,_transparent_45%),radial-gradient(ellipse_at_bottom_right,_#ede9fe,_transparent_45%)]">
      <main className="mx-auto max-w-5xl px-4 py-20 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-4 py-1.5 text-xs font-medium text-indigo-600 shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Free · No sign-up · Works in your browser
        </span>
        <h1 className="mt-6 text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900">
          Easy{' '}
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">QR Code</span>{' '}
          Generator
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg md:text-xl text-slate-600">
          Create beautiful, scan-ready QR codes with smooth shapes, gradients and your own logo — instantly.
        </p>
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/generate"
            className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-4 font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/40"
          >
            Open QR Generator →
          </Link>
          <a
            href="tel:+923046983794"
            className="rounded-2xl border border-slate-200 bg-white px-8 py-4 font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600"
          >
            Contact # +923046983794
          </a>
        </div>
        <p className="mt-4 text-sm text-slate-500">Designed by Muhammad Abdullah · AI Developer</p>

        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-left">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-white bg-white/80 p-6 shadow-lg shadow-slate-200/50 backdrop-blur">
              <h3 className="font-semibold text-slate-800">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
