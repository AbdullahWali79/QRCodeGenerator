'use client'

import { createAuthClient } from '@neon/auth/next'

export const authClient = createAuthClient()

/** Start Google sign-in and come back to `next` (a path on this site). */
export function signInWithGoogle(next = '/generate') {
  const path = next.startsWith('/') && !next.startsWith('//') ? next : '/generate'
  return authClient.signIn.social({ provider: 'google', callbackURL: window.location.origin + path })
}
