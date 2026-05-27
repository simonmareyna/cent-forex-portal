import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, supabaseAdmin } from '@/lib/server-auth'
import { AlpacaBroker } from '@/lib/brokers/alpaca'
import { BinanceBroker } from '@/lib/brokers/binance'
import type { BrokerCredentials } from '@/lib/brokers/types'

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { data } = await supabaseAdmin
    .from('broker_connections')
    .select('broker, environment, is_active, connected_at, last_sync')
    .eq('user_id', auth.user.id)

  return NextResponse.json({ connections: data ?? [] })
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { broker, api_key, api_secret, environment } = await req.json() as {
    broker: 'alpaca' | 'binance' | 'gbm'
    api_key: string
    api_secret: string
    environment: 'paper' | 'live'
  }

  if (!broker || !api_key || !api_secret) {
    return NextResponse.json({ error: 'Faltan parámetros' }, { status: 400 })
  }

  // Validar credenciales con el broker
  const creds: BrokerCredentials = { api_key, api_secret, environment }
  try {
    if (broker === 'alpaca') {
      const alpaca = new AlpacaBroker()
      await alpaca.getPositions(creds)
    } else if (broker === 'binance') {
      const binance = new BinanceBroker()
      await binance.getPositions(creds)
    }
  } catch (err: any) {
    return NextResponse.json(
      { error: `Credenciales inválidas: ${err.message}` },
      { status: 400 }
    )
  }

  await supabaseAdmin.from('broker_connections').upsert({
    user_id:     auth.user.id,
    broker,
    api_key,
    api_secret,
    environment,
    is_active:   true,
    connected_at: new Date().toISOString(),
  }, { onConflict: 'user_id,broker' })

  return NextResponse.json({ success: true, broker, environment })
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { broker } = await req.json() as { broker: string }
  await supabaseAdmin
    .from('broker_connections')
    .update({ is_active: false })
    .eq('user_id', auth.user.id)
    .eq('broker', broker)

  return NextResponse.json({ success: true })
}
