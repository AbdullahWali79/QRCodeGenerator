'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { authClient, signInWithGoogle } from '@/lib/auth/client'
import GoogleIcon from './GoogleIcon'

/** Header control: "Sign in with Google" when signed out, avatar menu when signed in. */
export default function AccountButton({ next, onBeforeSignIn }: { next?: string; onBeforeSignIn?: () => void }) {
  const { data: session, isPending } = authClient.useSession()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  if (isPending) return <span className="h-9 w-28 animate-pulse rounded-xl bg-slate-100" />

  const user = session?.user
  if (!user) {
    return (
      <button
        onClick={async () => {
          setBusy(true)
          onBeforeSignIn?.()
          await signInWithGoogle(next ?? window.location.pathname + window.location.search)
          setBusy(false)
        }}
        disabled={busy}
        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-60"
      >
        <GoogleIcon className="w-4 h-4" />
        <span className="hidden sm:inline">{busy ? 'Opening Google…' : 'Sign in with Google'}</span>
        <span className="sm:hidden">Sign in</span>
      </button>
    )
  }

  const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase()
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl px-1.5 py-1 transition hover:bg-slate-100" aria-label="Account menu">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full object-cover ring-2 ring-white shadow" />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-semibold text-white">{initial}</span>
        )}
        <span className="hidden md:block max-w-[140px] truncate text-sm font-medium text-slate-700">{user.name || user.email}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-100 bg-white py-1.5 shadow-xl shadow-slate-200/70">
          <div className="px-4 py-2.5 border-b border-slate-100">
            <p className="truncate text-sm font-semibold text-slate-800">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <Link href="/my-codes" className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-600" onClick={() => setOpen(false)}>
            My QR Codes
          </Link>
          <Link href="/generate" className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-600" onClick={() => setOpen(false)}>
            Create new QR code
          </Link>
          <button
            onClick={async () => {
              await authClient.signOut()
              setOpen(false)
              window.location.href = '/generate'
            }}
            className="block w-full px-4 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
