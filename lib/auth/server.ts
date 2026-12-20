import { createNeonAuth } from '@neon/auth/next/server'

export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
})

/** Signed-in user for the current request, or null. */
export async function currentUser() {
  const { data: session } = await auth.getSession()
  return session?.user ?? null
}
