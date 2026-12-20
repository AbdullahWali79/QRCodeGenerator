import { currentUser } from '@/lib/auth/server'
import { sql, parseDesign, type SavedQr } from '@/lib/db'

export const dynamic = 'force-dynamic'

const unauthorized = () => Response.json({ error: 'Please sign in first.' }, { status: 401 })

export async function GET() {
  const user = await currentUser()
  if (!user) return unauthorized()
  const rows = (await sql`
    SELECT id, name, content, options, created_at, updated_at
    FROM qr_codes WHERE user_id = ${user.id}
    ORDER BY updated_at DESC
  `) as SavedQr[]
  return Response.json({ codes: rows })
}

export async function POST(req: Request) {
  const user = await currentUser()
  if (!user) return unauthorized()
  const parsed = parseDesign(await req.json().catch(() => null))
  if ('error' in parsed) return Response.json(parsed, { status: 400 })
  const [row] = (await sql`
    INSERT INTO qr_codes (user_id, name, content, options)
    VALUES (${user.id}, ${parsed.name}, ${JSON.stringify(parsed.content)}::jsonb, ${JSON.stringify(parsed.options)}::jsonb)
    RETURNING id, name, created_at, updated_at
  `) as SavedQr[]
  return Response.json({ code: row }, { status: 201 })
}
