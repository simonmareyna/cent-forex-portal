'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'
import { fmtMXN, US_STOCKS, MX_STOCKS } from '@/lib/forex-utils'
import TradeDebrief, { type DebriefTrade } from '@/components/TradeDebrief'

interface StockQuote {
  symbol: string; name: string; price_mxn: number; price_usd: number
  change_pct_24h: number; volume_24h: number; asset_type: string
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

export default function AccionesPage() {
  const supabase = createClientComponentClient()
  const router = useRouter()
  const [market, setMarket] = useState<'us' | 'mx'>('us')
  const [quotes, setQuotes] = useState<StockQuote[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selSym, setSelSym] = useState('AAPL')
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [monto, setMonto] = useState('')
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [executing, setExecuting] = useState(false)
  const [debrief, setDebrief] = useState<DebriefTrade | null>(null)
  const [saldoMxn, setSaldoMxn] = useState<number | null>(null)
  const [holdings, setHoldings] = useState<Record<string, number>>({})
  const msgTimer = useRef<NodeJS.Timeout>()

  const load = useCallback(async (mkt: 'us' | 'mx' = market) => {
    setLoading(true)
    const [quotesRes, portRes] = await Promise.all([
      fetch(`/api/markets/stocks?market=${mkt}`),
      fetch('/api/portfolio'),
    ])
    if (portRes.status === 401) { router.push('/login'); return }
    const qData = await quotesRes.json()
    const pData = await portRes.json()
    setQuotes(qData.quotes ?? [])
    setSaldoMxn(pData.cuenta?.saldo_mxn ?? null)

    const assetType = mkt === 'us' ? 'stock_us' : 'stock_mx'
    const { data: hdls } = await supabase
      .from('asset_holdings').select('symbol, cantidad').eq('asset_type', assetType)
    if (hdls) {
      const map: Record<string, number> = {}
      hdls.forEach((h: any) => { map[h.symbol] = h.cantidad })
      setHoldings(map)
    }
    setLoading(false)
  }, [market, router, supabase])

  useEffect(() => { load() }, [load])

  function switchMarket(mkt: 'us' | 'mx') {
    setMarket(mkt)
    setSelSym(mkt === 'us' ? 'AAPL' : 'AMXL')
    setQuotes([])
    load(mkt)
  }

  const filtered = quotes.filter(q =>
    !search || q.symbol.toLowerCase().includes(search.toLowerCase()) || q.name.toLowerCase().includes(search.toLowerCase())
  )
  const selQuote = quotes.find(q => q.symbol === selSym)
  const amount = parseFloat(monto) || 0
  const sharesEst = selQuote && amount > 0 ? (side === 'buy' ? amount / selQuote.price_mxn : amount) : 0
  const costMxn = selQuote && amount > 0 ? (side === 'buy' ? amount : amount * selQuote.price_mxn) : 0

  async function executeTrade() {
    if (!amount || !selQuote) return
    setExecuting(true)
    const { data: { session } } = await supabase.auth.getSession()
    const qty = side === 'buy' ? sharesEst : amount
    const assetType = market === 'us' ? 'stock_us' : 'stock_mx'
    const broker = market === 'us' ? 'alpaca' : 'gbm'
    const res = await fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ asset_type: assetType, symbol: selSym, side, qty, broker }),
    })
    const data = await res.json()
    clearTimeout(msgTimer.current)
    if (res.ok) {
      setDebrief({
        asset_type: market === 'us' ? 'stock_us' : 'stock_mx',
        symbol: selSym,
        side,
        qty_formatted: (data.filled_qty ?? sharesEst).toFixed(4),
        mxn_formatted: side === 'buy' ? fmtMXN(amount) : fmtMXN(costMxn),
      })
      setMonto('')
      await load()
    } else {
      setMsg({ text: data.error ?? 'Error en la orden', ok: false })
    }
    msgTimer.current = setTimeout(() => setMsg(null), 5000)
    setExecuting(false)
  }

  return (
    <div style={sh.shell}>
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div><div style={sh.brandName}>CENT</div><div style={sh.brandSub}>Multi-Asset</div></div>
        </div>
        {NAV.map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === '/acciones' ? sh.navActive : {}) }}>
            <span>{n.icon}</span> {n.label}
          </a>
        ))}
        <div style={sh.sideFooter}>
          <div style={{ color: '#f59e0b' }}>◎ Alpaca Paper / GBM Ref</div>
          {saldoMxn !== null && <div style={{ color: '#8fa3bd', marginTop: 4 }}>{fmtMXN(saldoMxn)}</div>}
        </div>
      </aside>

      <main style={sh.main}>
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>Acciones</div>
            <div style={sh.pageSub}>{market === 'us' ? 'NYSE / NASDAQ — Alpaca Paper Trading' : 'BMV / BIVA — Precios de referencia'}</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <div style={{ background: 'rgba(245,158,11,.1)', border: '1px solid rgba(245,158,11,.3)', color: '#f59e0b', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 700 }}>PAPER TRADING</div>
          </div>
        </div>

        {/* Market tabs */}
        <div style={{ display: 'flex', gap: 6 }}>
          {[{ key: 'us', label: '🇺🇸 US Markets' }, { key: 'mx', label: '🇲🇽 México (BMV)' }].map(m => (
            <button key={m.key} onClick={() => switchMarket(m.key as 'us' | 'mx')} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, background: market === m.key ? '#10b981' : '#0f1623', color: market === m.key ? '#fff' : '#8fa3bd' }}>
              {m.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 18 }}>
          {/* Stock list */}
          <div style={sh.card}>
            <input type="text" placeholder="Buscar acción..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '9px 13px', color: '#f0f6ff', fontSize: 13, width: '100%', maxWidth: 280, outline: 'none', marginBottom: 14, boxSizing: 'border-box' }} />
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>{['Símbolo', 'Precio MXN', 'Precio USD', 'Cambio 24h', ''].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '7px 10px', fontSize: 11, fontWeight: 700, color: '#4a6079', textTransform: 'uppercase', borderBottom: '1px solid #1c2a3d' }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}><td colSpan={5} style={{ padding: '11px 10px' }}><div style={{ background: '#1c2a3d', borderRadius: 4, height: 14, width: '80%', opacity: .4 }} /></td></tr>
                  ))
                  : filtered.map(q => {
                    const isUp = q.change_pct_24h >= 0
                    const isSel = q.symbol === selSym
                    return (
                      <tr key={q.symbol} onClick={() => setSelSym(q.symbol)} style={{ borderBottom: '1px solid rgba(28,42,61,.4)', cursor: 'pointer', background: isSel ? 'rgba(16,185,129,.06)' : 'transparent' }}>
                        <td style={{ padding: '10px 10px', fontWeight: 700, fontFamily: 'monospace', color: isSel ? '#10b981' : '#f0f6ff' }}>{q.symbol}</td>
                        <td style={{ padding: '10px 10px', fontFamily: 'monospace', fontWeight: 600 }}>{fmtMXN(q.price_mxn)}</td>
                        <td style={{ padding: '10px 10px', fontFamily: 'monospace', color: '#8fa3bd' }}>${q.price_usd.toFixed(2)}</td>
                        <td style={{ padding: '10px 10px', color: isUp ? '#10b981' : '#ef4444', fontWeight: 600 }}>{isUp ? '▲' : '▼'} {Math.abs(q.change_pct_24h).toFixed(2)}%</td>
                        <td style={{ padding: '10px 10px' }}>
                          <button onClick={() => setSelSym(q.symbol)} style={{ background: 'rgba(16,185,129,.12)', border: '1px solid rgba(16,185,129,.25)', color: '#10b981', padding: '3px 10px', borderRadius: 6, fontSize: 11, cursor: 'pointer', fontWeight: 700 }}>Operar</button>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
            {market === 'mx' && (
              <div style={{ marginTop: 12, fontSize: 11, color: '#4a6079', padding: '8px 10px', background: 'rgba(245,158,11,.06)', borderRadius: 6 }}>
                ⚠️ GBM+ API en trámite — precios de referencia, trading no disponible aún
              </div>
            )}
          </div>

          {/* Trade panel */}
          <div style={sh.card}>
            <div style={sh.cardTitle}>Operar {selSym}</div>
            {selQuote && (
              <div style={{ fontSize: 22, fontWeight: 800, color: '#f0f6ff', fontFamily: 'monospace', marginBottom: 4 }}>{fmtMXN(selQuote.price_mxn)}</div>
            )}
            {selQuote && (
              <div style={{ fontSize: 12, color: selQuote.change_pct_24h >= 0 ? '#10b981' : '#ef4444', marginBottom: 14 }}>
                {selQuote.change_pct_24h >= 0 ? '▲' : '▼'} {Math.abs(selQuote.change_pct_24h).toFixed(2)}%
              </div>
            )}

            <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
              {(['buy', 'sell'] as const).map(s => (
                <button key={s} onClick={() => setSide(s)} style={{ flex: 1, padding: '9px 0', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, background: side === s ? (s === 'buy' ? '#10b981' : '#ef4444') : '#0f1623', color: side === s ? '#fff' : '#4a6079' }}>
                  {s === 'buy' ? 'Comprar' : 'Vender'}
                </button>
              ))}
            </div>

            <label style={{ fontSize: 11, color: '#4a6079', display: 'block', marginBottom: 4 }}>
              {side === 'buy' ? 'Monto en MXN' : 'Número de acciones'}
            </label>
            <input type="number" value={monto} onChange={e => setMonto(e.target.value)}
              placeholder={side === 'buy' ? '1000' : '5'}
              style={{ width: '100%', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '10px 12px', color: '#f0f6ff', fontSize: 15, outline: 'none', marginBottom: 10, boxSizing: 'border-box' }} />

            {amount > 0 && selQuote && (
              <div style={{ background: 'rgba(16,185,129,.06)', border: '1px solid rgba(16,185,129,.2)', borderRadius: 8, padding: '8px 12px', marginBottom: 12, fontSize: 12, color: '#8fa3bd' }}>
                {side === 'buy' ? <>Recibirás ~<span style={{ color: '#10b981' }}>{sharesEst.toFixed(4)} acciones</span></> : <>Recibirás ~<span style={{ color: '#10b981' }}>{fmtMXN(costMxn)}</span></>}
              </div>
            )}

            {msg && (
              <div style={{ background: msg.ok ? 'rgba(16,185,129,.1)' : 'rgba(239,68,68,.1)', border: `1px solid ${msg.ok ? 'rgba(16,185,129,.3)' : 'rgba(239,68,68,.3)'}`, borderRadius: 8, padding: '8px 12px', marginBottom: 12, color: msg.ok ? '#10b981' : '#ef4444', fontSize: 13 }}>
                {msg.text}
              </div>
            )}

            <button onClick={executeTrade} disabled={executing || !amount || market === 'mx'}
              style={{ width: '100%', padding: '12px 0', borderRadius: 10, border: 'none', cursor: 'pointer', background: side === 'buy' ? '#10b981' : '#ef4444', color: '#fff', fontWeight: 800, fontSize: 14, opacity: executing || !amount || market === 'mx' ? .5 : 1 }}>
              {market === 'mx' ? 'GBM+ próximamente' : executing ? 'Procesando...' : `${side === 'buy' ? 'Comprar' : 'Vender'} ${selSym}`}
            </button>

            {saldoMxn !== null && (
              <div style={{ textAlign: 'center', marginTop: 10, fontSize: 12, color: '#4a6079' }}>Disponible: {fmtMXN(saldoMxn)}</div>
            )}
          </div>
        </div>

        {debrief && <TradeDebrief trade={debrief} onClose={() => setDebrief(null)} />}

        {/* Holdings */}
        {Object.keys(holdings).length > 0 && (
          <div style={sh.card}>
            <div style={sh.cardTitle}>Mis Posiciones — Acciones</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>{['Símbolo', 'Cantidad', 'Valor MXN'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 10px', fontSize: 11, fontWeight: 700, color: '#4a6079', textTransform: 'uppercase', borderBottom: '1px solid #1c2a3d' }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {Object.entries(holdings).map(([sym, qty]) => {
                  const q = quotes.find(x => x.symbol === sym)
                  return (
                    <tr key={sym} style={{ borderBottom: '1px solid rgba(28,42,61,.4)' }}>
                      <td style={{ padding: '9px 10px', fontWeight: 700 }}>{sym}</td>
                      <td style={{ padding: '9px 10px', fontFamily: 'monospace' }}>{qty.toFixed(4)}</td>
                      <td style={{ padding: '9px 10px', fontFamily: 'monospace' }}>{q ? fmtMXN(qty * q.price_mxn) : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  )
}

const sh: Record<string, React.CSSProperties> = {
  shell:      { display: 'flex', minHeight: '100vh', background: '#070c18', color: '#f0f6ff', fontFamily: 'system-ui, -apple-system, sans-serif' },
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
  card:       { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 12, padding: 20 },
  cardTitle:  { fontSize: 14, fontWeight: 700, color: '#f0f6ff', marginBottom: 12 },
}
