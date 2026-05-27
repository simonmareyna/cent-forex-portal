'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { MAIN_PAIRS, PAIR_META, FALLBACK_RATES, fmtMXN, calcTotalMXN, type ForexCuenta, type ForexUser } from '@/lib/forex-utils'
import TradeDebrief, { type DebriefTrade } from '@/components/TradeDebrief'

const TIMEFRAMES = [
  { label: '7D',  days: 7  },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
]

export default function DashboardPage() {
  const supabase = createClientComponentClient()
  const router   = useRouter()

  const [rates,      setRates]      = useState<Record<string, number>>(FALLBACK_RATES)
  const [rateSource, setRateSource] = useState<'live' | 'fallback'>('fallback')
  const [selPair,    setSelPair]    = useState('USD')
  const [tf,         setTf]         = useState(30)
  const [chartData,  setChartData]  = useState<{ date: string; value: number }[]>([])
  const [tradeMode,  setTradeMode]  = useState<'compra' | 'venta'>('compra')
  const [monto,      setMonto]      = useState('')
  const [tradeMsg,   setTradeMsg]   = useState<{ text: string; ok: boolean } | null>(null)
  const [cuenta,     setCuenta]     = useState<ForexCuenta | null>(null)
  const [fxUser,     setFxUser]     = useState<ForexUser | null>(null)
  const [loadingTrade, setLoadingTrade] = useState(false)
  const [debrief, setDebrief] = useState<DebriefTrade | null>(null)
  const tradeMsgTimer = useRef<NodeJS.Timeout>()

  // ── Fetch rates ──
  const fetchRates = useCallback(async () => {
    const res  = await fetch('/api/rates?mode=latest')
    const data = await res.json()
    setRates(data.rates)
    setRateSource(data.source)
  }, [])

  // ── Fetch history ──
  const fetchHistory = useCallback(async (pair: string, days: number) => {
    const res  = await fetch(`/api/rates?mode=history&from=${pair}&days=${days}`)
    const data = await res.json()
    const hist = data.rates as Record<string, { MXN: number }>
    const pts  = Object.entries(hist)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date: date.slice(5), value: v.MXN }))
    setChartData(pts)
  }, [])

  // ── Fetch portfolio ──
  const fetchPortfolio = useCallback(async () => {
    const res  = await fetch('/api/portfolio')
    if (res.status === 401) { router.push('/login'); return }
    const data = await res.json()
    setCuenta(data.cuenta)
    setFxUser(data.forex_user)
  }, [router])

  useEffect(() => {
    fetchRates()
    fetchHistory(selPair, tf)
    fetchPortfolio()
    const iv = setInterval(fetchRates, 60_000)
    return () => clearInterval(iv)
  }, [fetchRates, fetchHistory, fetchPortfolio, selPair, tf])

  // ── Trade ──
  async function executeTrade() {
    const amount = parseFloat(monto)
    if (!amount || amount <= 0) return
    setLoadingTrade(true)

    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/trade', {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${session?.access_token ?? ''}`,
      },
      body: JSON.stringify({ tipo: tradeMode, divisa: selPair, monto: amount }),
    })
    const data = await res.json()

    clearTimeout(tradeMsgTimer.current)
    if (res.ok) {
      setDebrief({
        asset_type: 'forex',
        symbol: selPair,
        side: tradeMode,
        qty_formatted: tradeMode === 'compra'
          ? data.cantidad_recibida.toFixed(6)
          : montoNum.toFixed(6),
        mxn_formatted: tradeMode === 'compra'
          ? fmtMXN(montoNum)
          : fmtMXN(data.cantidad_recibida),
      })
      setMonto('')
      await fetchPortfolio()
    } else {
      setTradeMsg({ text: data.error ?? 'Error en la operación', ok: false })
    }
    tradeMsgTimer.current = setTimeout(() => setTradeMsg(null), 4000)
    setLoadingTrade(false)
  }

  // ── Derived ──
  const rate       = rates[selPair] ?? FALLBACK_RATES[selPair] ?? 0
  const montoNum   = parseFloat(monto) || 0
  const hint       = montoNum > 0 && rate
    ? tradeMode === 'compra'
      ? `≈ ${(montoNum / rate).toFixed(6)} ${selPair}`
      : `≈ ${fmtMXN(montoNum * rate)}`
    : ''

  const totalMXN  = cuenta ? calcTotalMXN(cuenta, rates) : 10000
  const ganancia  = cuenta ? totalMXN - cuenta.saldo_inicial : 0
  const gPct      = cuenta ? ((ganancia / cuenta.saldo_inicial) * 100).toFixed(2) : '0.00'
  const saldoDisp = tradeMode === 'compra'
    ? `${fmtMXN(cuenta?.saldo_mxn ?? 10000)} MXN`
    : `${((cuenta as Record<string, number> | null)?.[`saldo_${selPair.toLowerCase()}`] ?? 0).toFixed(6)} ${selPair}`

  return (
    <div style={sh.shell}>
      {/* ─ Sidebar ─ */}
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div>
            <div style={sh.brandName}>CENT</div>
            <div style={sh.brandSub}>Multi-Asset</div>
          </div>
        </div>
        {[
          { path: '/dashboard',     icon: '📊', label: 'Dashboard'  },
          { path: '/aprender',      icon: '🎓', label: 'Aprender'   },
          { path: '/mercados',      icon: '🌐', label: 'Mercados'   },
          { path: '/cripto',        icon: '₿',  label: 'Cripto'     },
          { path: '/acciones',      icon: '📈', label: 'Acciones'   },
          { path: '/polymarket',    icon: '🎯', label: 'Polymarket' },
          { path: '/portafolio',    icon: '💼', label: 'Portafolio' },
          { path: '/historial',     icon: '📋', label: 'Historial'  },
          { path: '/configuracion', icon: '⚙️', label: 'Brokers'    },
        ].map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === '/dashboard' ? sh.navActive : {}) }}>
            <span>{n.icon}</span> {n.label}
          </a>
        ))}
        <div style={sh.sideFooter}>
          <div style={{ color: rateSource === 'live' ? '#10b981' : '#f59e0b', marginBottom: 3 }}>
            {rateSource === 'live' ? '● Datos en vivo' : '◎ Datos demo'}
          </div>
          {fxUser && (
            <div style={{ marginTop: 6, fontSize: 11 }}>
              {fxUser.tipo === 'ciente_plus'
                ? <span style={{ color: '#10b981' }}>★ CiENTe+</span>
                : <span>Público general</span>}
            </div>
          )}
          <button onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
            style={{ marginTop: 12, fontSize: 11, color: '#4a6079', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ─ Main ─ */}
      <main style={sh.main}>
        {/* Header */}
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>Dashboard</div>
            <div style={sh.pageSub}>Compra y vende divisas con tasas del mercado en tiempo real</div>
          </div>
          <div style={sh.badgeLive}><span style={sh.dot} />Mercado abierto</div>
        </div>

        {/* Rate cards */}
        <div style={sh.grid4}>
          {MAIN_PAIRS.map(p => {
            const r    = rates[p] ?? FALLBACK_RATES[p]
            const meta = PAIR_META[p]
            const seed = p.charCodeAt(0) + p.charCodeAt(1) + new Date().getDate()
            const chg  = (((seed % 11) - 5) * 0.08).toFixed(2)
            const up   = +chg >= 0
            return (
              <div key={p}
                onClick={() => { setSelPair(p); fetchHistory(p, tf) }}
                style={{ ...sh.rateCard, ...(p === selPair ? sh.rateCardSel : {}) }}>
                <div style={{ fontSize: 22, marginBottom: 6 }}>{meta.flag}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#8fa3bd' }}>{p} / MXN</div>
                <div style={{ fontSize: 22, fontWeight: 800, fontFamily: 'monospace', margin: '7px 0 4px' }}>
                  ${r.toFixed(4)}
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: up ? '#10b981' : '#ef4444' }}>
                  {up ? '▲' : '▼'} {Math.abs(+chg)}% hoy
                </div>
                <div style={{ fontSize: 11, color: '#4a6079', marginTop: 4 }}>1 {p} = {r.toFixed(2)} MXN</div>
              </div>
            )
          })}
        </div>

        {/* Chart + Trade */}
        <div style={sh.grid21}>
          {/* Chart */}
          <div style={sh.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>{selPair} / MXN</div>
                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', marginTop: 4 }}>
                  ${rate.toFixed(4)} MXN
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {TIMEFRAMES.map(t => (
                  <button key={t.days}
                    onClick={() => { setTf(t.days); fetchHistory(selPair, t.days) }}
                    style={{ ...sh.tab, ...(tf === t.days ? sh.tabOn : {}) }}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={chartData} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="#1c2a3d" strokeDasharray="0" />
                <XAxis dataKey="date" tick={{ fill: '#4a6079', fontSize: 10 }} tickLine={false} interval="preserveStartEnd" />
                <YAxis domain={['auto', 'auto']} tick={{ fill: '#4a6079', fontSize: 10 }} tickLine={false} orientation="right"
                  tickFormatter={v => `$${v.toFixed(2)}`} />
                <Tooltip
                  contentStyle={{ background: '#161f30', border: '1px solid #1c2a3d', borderRadius: 8 }}
                  labelStyle={{ color: '#8fa3bd', fontSize: 11 }}
                  formatter={(v: number) => [`$${v.toFixed(4)} MXN`, selPair]}
                />
                <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Right: Trade + Portfolio */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Trade panel */}
            <div style={sh.card}>
              <div style={sh.tradeTabs}>
                <button style={{ ...sh.tradeTab, ...(tradeMode === 'compra' ? sh.tradeTabBuy : {}) }}
                  onClick={() => setTradeMode('compra')}>Comprar</button>
                <button style={{ ...sh.tradeTab, ...(tradeMode === 'venta' ? sh.tradeTabSell : {}) }}
                  onClick={() => setTradeMode('venta')}>Vender</button>
              </div>

              <div style={sh.tInfo}><span style={{ color: '#8fa3bd' }}>Par</span>         <strong style={{ fontFamily: 'monospace' }}>{selPair} / MXN</strong></div>
              <div style={sh.tInfo}><span style={{ color: '#8fa3bd' }}>Precio</span>      <strong style={{ color: '#10b981', fontFamily: 'monospace' }}>${rate.toFixed(4)}</strong></div>
              <div style={sh.tInfo}><span style={{ color: '#8fa3bd' }}>Disponible</span>  <strong style={{ fontFamily: 'monospace', fontSize: 12 }}>{saldoDisp}</strong></div>

              <input type="number" min="0.01" step="any" value={monto} onChange={e => setMonto(e.target.value)}
                placeholder={tradeMode === 'compra' ? 'Monto en MXN' : `Monto en ${selPair}`}
                style={sh.tInput} />
              <div style={{ fontSize: 11, color: '#8fa3bd', textAlign: 'right', minHeight: 16, marginBottom: 12 }}>{hint}</div>

              {tradeMsg && (
                <div style={{ ...sh.tradeMsg, background: tradeMsg.ok ? 'rgba(16,185,129,.1)' : 'rgba(239,68,68,.1)', borderColor: tradeMsg.ok ? 'rgba(16,185,129,.3)' : 'rgba(239,68,68,.3)', color: tradeMsg.ok ? '#10b981' : '#ef4444' }}>
                  {tradeMsg.text}
                </div>
              )}

              <button onClick={executeTrade} disabled={loadingTrade || !monto}
                style={{ ...sh.tradeBtn, background: tradeMode === 'compra' ? '#10b981' : '#ef4444', opacity: loadingTrade || !monto ? .6 : 1 }}>
                {loadingTrade ? 'Procesando…' : tradeMode === 'compra' ? `Comprar ${selPair}` : `Vender ${selPair}`}
              </button>
            </div>

            {/* Portfolio mini */}
            <div style={sh.card}>
              <div style={sh.cardTitle}>Mi Portafolio</div>
              <div style={{ fontSize: 26, fontWeight: 800, fontFamily: 'monospace' }}>{fmtMXN(totalMXN)}</div>
              <div style={{ fontSize: 12, color: '#8fa3bd', marginTop: 3 }}>MXN equivalente total</div>
              <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6, color: ganancia >= 0 ? '#10b981' : '#ef4444' }}>
                {ganancia >= 0 ? '+' : ''}{fmtMXN(ganancia)} ({gPct}%)
              </div>
              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 7 }}>
                {(['MXN', 'USD', 'EUR', 'GBP', 'CAD'] as const).filter(c => {
                  const saldo = c === 'MXN' ? cuenta?.saldo_mxn : (cuenta as Record<string, number> | null)?.[`saldo_${c.toLowerCase()}`]
                  return (saldo ?? 0) > 0.0001
                }).map(c => {
                  const saldo   = c === 'MXN' ? (cuenta?.saldo_mxn ?? 10000) : ((cuenta as Record<string, number> | null)?.[`saldo_${c.toLowerCase()}`] ?? 0)
                  const valMXN  = c === 'MXN' ? saldo : saldo * (rates[c] ?? FALLBACK_RATES[c] ?? 0)
                  const pct     = totalMXN > 0 ? ((valMXN / totalMXN) * 100).toFixed(1) : '0'
                  const meta    = PAIR_META[c]
                  return (
                    <div key={c} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '8px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: meta?.bg ?? '#1a2235', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>{meta?.flag}</div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>{c}</div>
                          <div style={{ fontSize: 11, color: '#8fa3bd' }}>{c === 'MXN' ? saldo.toFixed(2) : saldo.toFixed(6)} {c}</div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'monospace' }}>{fmtMXN(valMXN)}</div>
                        <div style={{ fontSize: 11, color: '#8fa3bd' }}>{pct}%</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div style={{ fontSize: 11, color: '#4a6079', textAlign: 'center', padding: '8px 0 4px', borderTop: '1px solid #1c2a3d' }}>
          ⚠️ Plataforma educativa — saldos virtuales, no representan dinero real. Tasas orientativas.
        </div>
      </main>

      {debrief && <TradeDebrief trade={debrief} onClose={() => setDebrief(null)} />}
    </div>
  )
}

