import { createClient } from '@supabase/supabase-js'
import { loadPublicWork } from '../../../lib/publicWork'

export const dynamic = 'force-dynamic'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

// The home page carousel (C23): pieces whose members gave the dated yes to be
// featured, and that Collective Loft picked (home_features). Empty on
// production until the Terms allow it; see lib/publicWork.js.
export async function GET() {
  try {
    const rows = await loadPublicWork(db, { forHome: true })
    const items = rows.map(({ profileId, ...r }) => r)
    return Response.json({ items }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ items: [] })
  }
}
