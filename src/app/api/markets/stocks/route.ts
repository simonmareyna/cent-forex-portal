import { NextRequest, NextResponse } from 'next/server'
import { AlpacaBroker, US_STOCKS_DEFAULT } from '@/lib/brokers/alpaca'
import { GBMBroker, FALLBACK_MX_STOCKS_MXN } from '@/lib/brokers/gbm'
import { requireAuth, supabaseAdmin } from '@/lib/server-auth'

const alpaca = new AlpacaBroker()
const gbm = new GBMBroker()

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const market = searchParams.get('market') ?? 'us'  // 'us' | 'mx'

  if (market === 'mx') {
    const mxSymbols = Object.keys(FALLBACK_MX_STOCKS_MXN)
    const quotes = await gbm.getQuotes(mxSymbols)
    return NextResponse.json({ quotes, broker: 'gbm', note: 'GBM+ API en trámite — precios de referencia' })
  }

  // US stocks — intentar con credenciales del usuario si está autenticado
  let creds: any = undefined
  try {
    const auth = await requireAuth(req)
    if (!auth.errorResponse && auth.user) {
      const { data } = await supabaseAdmin
        .from('broker_connections')
        .select('api_key, api_secret, environment')
        .eq('user_id', auth.user.id)
        .eq('broker', 'alpaca')
        .eq('is_active', true)
        .single()
      if (data?.api_key) creds = data
    }
  } catch {}

  const quotes = await alpaca.getQuotes(US_STOCKS_DEFAULT, creds)
  return NextResponse.json(
    { quotes, broker: 'alpaca', environment: creds?.environment ?? 'fallback' },
    { headers: { 'Cache-Control': 's-maxage=60' } }
  )
}
