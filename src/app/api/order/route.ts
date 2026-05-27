import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, supabaseAdmin } from '@/lib/server-auth'
import { getBroker } from '@/lib/brokers'
import type { AssetType, BrokerName, OrderSide } from '@/lib/brokers/types'

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { user } = auth
  const { asset_type, symbol, side, qty, broker: brokerName } = await req.json() as {
    asset_type: AssetType
    symbol: string
    side: OrderSide
    qty: number
    broker: BrokerName
  }

  if (!asset_type || !symbol || !side || !qty || qty <= 0) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 })
  }

  // Obtener cuenta MXN del usuario
  const { data: cuenta, error: cuentaErr } = await supabaseAdmin
    .from('forex_cuentas')
    .select('saldo_mxn')
    .eq('user_id', user.id)
    .single()

  if (cuentaErr || !cuenta) {
    return NextResponse.json({ error: 'Cuenta no encontrada' }, { status: 404 })
  }

  // Obtener credenciales del broker
  const { data: brokerConn } = await supabaseAdmin
    .from('broker_connections')
    .select('api_key, api_secret, environment')
    .eq('user_id', user.id)
    .eq('broker', brokerName)
    .eq('is_active', true)
    .single()

  if (!brokerConn?.api_key && brokerName !== 'gbm') {
    return NextResponse.json(
      { error: `Broker ${brokerName} no conectado. Ve a Configuración para agregar tus API keys.` },
      { status: 400 }
    )
  }

  const creds = brokerConn ?? { api_key: '', api_secret: '', environment: 'paper' }

  // Obtener precio actual para estimar costo MXN
  const broker = getBroker(brokerName)
  const quotes = await broker.getQuotes([symbol])
  const quote = quotes[0]
  if (!quote) return NextResponse.json({ error: 'No se pudo obtener precio' }, { status: 503 })

  const estimatedCostMxn = quote.price_mxn * qty

  // Validar saldo para compras
  if (side === 'buy' && estimatedCostMxn > cuenta.saldo_mxn) {
    return NextResponse.json({ error: 'Saldo MXN insuficiente' }, { status: 400 })
  }

  // Para ventas, validar holdings
  if (side === 'sell') {
    const { data: holding } = await supabaseAdmin
      .from('asset_holdings')
      .select('cantidad')
      .eq('user_id', user.id)
      .eq('asset_type', asset_type)
      .eq('symbol', symbol)
      .single()
    if (!holding || holding.cantidad < qty) {
      return NextResponse.json({ error: `No tienes suficiente ${symbol}` }, { status: 400 })
    }
  }

  // Ejecutar orden en el broker
  let result
  try {
    result = await broker.placeOrder({ symbol, side, qty, type: 'market', asset_type }, creds)
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? 'Error al ejecutar orden' }, { status: 502 })
  }

  const totalMxn = result.avg_price_mxn * result.filled_qty

  // Actualizar saldo MXN
  const deltaM = side === 'buy' ? -totalMxn : totalMxn
  await supabaseAdmin
    .from('forex_cuentas')
    .update({ saldo_mxn: cuenta.saldo_mxn + deltaM, updated_at: new Date().toISOString() })
    .eq('user_id', user.id)

  // Actualizar asset_holdings (upsert)
  const { data: existingHolding } = await supabaseAdmin
    .from('asset_holdings')
    .select('cantidad, precio_promedio_mxn')
    .eq('user_id', user.id)
    .eq('asset_type', asset_type)
    .eq('symbol', symbol)
    .single()

  const currentQty = existingHolding?.cantidad ?? 0
  const currentAvg = existingHolding?.precio_promedio_mxn ?? result.avg_price_mxn

  let newQty: number
  let newAvg: number
  if (side === 'buy') {
    newQty = currentQty + result.filled_qty
    newAvg = (currentQty * currentAvg + result.filled_qty * result.avg_price_mxn) / newQty
  } else {
    newQty = currentQty - result.filled_qty
    newAvg = currentAvg
  }

  if (newQty > 0) {
    await supabaseAdmin.from('asset_holdings').upsert({
      user_id: user.id,
      asset_type,
      symbol,
      cantidad: newQty,
      precio_promedio_mxn: newAvg,
      broker: brokerName,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,asset_type,symbol' })
  } else {
    await supabaseAdmin
      .from('asset_holdings')
      .delete()
      .eq('user_id', user.id)
      .eq('asset_type', asset_type)
      .eq('symbol', symbol)
  }

  // Registrar en forex_operaciones
  await supabaseAdmin.from('forex_operaciones').insert({
    user_id:           user.id,
    tipo:              side === 'buy' ? 'compra' : 'venta',
    divisa_base:       symbol,
    divisa_cotizada:   'MXN',
    cantidad_gastada:  side === 'buy' ? totalMxn : result.filled_qty,
    cantidad_recibida: side === 'buy' ? result.filled_qty : totalMxn,
    tasa_usada:        result.avg_price_mxn,
    mxn_equivalente:   totalMxn,
    asset_type,
    symbol,
    broker:            brokerName,
    order_id:          result.order_id,
    status:            result.status,
  })

  return NextResponse.json({
    success: true,
    order_id: result.order_id,
    status: result.status,
    filled_qty: result.filled_qty,
    avg_price_mxn: result.avg_price_mxn,
    total_mxn: totalMxn,
    nuevo_saldo_mxn: cuenta.saldo_mxn + deltaM,
  })
}
