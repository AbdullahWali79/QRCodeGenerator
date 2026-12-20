import { neon } from '@neondatabase/serverless'

export const sql = neon(process.env.DATABASE_URL!)

export interface SavedQr {
  id: string
  name: string
  content: Record<string, unknown>
  options: Record<string, unknown>
  created_at: string
  updated_at: string
}

/** Largest design we accept (uploaded logos / backgrounds are stored inline). */
export const MAX_DESIGN_BYTES = 3_000_000

/** Validates a save request body; returns an error message or the clean values. */
export function parseDesign(body: unknown): { error: string } | { name: string; content: object; options: object } {
  if (!body || typeof body !== 'object') return { error: 'Invalid request.' }
  const b = body as Record<string, unknown>
  const name = typeof b.name === 'string' ? b.name.trim().slice(0, 80) : ''
  if (!name) return { error: 'Give your QR code a name.' }
  if (!b.content || typeof b.content !== 'object') return { error: 'Missing QR content.' }
  const o = b.options as Record<string, unknown> | undefined
  if (!o || typeof o !== 'object' || typeof o.data !== 'string' || !o.data) return { error: 'Missing QR design.' }
  if (JSON.stringify(b).length > MAX_DESIGN_BYTES) return { error: 'Design is too large (try a smaller logo or background image).' }
  return { name, content: b.content as object, options: o }
}
