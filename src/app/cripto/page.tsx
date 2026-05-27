'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'
import { fmtMXN, CRYPTO_ASSETS } from '@/lib/forex-utils'
import TradeDebrief, { type DebriefTrade } from '@/components/TradeDebrief'

interface CryptoQuote {
  symbol: string; name: string; price_mxn: number; price_usd: number
  change_pct_24h: number; volume_24h: number
}

const NAV = [
  { path: '/dashboard',     icon: '📊', label: 'Dashboard'  },
  { path: '/aprender',      icon: '🎓', label: 'Aprender'   },
  { path: '/mercados',      icon: '🌐', label: 'Mercados'   },
  { path: '/cripto',        icon: '₿',  label: 'Cripto'     },
  { path: '/acciones',      icon: '📈', label: 'Acciones'   },
  { path: '/polymarket',    icon: '🎯', label: 'Polymarket' },
  { path: '/portafolio',    icon: '💼', label: 'Portafolio' },
  { path: '/historial',     icon: '📋', label: 'Historial'  },
  { path: '/configuracion', icon: '⚙️', label: 'Brokers'    },
]

export default function CriptoPage() {
  const supabase = createClientComponentClient()
  const router = useRouter()
  const [quotes, setQuotes] = useState<CryptoQuote[]>([])
  const [loading, setLoading] = useState(true)
  const [selSym, setSelSym] = useState('BTC')
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [monto, setMonto] = useState('')
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [executing, setExecuting] = useState(false)
  const [debrief, setDebrief] = useState<DebriefTrade | null>(null)
  const [saldoMxn, setSaldoMxn] = useState<number | null>(null)
  const [holdings, setHoldings] = useState<Record<string, number>>({})
  const msgTimer = useRef<NodeJS.Timeout>()

  const load = useCallback(async () => {
    setLoading(true)
    const [quotesRes, portRes] = await Promise.all([
      fetch('/api/markets/crypto'),
      fetch('/api/portfolio'),
    ])
    if (portRes.status === 401) { router.push('/login'); return }
    const qData = await quotesRes.json()
    const pData = await portRes.json()

    setQuotes(qData.quotes ?? [])
    setSaldoMxn(pData.cuenta?.saldo_mxn ?? null)

    // holdings cripto desde asset_holdings
    const { data: hdls } = await supabase
      .from('asset_holdings')
      .select('symbol, cantidad')
      .eq('asset_type', 'crypto')
    if (hdls) {
      const map: Record<string, number> = {}
      hdls.forEach((h: any) => { map[h.symbol] = h.cantidad })
      setHoldings(map)
    }
    setLoading(false)
  }, [router, supabase])

  useEffect(() => {
    load()
    const iv = setInterval(load, 60_000)
    return () => clearInterval(iv)
  }, [load])

  const selQuote = quotes.find(q => q.symbol === selSym)
  const amount = parseFloat(monto) || 0
  const unitsEstimated = selQuote && amount > 0
    ? (side === 'buy' ? amount / selQuote.price_mxn : amount)
    : 0
  const costMxn = selQuote && amount > 0
    ? (side === 'buy' ? amount : amount * selQuote.price_mxn)
    : 0

  async function executeTrade() {
    if (!amount || amount <= 0) return
    setExecuting(true)
    const { data: { session } } = await supabase.auth.getSession()
    const qty = side === 'buy' ? unitsEstimated : amount
    const res = await fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ asset_type: 'crypto', symbol: selSym, side, qty, broker: 'binance' }),
    })
    const data = await res.json()
    clearTimeout(msgTimer.current)
    if (res.ok) {
      setDebrief({
        asset_type: 'crypto',
        symbol: selSym,
        side,
        qty_formatted: (data.filled_qty ?? unitsEstimated).toFixed(6),
        mxn_formatted: side === 'buy' ? fmtMXN(amount) : fmtMXN(costMxn),
      })
      setMonto('')
      await load()
    } else {
      setMsg({ text: data.error ?? 'Error en la orden', ok: false })
    }
    msgTimer.current = setTimeout(() => setMsg(null), 4000)
    setExecuting(false)
  }

  const currentPath = '/cripto'

  return (
    <div style={sh.shell}>
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div><div style={sh.brandName}>CENT</div><div style={sh.brandSub}>Multi-Asset</div></div>
        </div>
        {NAV.map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === currentPath ? sh.navActive : {}) }}>
            <span>{n.icon}</span> {n.label}
          </a>
        ))}
        <div style={sh.sideFooter}>
          <div style={{ color: '#f59e0b', fontSize: 11 }}>◎ Binance Testnet</div>
          {saldoMxn !== null && <div style={{ color: '#8fa3bd', marginTop: 4 }}>Saldo: {fmtMXN(saldoMxn)}</div>}
        </div>
      </aside>

      <main style={sh.main}>
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>Criptomonedas</div>
            <div style={sh.pageSub}>Top 5 — Binance Testnet (Paper Trading)</div>
          </div>
          <div style={{ background: 'rgba(245,158,11,.1)', border: '1px solid rgba(245,158,11,.3)', color: '#f59e0b', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 700 }}>
            PAPER TRADING
          </div>
        </div>

        {/* Crypto Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 14 }}>
          {loading
            ? CRYPTO_ASSETS.map(a => <div key={a.symbol} style={{ ...sh.assetCard, opacity: .4, height: 100 }} />)
            : quotes.map(q => {
              const isUp = q.change_pct_24h >= 0
              const isSel = q.symbol === selSym
              return (
                <button key={q.symbol} onClick={() => setSelSym(q.symbol)} style={{ ...sh.assetCard, ...(isSel ? sh.assetCardActive : {}), textAlign: 'left', cursor: 'pointer', border: isSel ? '1px solid #10b981' : '1px solid #1c2a3d' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#f0f6ff' }}>{CRYPTO_ASSETS.find(c => c.symbol === q.symbol)?.icon ?? q.symbol[0]}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: isUp ? '#10b981' : '#ef4444' }}>{isUp ? '▲' : '▼'} {Math.abs(q.change_pct_24h).toFixed(2)}%</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#8fa3bd', marginBottom: 2 }}>{q.name}</div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: '#f0f6ff', fontFamily: 'monospace' }}>{fmtMXN(q.price_mxn)}</div>
                  <div style={{ fontSize: 11, color: '#4a6079' }}>${q.price_usd.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</div>
                </button>
              )
            })
          }
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 18 }}>
          {/* Holdings table */}
          <div style={sh.card}>
            <div style={sh.cardTitle}>Mis Holdings Cripto</div>
            {Object.keys(holdings).length === 0
              ? <div style={{ color: '#4a6079', fontSize: 13, marginTop: 8 }}>Sin posiciones — ejecuta tu primera operación</div>
              : (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10, fontSize: 13 }}>
                  <thead>
                    <tr>{['Activo', 'Cantidad', 'Valor MXN', '% portafolio'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '6px 10px', fontSize: 11, fontWeight: 700, color: '#4a6079', textTransform: 'uppercase', borderBottom: '1px solid #1c2a3d' }}>{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {Object.entries(holdings).map(([sym, qty]) => {
                      const q = quotes.find(x => x.symbol === sym)
                      const val = q ? qty * q.price_mxn : 0
                      return (
                        <tr key={sym} style={{ borderBottom: '1px solid rgba(28,42,61,.4)' }}>
                          <td style={{ padding: '9px 10px', fontWeight: 700 }}>{sym}</td>
                          <td style={{ padding: '9px 10px', fontFamily: 'monospace' }}>{qty.toFixed(8)}</td>
                          <td style={{ padding: '9px 10px', fontFamily: 'monospace' }}>{fmtMXN(val)}</td>
                          <td style={{ padding: '9px 10px', color: '#8fa3bd' }}>—</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
          </div>

          {/* Trade panel */}
          <div style={sh.card}>
            <div style={sh.cardTitle}>Operar {selSym}</div>
            {selQuote && (
              <div style={{ fontSize: 22, fontWeight: 800, color: '#f0f6ff', fontFamily: 'monospace', marginBottom: 14 }}>
                {fmtMXN(selQuote.price_mxn)}
              </div>
            )}

            <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
              {(['buy', 'sell'] as const).map(s => (
                <button key={s} onClick={() => setSide(s)} style={{ flex: 1, padding: '9px 0', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, background: side === s ? (s === 'buy' ? '#10b981' : '#ef4444') : '#0f1623', color: side === s ? '#fff' : '#4a6079' }}>
                  {s === 'buy' ? 'Comprar' : 'Vender'}
                </button>
              ))}
            </div>

            <div style={{ marginBottom: 10 }}>
              <label style={{ fontSize: 11, color: '#4a6079', display: 'block', marginBottom: 4 }}>
                {side === 'buy' ? 'Monto en MXN' : `Cantidad de ${selSym}`}
              </label>
              <input
                type="number" value={monto} onChange={e => setMonto(e.target.value)}
                placeholder={side === 'buy' ? '500' : '0.001'}
                style={{ width: '100%', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '10px 12px', color: '#f0f6ff', fontSize: 15, outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            {amount > 0 && selQuote && (
              <div style={{ background: 'rgba(16,185,129,.06)', border: '1px solid rgba(16,185,129,.2)', borderRadius: 8, padding: '10px 12px', marginBottom: 14, fontSize: 12, color: '#8fa3bd' }}>
                {side === 'buy'
                  ? <><span style={{ color: '#10b981' }}>Recibirás ~</span> {unitsEstimated.toFixed(8)} {selSym}</>
                  : <><span style={{ color: '#10b981' }}>Recibirás ~</span> {fmtMXN(costMxn)}</>
                }
              </div>
            )}

            {msg && (
              <div style={{ background: msg.ok ? 'rgba(16,185,129,.1)' : 'rgba(239,68,68,.1)', border: `1px solid ${msg.ok ? 'rgba(16,185,129,.3)' : 'rgba(239,68,68,.3)'}`, borderRadius: 8, padding: '8px 12px', marginBottom: 12, color: msg.ok ? '#10b981' : '#ef4444', fontSize: 13 }}>
                {msg.text}
              </div>
            )}

            <button
              onClick={executeTrade} disabled={executing || !amount}
              style={{ width: '100%', padding: '12px 0', borderRadius: 10, border: 'none', cursor: 'pointer', background: side === 'buy' ? '#10b981' : '#ef4444', color: '#fff', fontWeight: 800, fontSize: 14, opacity: executing || !amount ? .5 : 1 }}
            >
              {executing ? 'Procesando...' : `${side === 'buy' ? 'Comprar' : 'Vender'} ${selSym}`}
            </button>

            {saldoMxn !== null && (
              <div style={{ textAlign: 'center', marginTop: 10, fontSize: 12, color: '#4a6079' }}>
                Disponible: {fmtMXN(saldoMxn)}
              </div>
            )}
          </div>
        </div>
      </main>

      {debrief && <TradeDebrief trade={debrief} onClose={() => setDebrief(null)} />}
    </div>
  )
}

const sh: Record<string, React.CSSProperties> = {
  shell:          { display: 'flex', minHeight: '100vh', background: '#070c18', color: '#f0f6ff', fontFamily: 'system-ui, -apple-system, sans-serif' },
  sidebar:        { width: 220, flexShrink: 0, background: '#080d18', borderRight: '1px solid #1c2a3d', display: 'flex', flexDirection: 'column', padding: '0 12px 24px' },
  brand:          { display: 'flex', alignItems: 'center', gap: 10, padding: '22px 10px 24px', borderBottom: '1px solid #1c2a3d', marginBottom: 14 },
  brandIcon:      { width: 36, height: 36, borderRadius: 9, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, color: '#fff', flexShrink: 0 },
  brandName:      { fontWeight: 800, fontSize: 16, color: '#f0f6ff' },
  brandSub:       { fontSize: 10, color: '#4a6079', letterSpacing: 1, textTransform: 'uppercase' },
  navItem:        { display: 'flex', alignItems: 'center', gap: 9, padding: '10px 12px', borderRadius: 8, fontSize: 13.5, color: '#8fa3bd', textDecoration: 'none', marginBottom: 2 },
  navActive:      { background: 'rgba(16,185,129,.12)', color: '#10b981', fontWeight: 600 },
  sideFooter:     { marginTop: 'auto', paddingTop: 16, borderTop: '1px solid #1c2a3d', paddingLeft: 12, fontSize: 11, color: '#4a6079' },
  main:           { flex: 1, overflowY: 'auto', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20 },
  pageHead:       { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  pageTitle:      { fontSize: 21, fontWeight: 800, color: '#f0f6ff' },
  pageSub:        { fontSize: 13, color: '#8fa3bd', marginTop: 3 },
  card:           { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 12, padding: 20 },
  cardTitle:      { fontSize: 14, fontWeight: 700, color: '#f0f6ff', marginBottom: 12 },
  assetCard:      { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 12, padding: '14px 16px', transition: 'border-color .2s' },
  assetCardActive:{ background: 'rgba(16,185,129,.06)' },
}
