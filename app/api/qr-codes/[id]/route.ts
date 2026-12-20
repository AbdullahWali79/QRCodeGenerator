import { currentUser } from '@/lib/auth/server'
import { sql, parseDesign, type SavedQr } from '@/lib/db'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const notFound = () => Response.json({ error: 'QR code not found.' }, { status: 404 })
const unauthorized = () => Response.json({ error: 'Please sign in first.' }, { status: 401 })

// Every query is scoped to the signed-in user, so one user can never read or change another's codes.

export async function GET(_req: Request, { params }: Ctx) {
  const user = await currentUser()
  if (!user) return unauthorized()
  const { id } = await params
  if (!UUID.test(id)) return notFound()
  const [row] = (await sql`
    SELECT id, name, content, options, created_at, updated_at
    FROM qr_codes WHERE id = ${id} AND user_id = ${user.id}
  `) as SavedQr[]
  return row ? Response.json({ code: row }) : notFound()
}

export async function PUT(req: Request, { params }: Ctx) {
  const user = await currentUser()
  if (!user) return unauthorized()
  const { id } = await params
  if (!UUID.test(id)) return notFound()
  const parsed = parseDesign(await req.json().catch(() => null))
  if ('error' in parsed) return Response.json(parsed, { status: 400 })
  const [row] = (await sql`
    UPDATE qr_codes
    SET name = ${parsed.name}, content = ${JSON.stringify(parsed.content)}::jsonb,
        options = ${JSON.stringify(parsed.options)}::jsonb, updated_at = now()
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING id, name, created_at, updated_at
  `) as SavedQr[]
  return row ? Response.json({ code: row }) : notFound()
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await currentUser()
  if (!user) return unauthorized()
  const { id } = await params
  if (!UUID.test(id)) return notFound()
  const rows = await sql`DELETE FROM qr_codes WHERE id = ${id} AND user_id = ${user.id} RETURNING id`
  return rows.length ? Response.json({ ok: true }) : notFound()
}
