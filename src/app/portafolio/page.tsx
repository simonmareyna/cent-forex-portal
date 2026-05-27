'use client'
import { useState, useEffect } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'
import { FALLBACK_RATES, PAIR_META, fmtMXN, calcTotalMXN, type ForexCuenta, type ForexUser } from '@/lib/forex-utils'

interface AssetHolding { id: string; asset_type: string; symbol: string; nombre: string | null; cantidad: number; precio_promedio_mxn: number | null; broker: string | null }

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

export default function PortafolioPage() {
  const supabase = createClientComponentClient()
  const router   = useRouter()
  const [cuenta,   setCuenta]   = useState<ForexCuenta | null>(null)
  const [fxUser,   setFxUser]   = useState<ForexUser | null>(null)
  const [rates,    setRates]    = useState<Record<string, number>>(FALLBACK_RATES)
  const [holdings, setHoldings] = useState<AssetHolding[]>([])
  const [cryptoQ,  setCryptoQ]  = useState<Record<string, number>>({})
  const [stockQ,   setStockQ]   = useState<Record<string, number>>({})
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    async function load() {
      const portRes = await fetch('/api/portfolio')
      if (portRes.status === 401) { router.push('/login'); return }
      const [port, rateData] = await Promise.all([portRes.json(), fetch('/api/rates?mode=latest').then(r => r.json())])
      setCuenta(port.cuenta)
      setFxUser(port.forex_user)
      setRates(rateData.rates ?? FALLBACK_RATES)

      const { data: hdls } = await supabase.from('asset_holdings').select('*')
      setHoldings((hdls ?? []) as AssetHolding[])

      // Fetch current prices for crypto holdings
      const cryptoSyms = (hdls ?? []).filter((h: any) => h.asset_type === 'crypto').map((h: any) => h.symbol)
      if (cryptoSyms.length > 0) {
        const cRes = await fetch('/api/markets/crypto')
        const cData = await cRes.json()
        const map: Record<string, number> = {}
        ;(cData.quotes ?? []).forEach((q: any) => { map[q.symbol] = q.price_mxn })
        setCryptoQ(map)
      }
      const stockSyms = (hdls ?? []).filter((h: any) => h.asset_type === 'stock_us').map((h: any) => h.symbol)
      if (stockSyms.length > 0) {
        const sRes = await fetch('/api/markets/stocks?market=us')
        const sData = await sRes.json()
        const map: Record<string, number> = {}
        ;(sData.quotes ?? []).forEach((q: any) => { map[q.symbol] = q.price_mxn })
        setStockQ(map)
      }
      setLoading(false)
    }
    load()
  }, [router, supabase])

  if (loading) return <div style={{ minHeight: '100vh', background: '#070c18', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4a6079' }}>Cargando portafolio…</div>

  const totalMXN = cuenta ? calcTotalMXN(cuenta, rates) : 10000
  const ganancia = cuenta ? totalMXN - cuenta.saldo_inicial : 0
  const gPct     = cuenta ? ((ganancia / cuenta.saldo_inicial) * 100).toFixed(2) : '0.00'

  const positions = (['MXN', 'USD', 'EUR', 'GBP', 'CAD'] as const).map(c => {
    const saldo  = c === 'MXN' ? (cuenta?.saldo_mxn ?? 10000) : ((cuenta as Record<string, number> | null)?.[`saldo_${c.toLowerCase()}`] ?? 0)
    const r      = c === 'MXN' ? 1 : (rates[c] ?? FALLBACK_RATES[c] ?? 0)
    const valMXN = saldo * r
    const pct    = totalMXN > 0 ? (valMXN / totalMXN) * 100 : 0
    return { c, saldo, valMXN, pct, flag: PAIR_META[c]?.flag ?? '💱', bg: PAIR_META[c]?.bg ?? '#0d1623' }
  }).filter(p => p.saldo > 0.0001)

  return (
    <div style={sh.shell}>
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div><div style={sh.brandName}>CENT Forex</div><div style={sh.brandSub}>Portal de Divisas</div></div>
        </div>
        {NAV.map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === '/portafolio' ? sh.navActive : {}) }}>
            <span>{n.icon}</span> {n.label}
          </a>
        ))}
        <div style={sh.sideFooter}>
          {fxUser && (
            <div style={{ color: fxUser.tipo === 'ciente_plus' ? '#10b981' : '#4a6079' }}>
              {fxUser.tipo === 'ciente_plus' ? '★ CiENTe+' : 'Público general'}
            </div>
          )}
          <button onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
            style={{ marginTop: 12, fontSize: 11, color: '#4a6079', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main style={sh.main}>
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>Mi Portafolio</div>
            <div style={sh.pageSub}>Posiciones abiertas y rendimiento total</div>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
          {[
            { label: 'Valor total',       value: fmtMXN(totalMXN), color: '' },
            { label: 'Ganancia / Pérdida',value: `${ganancia >= 0 ? '+' : ''}${fmtMXN(ganancia)}`, color: ganancia >= 0 ? '#10b981' : '#ef4444' },
            { label: 'Rendimiento',       value: `${gPct}%`, color: ganancia >= 0 ? '#10b981' : '#ef4444' },
            { label: 'Posiciones',        value: `${positions.length}`, color: '' },
          ].map(stat => (
            <div key={stat.label} style={sh.card}>
              <div style={sh.cardTitle}>{stat.label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: stat.color || '#f0f6ff' }}>{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Positions */}
        <div style={sh.card}>
          <div style={sh.cardTitle}>Posiciones abiertas</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {positions.map(p => (
              <div key={p.c} style={{ background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 38, height: 38, borderRadius: '50%', background: p.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{p.flag}</div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16 }}>{p.c}</div>
                      <div style={{ fontSize: 12, color: '#8fa3bd' }}>{p.c === 'MXN' ? p.saldo.toFixed(2) : p.saldo.toFixed(6)} {p.c}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: 15 }}>{fmtMXN(p.valMXN)}</div>
                    <div style={{ fontSize: 12, color: '#8fa3bd' }}>{p.pct.toFixed(1)}% del portafolio</div>
                  </div>
                </div>
                {/* Distribution bar */}
                <div style={{ marginTop: 10, height: 4, background: '#1c2a3d', borderRadius: 2 }}>
                  <div style={{ height: 4, width: `${p.pct}%`, background: '#10b981', borderRadius: 2 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Crypto + Stock Holdings */}
        {holdings.filter(h => h.asset_type !== 'forex').length > 0 && (
          <>
            {(['crypto', 'stock_us', 'stock_mx'] as const).map(type => {
              const group = holdings.filter(h => h.asset_type === type)
              if (group.length === 0) return null
              const labels: Record<string, string> = { crypto: '₿ Criptomonedas', stock_us: '🇺🇸 Acciones US', stock_mx: '🇲🇽 Acciones MX' }
              return (
                <div key={type} style={sh.card}>
                  <div style={sh.cardTitle}>{labels[type]}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {group.map(h => {
                      const price = type === 'crypto' ? (cryptoQ[h.symbol] ?? h.precio_promedio_mxn ?? 0) : (stockQ[h.symbol] ?? h.precio_promedio_mxn ?? 0)
                      const valMXN = h.cantidad * price
                      const cost = (h.precio_promedio_mxn ?? price) * h.cantidad
                      const pnl = valMXN - cost
                      return (
                        <div key={h.symbol} style={{ background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 10, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 15 }}>{h.symbol}</div>
                            <div style={{ fontSize: 12, color: '#8fa3bd', marginTop: 2 }}>{h.cantidad.toFixed(type === 'crypto' ? 8 : 4)} unidades</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: 14 }}>{fmtMXN(valMXN)}</div>
                            <div style={{ fontSize: 12, color: pnl >= 0 ? '#10b981' : '#ef4444' }}>{pnl >= 0 ? '+' : ''}{fmtMXN(pnl)}</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </>
        )}

        {cuenta === null && (
          <div style={{ ...sh.card, textAlign: 'center', color: '#8fa3bd', fontSize: 14 }}>
            Sin portafolio todavía. <a href="/dashboard" style={{ color: '#10b981' }}>Empieza operando en el Dashboard.</a>
          </div>
        )}

        <div style={{ fontSize: 11, color: '#4a6079', textAlign: 'center', borderTop: '1px solid #1c2a3d', paddingTop: 8 }}>
          Plataforma multi-activo — Alpaca Paper / Binance Testnet / Polymarket Virtual
        </div>
      </main>
    </div>
  )
}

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
  card:       { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 12, padding: 20 },
  cardTitle:  { fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .6, color: '#4a6079', marginBottom: 10 },
}
