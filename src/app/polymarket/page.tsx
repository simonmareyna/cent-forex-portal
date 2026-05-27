'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'
import { fmtMXN } from '@/lib/forex-utils'
import type { PolymarketMarket } from '@/lib/brokers/polymarket'

interface VirtualBet {
  id: string; market_id: string; market_title: string
  outcome: 'YES' | 'NO'; shares: number; precio_entrada: number
  mxn_apostado: number; status: string; created_at: string
}

const NAV = [
  { path: '/dashboard',     icon: '📊', label: 'Dashboard'  },
  { path: '/mercados',      icon: '🌐', label: 'Mercados'   },
  { path: '/cripto',        icon: '₿',  label: 'Cripto'     },
  { path: '/acciones',      icon: '📈', label: 'Acciones'   },
  { path: '/polymarket',    icon: '🎯', label: 'Polymarket' },
  { path: '/portafolio',    icon: '💼', label: 'Portafolio' },
  { path: '/historial',     icon: '📋', label: 'Historial'  },
  { path: '/configuracion', icon: '⚙️', label: 'Brokers'    },
]

export default function PolymarketPage() {
  const supabase = createClientComponentClient()
  const router = useRouter()
  const [markets, setMarkets] = useState<PolymarketMarket[]>([])
  const [bets, setBets] = useState<VirtualBet[]>([])
  const [loading, setLoading] = useState(true)
  const [saldoMxn, setSaldoMxn] = useState<number | null>(null)
  const [betModal, setBetModal] = useState<PolymarketMarket | null>(null)
  const [betOutcome, setBetOutcome] = useState<'YES' | 'NO'>('YES')
  const [betShares, setBetShares] = useState('')
  const [betMsg, setBetMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [placing, setPlacing] = useState(false)
  const msgTimer = useRef<NodeJS.Timeout>()

  const load = useCallback(async () => {
    setLoading(true)
    const [mkRes, portRes] = await Promise.all([
      fetch('/api/markets/polymarket?limit=20'),
      fetch('/api/portfolio'),
    ])
    if (portRes.status === 401) { router.push('/login'); return }
    const mkData = await mkRes.json()
    const portData = await portRes.json()
    setMarkets(mkData.markets ?? [])
    setSaldoMxn(portData.cuenta?.saldo_mxn ?? null)

    const { data: { session } } = await supabase.auth.getSession()
    if (session) {
      const betsRes = await fetch('/api/polymarket/bet', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      if (betsRes.ok) {
        const bData = await betsRes.json()
        setBets(bData.bets ?? [])
      }
    }
    setLoading(false)
  }, [router, supabase])

  useEffect(() => { load() }, [load])

  const sharesNum = parseFloat(betShares) || 0
  const precio = betModal ? (betOutcome === 'YES' ? betModal.yes_price : betModal.no_price) : 0
  const costMxn = sharesNum * precio * 17.42

  async function placeBet() {
    if (!betModal || sharesNum <= 0) return
    setPlacing(true)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/polymarket/bet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({
        market_id: betModal.id,
        market_title: betModal.question,
        outcome: betOutcome,
        shares: sharesNum,
        precio_entrada: precio,
      }),
    })
    const data = await res.json()
    clearTimeout(msgTimer.current)
    if (res.ok) {
      setBetMsg({ text: `✓ Apuesta colocada: ${sharesNum} shares ${betOutcome}`, ok: true })
      setBetShares('')
      setBetModal(null)
      await load()
    } else {
      setBetMsg({ text: data.error ?? 'Error al colocar apuesta', ok: false })
    }
    msgTimer.current = setTimeout(() => setBetMsg(null), 4000)
    setPlacing(false)
  }

  return (
    <div style={sh.shell}>
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div><div style={sh.brandName}>CENT</div><div style={sh.brandSub}>Multi-Asset</div></div>
        </div>
        {NAV.map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === '/polymarket' ? sh.navActive : {}) }}>
            <span>{n.icon}</span> {n.label}
          </a>
        ))}
        <div style={sh.sideFooter}>
          <div style={{ color: '#8b5cf6' }}>◎ Mercados Reales</div>
          {saldoMxn !== null && <div style={{ color: '#8fa3bd', marginTop: 4 }}>{fmtMXN(saldoMxn)}</div>}
        </div>
      </aside>

      <main style={sh.main}>
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>Polymarket</div>
            <div style={sh.pageSub}>Mercados de predicción — Apuestas con saldo virtual MXN</div>
          </div>
          <div style={{ background: 'rgba(139,92,246,.1)', border: '1px solid rgba(139,92,246,.3)', color: '#8b5cf6', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 700 }}>VIRTUAL</div>
        </div>

        {betMsg && (
          <div style={{ background: betMsg.ok ? 'rgba(16,185,129,.1)' : 'rgba(239,68,68,.1)', border: `1px solid ${betMsg.ok ? 'rgba(16,185,129,.3)' : 'rgba(239,68,68,.3)'}`, borderRadius: 8, padding: '10px 14px', color: betMsg.ok ? '#10b981' : '#ef4444', fontSize: 13 }}>
            {betMsg.text}
          </div>
        )}

        {/* Market grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} style={{ ...sh.card, height: 140, opacity: .4 }} />)
            : markets.map(m => {
              const yesUp = m.yes_price > 0.5
              return (
                <div key={m.id} style={sh.card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div style={{ fontSize: 12, color: '#8b5cf6', fontWeight: 700, textTransform: 'uppercase', letterSpacing: .5 }}>{m.category || 'Prediction'}</div>
                    {m.end_date_iso && (
                      <div style={{ fontSize: 11, color: '#4a6079' }}>
                        Cierra: {new Date(m.end_date_iso).toLocaleDateString('es-MX', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#f0f6ff', marginBottom: 12, lineHeight: 1.4 }}>{m.question}</div>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                    <div style={{ flex: 1, background: 'rgba(16,185,129,.1)', border: '1px solid rgba(16,185,129,.25)', borderRadius: 8, padding: '8px 12px', textAlign: 'center' }}>
                      <div style={{ fontSize: 11, color: '#10b981', fontWeight: 700, marginBottom: 2 }}>YES</div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: '#10b981', fontFamily: 'monospace' }}>{(m.yes_price * 100).toFixed(1)}%</div>
                    </div>
                    <div style={{ flex: 1, background: 'rgba(239,68,68,.08)', border: '1px solid rgba(239,68,68,.2)', borderRadius: 8, padding: '8px 12px', textAlign: 'center' }}>
                      <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 700, marginBottom: 2 }}>NO</div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: '#ef4444', fontFamily: 'monospace' }}>{(m.no_price * 100).toFixed(1)}%</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 11, color: '#4a6079' }}>Vol: ${(m.volume / 1000).toFixed(0)}k USDC</div>
                    <button onClick={() => { setBetModal(m); setBetOutcome('YES'); setBetShares('') }}
                      style={{ background: 'rgba(139,92,246,.15)', border: '1px solid rgba(139,92,246,.35)', color: '#8b5cf6', padding: '6px 14px', borderRadius: 7, fontSize: 12, cursor: 'pointer', fontWeight: 700 }}>
                      Apostar
                    </button>
                  </div>
                </div>
              )
            })
          }
        </div>

        {/* Mis apuestas */}
        {bets.length > 0 && (
          <div style={sh.card}>
            <div style={sh.cardTitle}>Mis Apuestas</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>{['Mercado', 'Outcome', 'Shares', 'Precio entrada', 'MXN apostado', 'Estado'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 10px', fontSize: 11, fontWeight: 700, color: '#4a6079', textTransform: 'uppercase', borderBottom: '1px solid #1c2a3d' }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {bets.map(b => (
                  <tr key={b.id} style={{ borderBottom: '1px solid rgba(28,42,61,.4)' }}>
                    <td style={{ padding: '9px 10px', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.market_title}</td>
                    <td style={{ padding: '9px 10px', fontWeight: 700, color: b.outcome === 'YES' ? '#10b981' : '#ef4444' }}>{b.outcome}</td>
                    <td style={{ padding: '9px 10px', fontFamily: 'monospace' }}>{b.shares.toFixed(2)}</td>
                    <td style={{ padding: '9px 10px', fontFamily: 'monospace' }}>{(b.precio_entrada * 100).toFixed(1)}%</td>
                    <td style={{ padding: '9px 10px', fontFamily: 'monospace' }}>{fmtMXN(b.mxn_apostado)}</td>
                    <td style={{ padding: '9px 10px' }}>
                      <span style={{ background: b.status === 'open' ? 'rgba(16,185,129,.1)' : b.status === 'won' ? 'rgba(16,185,129,.2)' : 'rgba(239,68,68,.1)', color: b.status === 'won' ? '#10b981' : b.status === 'open' ? '#f59e0b' : '#ef4444', padding: '2px 8px', borderRadius: 5, fontSize: 11, fontWeight: 700 }}>
                        {b.status === 'open' ? 'Abierta' : b.status === 'won' ? 'Ganada' : b.status === 'lost' ? 'Perdida' : 'Resuelta'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Bet Modal */}
        {betModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
            <div style={{ background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 14, padding: 28, width: 440, maxWidth: '95vw' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#f0f6ff', marginBottom: 6 }}>Colocar Apuesta</div>
              <div style={{ fontSize: 13, color: '#8fa3bd', marginBottom: 18, lineHeight: 1.5 }}>{betModal.question}</div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                {(['YES', 'NO'] as const).map(o => {
                  const p = o === 'YES' ? betModal.yes_price : betModal.no_price
                  return (
                    <button key={o} onClick={() => setBetOutcome(o)} style={{ flex: 1, padding: '12px 0', borderRadius: 9, border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: 14, background: betOutcome === o ? (o === 'YES' ? '#10b981' : '#ef4444') : '#070c18', color: betOutcome === o ? '#fff' : '#8fa3bd' }}>
                      {o} — {(p * 100).toFixed(1)}%
                    </button>
                  )
                })}
              </div>

              <label style={{ fontSize: 11, color: '#4a6079', display: 'block', marginBottom: 4 }}>Número de shares</label>
              <input type="number" value={betShares} onChange={e => setBetShares(e.target.value)} placeholder="10"
                style={{ width: '100%', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '10px 12px', color: '#f0f6ff', fontSize: 15, outline: 'none', boxSizing: 'border-box', marginBottom: 12 }} />

              {sharesNum > 0 && (
                <div style={{ background: 'rgba(139,92,246,.08)', border: '1px solid rgba(139,92,246,.2)', borderRadius: 8, padding: '10px 12px', marginBottom: 14, fontSize: 13, color: '#8fa3bd' }}>
                  Costo estimado: <span style={{ color: '#8b5cf6', fontWeight: 700 }}>{fmtMXN(costMxn)}</span>
                  {' '}— Ganancia si acierta: <span style={{ color: '#10b981', fontWeight: 700 }}>{fmtMXN(sharesNum * 17.42)}</span>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setBetModal(null)} style={{ flex: 1, padding: '11px 0', borderRadius: 9, border: '1px solid #1c2a3d', cursor: 'pointer', background: 'transparent', color: '#8fa3bd', fontWeight: 700 }}>Cancelar</button>
                <button onClick={placeBet} disabled={placing || sharesNum <= 0}
                  style={{ flex: 2, padding: '11px 0', borderRadius: 9, border: 'none', cursor: 'pointer', background: '#8b5cf6', color: '#fff', fontWeight: 800, opacity: placing || sharesNum <= 0 ? .5 : 1 }}>
                  {placing ? 'Procesando...' : 'Confirmar Apuesta'}
                </button>
              </div>
            </div>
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
