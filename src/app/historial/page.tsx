'use client'
import { useState, useEffect } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type { ForexOperacion } from '@/lib/forex-utils'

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

const ASSET_FILTERS = [
  { key: 'all',       label: 'Todos'    },
  { key: 'forex',     label: 'Forex'    },
  { key: 'crypto',    label: 'Cripto'   },
  { key: 'stock_us',  label: 'Acciones US' },
  { key: 'stock_mx',  label: 'Acciones MX' },
  { key: 'polymarket',label: 'Polymarket' },
]

export default function HistorialPage() {
  const supabase  = createClientComponentClient()
  const router    = useRouter()
  const [ops,       setOps]       = useState<ForexOperacion[]>([])
  const [total,     setTotal]     = useState(0)
  const [page,      setPage]      = useState(1)
  const [loading,   setLoading]   = useState(true)
  const [assetType, setAssetType] = useState('all')
  const LIMIT = 20

  async function loadPage(p: number, at: string = assetType) {
    setLoading(true)
    const { data: { session } } = await supabase.auth.getSession()
    const params = new URLSearchParams({ page: p.toString(), limit: LIMIT.toString() })
    if (at !== 'all') params.set('asset_type', at)
    const res = await fetch(`/api/history?${params}`, {
      headers: { 'Authorization': `Bearer ${session?.access_token ?? ''}` },
    })
    if (res.status === 401) { router.push('/login'); return }
    const data = await res.json()
    setOps(data.operaciones ?? [])
    setTotal(data.total ?? 0)
    setPage(p)
    setLoading(false)
  }

  useEffect(() => { loadPage(1) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function changeFilter(at: string) {
    setAssetType(at)
    loadPage(1, at)
  }

  const totalPages = Math.ceil(total / LIMIT)
  const totalCompras = ops.filter(o => o.tipo === 'compra').length
  const totalVentas  = ops.filter(o => o.tipo === 'venta').length

  return (
    <div style={sh.shell}>
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div><div style={sh.brandName}>CENT Forex</div><div style={sh.brandSub}>Portal de Divisas</div></div>
        </div>
        {NAV.map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === '/historial' ? sh.navActive : {}) }}>
            <span>{n.icon}</span> {n.label}
          </a>
        ))}
        <div style={sh.sideFooter}>
          <button onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
            style={{ fontSize: 11, color: '#4a6079', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main style={sh.main}>
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>Historial de operaciones</div>
            <div style={sh.pageSub}>{total} operaciones · {totalCompras} compras · {totalVentas} ventas</div>
          </div>
        </div>

        {/* Asset type filter */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {ASSET_FILTERS.map(f => (
            <button key={f.key} onClick={() => changeFilter(f.key)}
              style={{ padding: '6px 14px', borderRadius: 7, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 12, background: assetType === f.key ? '#10b981' : '#0f1623', color: assetType === f.key ? '#fff' : '#8fa3bd' }}>
              {f.label}
            </button>
          ))}
        </div>

        <div style={sh.card}>
          {loading ? (
            <div style={{ textAlign: 'center', color: '#4a6079', padding: 32 }}>Cargando historial…</div>
          ) : ops.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#8fa3bd', padding: 32 }}>
              Sin operaciones todavía.{' '}
              <a href="/dashboard" style={{ color: '#10b981' }}>Empieza operando en el Dashboard.</a>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>
                  {['Fecha', 'Tipo', 'Activo', 'Par', 'Recibido', 'Equiv. MXN'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .5, color: '#4a6079', borderBottom: '1px solid #1c2a3d' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ops.map(op => {
                  const date     = format(new Date(op.created_at), 'd MMM yyyy HH:mm', { locale: es })
                  const isCompra = op.tipo === 'compra'
                  const recibido = isCompra
                    ? `${op.cantidad_recibida.toFixed(6)} ${op.divisa_base}`
                    : `$${op.cantidad_recibida.toFixed(2)} MXN`
                  return (
                    <tr key={op.id} style={{ borderBottom: '1px solid rgba(28,42,61,.5)' }}>
                      <td style={{ padding: '11px 12px', color: '#8fa3bd' }}>{date}</td>
                      <td style={{ padding: '11px 12px' }}>
                        <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 4, background: isCompra ? 'rgba(16,185,129,.15)' : 'rgba(239,68,68,.15)', color: isCompra ? '#10b981' : '#ef4444' }}>
                          {isCompra ? 'COMPRA' : 'VENTA'}
                        </span>
                      </td>
                      <td style={{ padding: '11px 12px', fontSize: 11 }}>
                        <span style={{ background: 'rgba(74,96,121,.2)', color: '#8fa3bd', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>
                          {(op as any).asset_type ?? 'forex'}
                        </span>
                      </td>
                      <td style={{ padding: '11px 12px', fontFamily: 'monospace', fontWeight: 700 }}>{op.divisa_base}/{op.divisa_cotizada}</td>
                      <td style={{ padding: '11px 12px', fontFamily: 'monospace' }}>{recibido}</td>
                      <td style={{ padding: '11px 12px', fontFamily: 'monospace', fontWeight: 700, color: isCompra ? '#ef4444' : '#10b981' }}>
                        {isCompra ? '-' : '+'}${op.mxn_equivalente.toFixed(2)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}

          {totalPages > 1 && (
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20 }}>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => loadPage(p)}
                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #1c2a3d', background: p === page ? 'rgba(16,185,129,.15)' : 'none', color: p === page ? '#10b981' : '#8fa3bd', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}>
                  {p}
                </button>
              ))}
            </div>
          )}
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
}
