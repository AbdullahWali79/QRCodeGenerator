'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { authClient, signInWithGoogle } from '@/lib/auth/client'
import GoogleIcon from '@/components/GoogleIcon'

function safeNext() {
  const n = new URLSearchParams(window.location.search).get('next') || '/my-codes'
  return n.startsWith('/') && !n.startsWith('//') ? n : '/my-codes'
}

export default function SignInPage() {
  const { data: session, isPending } = authClient.useSession()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (session?.user) window.location.replace(safeNext())
  }, [session])

  const go = async () => {
    setBusy(true)
    setError(null)
    const res = await signInWithGoogle(safeNext()).catch(() => ({ error: { message: 'Network error' } }))
    if (res && 'error' in res && res.error) {
      setError('Google sign-in could not start. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-[radial-gradient(ellipse_at_top_left,_#e6f7fe,_transparent_50%),radial-gradient(ellipse_at_bottom_right,_#e0f2fe,_transparent_50%)] bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-3xl border border-white bg-white/90 p-8 text-center shadow-xl shadow-slate-200/60">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/we-connect-logo.svg" alt="We Connect Innovative Solutions" className="mx-auto mb-5 h-24 w-auto" />
        <h1 className="text-xl font-semibold text-slate-800">Save your QR codes</h1>
        <p className="mt-2 text-sm text-slate-500">Sign in with Google to keep all your QR codes in one place and edit them any time.</p>
        <button
          onClick={go}
          disabled={busy || isPending}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-3 font-semibold text-slate-700 shadow-sm transition hover:border-brand-300 hover:shadow-md disabled:opacity-60"
        >
          <GoogleIcon />
          {busy ? 'Opening Google…' : 'Continue with Google'}
        </button>
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        <Link href="/generate" className="mt-5 inline-block text-sm text-slate-500 hover:text-brand-600">
          Continue without an account
        </Link>
      </div>
    </div>
  )
}
