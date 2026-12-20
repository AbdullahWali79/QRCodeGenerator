import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/auth/server'
import MyCodes from './MyCodes'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My QR Codes - Easy QR Code Generator' }

export default async function MyCodesPage() {
  const user = await currentUser()
  if (!user) redirect('/sign-in?next=/my-codes')
  return <MyCodes />
}
