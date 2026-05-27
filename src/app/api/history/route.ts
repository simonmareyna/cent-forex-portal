import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, supabaseAdmin } from '@/lib/server-auth'

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { searchParams } = req.nextUrl
  const page  = parseInt(searchParams.get('page') ?? '1', 10)
  const limit = parseInt(searchParams.get('limit') ?? '20', 10)
  const from  = (page - 1) * limit
  const to    = from + limit - 1

  const assetType = searchParams.get('asset_type')

  let query = supabaseAdmin
    .from('forex_operaciones')
    .select('*', { count: 'exact' })
    .eq('user_id', auth.user.id)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (assetType && assetType !== 'all') {
    query = query.eq('asset_type', assetType)
  }

  const { data, error, count } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ operaciones: data, total: count ?? 0, page, limit })
}
