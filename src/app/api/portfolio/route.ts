import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, supabaseAdmin } from '@/lib/server-auth'
import { FALLBACK_RATES } from '@/lib/forex-utils'

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { user } = auth

  const [cuentaRes, fxUserRes] = await Promise.all([
    supabaseAdmin.from('forex_cuentas').select('*').eq('user_id', user.id).single(),
    supabaseAdmin.from('forex_users').select('*').eq('id', user.id).single(),
  ])

  if (cuentaRes.error || !cuentaRes.data) {
    // Usuario sin cuenta todavía — devuelve cuenta vacía
    return NextResponse.json({
      cuenta: null,
      forex_user: fxUserRes.data ?? null,
    })
  }

  return NextResponse.json({
    cuenta:     cuentaRes.data,
    forex_user: fxUserRes.data ?? null,
    fallback_rates: FALLBACK_RATES,
  })
}
