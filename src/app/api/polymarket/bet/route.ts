import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, supabaseAdmin } from '@/lib/server-auth'

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { data } = await supabaseAdmin
    .from('polymarket_virtual')
    .select('*')
    .eq('user_id', auth.user.id)
    .order('created_at', { ascending: false })

  return NextResponse.json({ bets: data ?? [] })
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { market_id, market_title, outcome, shares, precio_entrada } = await req.json() as {
    market_id: string
    market_title: string
    outcome: 'YES' | 'NO'
    shares: number
    precio_entrada: number
  }

  if (!market_id || !outcome || !shares || shares <= 0 || precio_entrada <= 0 || precio_entrada >= 1) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 })
  }

  const USD_MXN_FALLBACK = 17.42
  const mxn_apostado = shares * precio_entrada * USD_MXN_FALLBACK

  // Verificar saldo MXN
  const { data: cuenta } = await supabaseAdmin
    .from('forex_cuentas')
    .select('saldo_mxn')
    .eq('user_id', auth.user.id)
    .single()

  if (!cuenta || mxn_apostado > cuenta.saldo_mxn) {
    return NextResponse.json({ error: 'Saldo MXN insuficiente' }, { status: 400 })
  }

  // Insertar apuesta virtual
  const { data: bet, error } = await supabaseAdmin
    .from('polymarket_virtual')
    .insert({
      user_id: auth.user.id,
      market_id,
      market_title,
      outcome,
      shares,
      precio_entrada,
      mxn_apostado,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: 'Error al guardar apuesta' }, { status: 500 })

  // Descontar MXN apostado
  await supabaseAdmin
    .from('forex_cuentas')
    .update({ saldo_mxn: cuenta.saldo_mxn - mxn_apostado, updated_at: new Date().toISOString() })
    .eq('user_id', auth.user.id)

  return NextResponse.json({
    success: true,
    bet,
    nuevo_saldo_mxn: cuenta.saldo_mxn - mxn_apostado,
  })
}
