import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, supabaseAdmin } from '@/lib/server-auth'
import { FALLBACK_RATES, CURRENCIES } from '@/lib/forex-utils'

const FRANKFURTER = 'https://api.frankfurter.app'

async function getLiveRate(from: string): Promise<number> {
  try {
    const res  = await fetch(`${FRANKFURTER}/latest?from=${from}&to=MXN`)
    const data = await res.json()
    return data.rates?.MXN ?? FALLBACK_RATES[from] ?? 0
  } catch {
    return FALLBACK_RATES[from] ?? 0
  }
}

async function ensureForexUser(userId: string, email: string) {
  // ¿Ya existe?
  const { data: existing } = await supabaseAdmin
    .from('forex_users')
    .select('id, tipo')
    .eq('id', userId)
    .single()

  if (existing) return existing

  // Detectar si es usuario CiENTe+
  const { data: portalUser } = await supabaseAdmin
    .from('empresa_portal_users')
    .select('id')
    .eq('email', email)
    .single()

  const tipo = portalUser ? 'ciente_plus' : 'publico'

  await supabaseAdmin.from('forex_users').insert({
    id:     userId,
    email,
    nombre: email.split('@')[0],
    tipo,
  })

  await supabaseAdmin.from('forex_cuentas').insert({
    user_id:       userId,
    saldo_mxn:     10000,
    saldo_inicial: 10000,
  })

  return { id: userId, tipo }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const { user } = auth
  const { tipo, divisa, monto } = await req.json() as {
    tipo:   'compra' | 'venta'
    divisa: string               // ej. "USD"
    monto:  number               // en MXN si compra, en divisa si venta
  }

  if (!tipo || !divisa || !monto || monto <= 0) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 })
  }
  if (!CURRENCIES[divisa] && divisa !== 'USD') {
    return NextResponse.json({ error: 'Divisa no soportada' }, { status: 400 })
  }

  await ensureForexUser(user.id, user.email ?? '')

  // Obtener cuenta actual
  const { data: cuenta, error: cuentaErr } = await supabaseAdmin
    .from('forex_cuentas')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (cuentaErr || !cuenta) {
    return NextResponse.json({ error: 'Cuenta no encontrada' }, { status: 404 })
  }

  const tasa = await getLiveRate(divisa)
  if (!tasa) return NextResponse.json({ error: 'No se pudo obtener la tasa' }, { status: 503 })

  const saldoKey = `saldo_${divisa.toLowerCase()}` as keyof typeof cuenta

  if (tipo === 'compra') {
    // monto = MXN a gastar → recibe divisa extranjera
    if (monto > cuenta.saldo_mxn) {
      return NextResponse.json({ error: 'Saldo MXN insuficiente' }, { status: 400 })
    }
    const cantidadRecibida = monto / tasa
    const nuevoMXN    = cuenta.saldo_mxn - monto
    const nuevaDivisa = ((cuenta[saldoKey] as number) || 0) + cantidadRecibida

    await supabaseAdmin.from('forex_cuentas').update({
      saldo_mxn:      nuevoMXN,
      [saldoKey]:     nuevaDivisa,
      updated_at:     new Date().toISOString(),
    }).eq('user_id', user.id)

    await supabaseAdmin.from('forex_operaciones').insert({
      user_id:           user.id,
      tipo:              'compra',
      divisa_base:       divisa,
      divisa_cotizada:   'MXN',
      cantidad_gastada:  monto,
      cantidad_recibida: cantidadRecibida,
      tasa_usada:        tasa,
      mxn_equivalente:   monto,
    })

    return NextResponse.json({
      success:           true,
      cantidad_recibida: cantidadRecibida,
      tasa:              tasa,
      nuevo_saldo_mxn:   nuevoMXN,
      [`nuevo_saldo_${divisa.toLowerCase()}`]: nuevaDivisa,
    })

  } else {
    // venta: monto = unidades de divisa a vender → recibe MXN
    const saldoDivisa = (cuenta[saldoKey] as number) || 0
    if (monto > saldoDivisa) {
      return NextResponse.json({ error: `Saldo ${divisa} insuficiente` }, { status: 400 })
    }
    const mxnRecibido  = monto * tasa
    const nuevoMXN     = cuenta.saldo_mxn + mxnRecibido
    const nuevaDivisa  = saldoDivisa - monto

    await supabaseAdmin.from('forex_cuentas').update({
      saldo_mxn:  nuevoMXN,
      [saldoKey]: nuevaDivisa,
      updated_at: new Date().toISOString(),
    }).eq('user_id', user.id)

    await supabaseAdmin.from('forex_operaciones').insert({
      user_id:           user.id,
      tipo:              'venta',
      divisa_base:       divisa,
      divisa_cotizada:   'MXN',
      cantidad_gastada:  monto,
      cantidad_recibida: mxnRecibido,
      tasa_usada:        tasa,
      mxn_equivalente:   mxnRecibido,
    })

    return NextResponse.json({
      success:           true,
      cantidad_recibida: mxnRecibido,
      tasa,
      nuevo_saldo_mxn:   nuevoMXN,
      [`nuevo_saldo_${divisa.toLowerCase()}`]: nuevaDivisa,
    })
  }
}