// ── Styles ──
const sh: Record<string, React.CSSProperties> = {
  shell:      { display: 'flex', minHeight: '100vh', background: '#070c18' },
  sidebar:    { width: 220, flexShrink: 0, background: '#080d18', borderRight: '1px solid #1c2a3d', display: 'flex', flexDirection: 'column', padding: '0 12px 24px' },
  brand:      { display: 'flex', alignItems: 'center', gap: 10, padding: '22px 10px 24px', borderBottom: '1px solid #1c2a3d', marginBottom: 14 },
  brandIcon:  { width: 36, height: 36, borderRadius: 9, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, color: '#fff', flexShrink: 0 },
  brandName:  { fontWeight: 800, fontSize: 16, color: '#f0f6ff' },
  brandSub:   { fontSize: 10, color: '#4a6079', letterSpacing: 1, textTransform: 'uppercase' },
  navItem:    { display: 'flex', alignItems: 'center', gap: 9, padding: '10px 12px', borderRadius: 8, fontSize: 13.5, color: '#8fa3bd', textDecoration: 'none', marginBottom: 2 },
  navActive:  { background: 'rgba(16,185,129,.12)', color: '#10b981', fontWeight: 600 },
  sideFooter: { marginTop: 'auto', paddingTop: 16, borderTop: '1px solid #1c2a3d', paddingLeft: 12, fontSize: 11, color: '#4a6079' },
  main:       { flex: 1, overflowY: 'auto', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20 },
  pageHead:   { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  pageTitle:  { fontSize: 21, fontWeight: 800, color: '#f0f6ff' },
  pageSub:    { fontSize: 13, color: '#8fa3bd', marginTop: 3 },
  badgeLive:  { background: 'rgba(16,185,129,.12)', color: '#10b981', fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 20, border: '1px solid rgba(16,185,129,.25)', display: 'flex', alignItems: 'center', gap: 6 },
  dot:        { width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block' },
  grid4:      { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 },
  grid21:     { display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 },
  rateCard:   { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 12, padding: '16px 18px', cursor: 'pointer', transition: 'border-color .15s' },
  rateCardSel:{ borderColor: '#10b981', background: 'rgba(16,185,129,.06)' },
  card:       { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 12, padding: 20 },
  cardTitle:  { fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .6, color: '#4a6079', marginBottom: 12 },
  tab:        { padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#4a6079', background: 'none', border: 'none' },
  tabOn:      { background: 'rgba(16,185,129,.14)', color: '#10b981' },
  tradeTabs:  { display: 'flex', marginBottom: 14, border: '1px solid #1c2a3d', borderRadius: 8, overflow: 'hidden' },
  tradeTab:   { flex: 1, padding: 9, textAlign: 'center', fontSize: 13, fontWeight: 700, cursor: 'pointer', color: '#4a6079', background: 'none', border: 'none' },
  tradeTabBuy: { background: 'rgba(16,185,129,.15)', color: '#10b981' },
  tradeTabSell:{ background: 'rgba(239,68,68,.15)', color: '#ef4444' },
  tInfo:      { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, marginBottom: 8 },
  tInput:     { width: '100%', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '11px 14px', fontSize: 16, fontFamily: 'monospace', fontWeight: 600, color: '#f0f6ff', outline: 'none', marginBottom: 4 },
  tradeMsg:   { border: '1px solid', borderRadius: 8, padding: '9px 12px', fontSize: 12, fontWeight: 600, marginBottom: 10 },
  tradeBtn:   { width: '100%', padding: 12, borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer', border: 'none', color: '#fff' },
}
