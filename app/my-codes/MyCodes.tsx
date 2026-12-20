'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import AccountButton from '@/components/AccountButton'
import { buildQrSvg, svgToPngBlob, type QROptions } from '@/lib/qr'

interface Saved {
  id: string
  name: string
  content: { type?: string }
  options: QROptions
  created_at: string
  updated_at: string
}

const TYPE_LABEL: Record<string, string> = {
  link: 'Link', text: 'Text', music: 'Music', video: 'Video', image: 'Image',
  wifi: 'WiFi', whatsapp: 'WhatsApp', email: 'Email', phone: 'Phone', contact: 'Contact',
}

function preview(o: QROptions) {
  try {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildQrSvg(o, 512))}`
  } catch {
    return null
  }
}

function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export default function MyCodes() {
  const [codes, setCodes] = useState<Saved[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [sort, setSort] = useState<'updated' | 'name'>('updated')
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/qr-codes')
      .then(async (r) => {
        if (r.status === 401) return (window.location.href = '/sign-in?next=/my-codes')
        if (!r.ok) throw new Error()
        setCodes((await r.json()).codes)
      })
      .catch(() => setError('Could not load your QR codes. Please refresh the page.'))
  }, [])

  const types = useMemo(() => Array.from(new Set((codes ?? []).map((c) => c.content.type || 'link'))), [codes])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = (codes ?? []).filter(
      (c) => (typeFilter === 'all' || (c.content.type || 'link') === typeFilter) && (!q || `${c.name} ${c.options.data}`.toLowerCase().includes(q)),
    )
    return sort === 'name' ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list
  }, [codes, query, typeFilter, sort])

  const remove = async (c: Saved) => {
    if (!window.confirm(`Delete "${c.name}"? This cannot be undone.`)) return
    setDeleting(c.id)
    const r = await fetch(`/api/qr-codes/${c.id}`, { method: 'DELETE' })
    setDeleting(null)
    if (r.ok) setCodes((list) => (list ?? []).filter((x) => x.id !== c.id))
    else setError('Could not delete that QR code.')
  }

  const fileName = (c: Saved) => (c.name.trim() || 'qrcode').replace(/[^\w\-]+/g, '-')

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,_#eef2ff,_transparent_50%),radial-gradient(ellipse_at_bottom_right,_#f5f3ff,_transparent_50%)] bg-slate-50">
      <header className="border-b border-white/60 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-slate-800 hover:text-indigo-600">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <rect x="2" y="2" width="9" height="9" rx="3" />
                <rect x="13" y="2" width="9" height="9" rx="3" />
                <rect x="2" y="13" width="9" height="9" rx="3" />
                <rect x="13" y="13" width="9" height="9" rx="3" />
              </svg>
            </span>
            Smooth QR Code Generator
          </Link>
          <AccountButton />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">My QR Codes</h1>
            <p className="mt-1 text-sm text-slate-500">{codes ? `${codes.length} saved` : 'Loading…'}</p>
          </div>
          <Link
            href="/generate"
            className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5"
          >
            + New QR code
          </Link>
        </div>

        {codes && codes.length > 0 && (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or link…"
              className="w-full sm:w-72 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
            <div className="flex flex-wrap gap-1.5">
              {['all', ...types].map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    typeFilter === t ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
                  }`}
                >
                  {t === 'all' ? 'All' : TYPE_LABEL[t] || t}
                </button>
              ))}
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as 'updated' | 'name')}
              className="sm:ml-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600"
            >
              <option value="updated">Recently edited</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        )}

        {error && <p className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

        {codes === null && !error && (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-white/70" />
            ))}
          </div>
        )}

        {codes && codes.length === 0 && (
          <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white/60 py-16 text-center">
            <p className="text-slate-600">You have not saved any QR codes yet.</p>
            <Link href="/generate" className="mt-3 inline-block font-semibold text-indigo-600 hover:underline">
              Create your first QR code
            </Link>
          </div>
        )}

        {codes && codes.length > 0 && shown.length === 0 && <p className="mt-10 text-center text-sm text-slate-500">No QR codes match your filters.</p>}

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((c) => {
            const src = preview(c.options)
            return (
              <div key={c.id} className="group flex flex-col rounded-3xl border border-white bg-white/90 p-4 shadow-lg shadow-slate-200/60">
                <Link href={`/generate?id=${c.id}`} className="block rounded-2xl bg-[conic-gradient(#f1f5f9_25%,#fff_0_50%,#f1f5f9_0_75%,#fff_0)] bg-[length:16px_16px] p-4">
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={c.name} className="mx-auto aspect-square w-full max-w-[220px] rounded-xl shadow-md transition group-hover:scale-[1.02]" />
                  ) : (
                    <div className="aspect-square grid place-items-center text-sm text-slate-400">Preview unavailable</div>
                  )}
                </Link>
                <div className="mt-3 min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-semibold text-slate-800" title={c.name}>
                      {c.name}
                    </h2>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600">{TYPE_LABEL[c.content.type || 'link'] || 'QR'}</span>
                  </div>
                  <p className="truncate text-xs text-slate-400" title={c.options.data}>
                    {c.options.data}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Edited {new Date(c.updated_at).toLocaleDateString()}</p>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  <Link href={`/generate?id=${c.id}`} className="col-span-2 rounded-xl bg-indigo-50 py-2 text-center text-xs font-semibold text-indigo-600 hover:bg-indigo-100">
                    Edit
                  </Link>
                  <button
                    onClick={async () => download(await svgToPngBlob(buildQrSvg(c.options, 2048), 2048), `${fileName(c)}.png`)}
                    className="rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
                  >
                    PNG
                  </button>
                  <button
                    onClick={() => download(new Blob([buildQrSvg(c.options, 2048)], { type: 'image/svg+xml' }), `${fileName(c)}.svg`)}
                    className="rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
                  >
                    SVG
                  </button>
                </div>
                <button onClick={() => remove(c)} disabled={deleting === c.id} className="mt-2 text-xs text-slate-400 hover:text-rose-600 disabled:opacity-50">
                  {deleting === c.id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
