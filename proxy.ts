import { auth } from '@/lib/auth/server'

// Only "My QR Codes" needs a signed-in user. API routes check the session themselves and answer 401.
export default auth.middleware({
  loginUrl: '/sign-in?next=/my-codes',
  publicRoutes: ['/', '/generate', '/sign-in', '/api/generate-qr', '/api/qr-codes', '/we-connect-logo.svg', '/icon.svg'],
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
