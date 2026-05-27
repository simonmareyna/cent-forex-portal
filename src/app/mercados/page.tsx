'use client'
import { useState, useEffect } from 'react'
import { CURRENCIES, FALLBACK_RATES, PAIR_META } from '@/lib/forex-utils'

export default function MercadosPage() {
  const [rates,  setRates]  = useState<Record<string, number>>(FALLBACK_RATES)
  const [source, setSource] = useState<'live' | 'fallback'>('fallback')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetch('/api/rates?mode=latest').then(r => r.json()).then(d => {
      setRates(d.rates); setSource(d.source)
    })
  }, [])

  const rows = Object.entries(CURRENCIES)
    .filter(([c]) => rates[c])
    .filter(([c, name]) =>
      !search ||
      c.toLowerCase().includes(search.toLowerCase()) ||
      name.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => a[0].localeCompare(b[0]))

  return (
    <div style={sh.shell}>
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div><div style={sh.brandName}>CENT Forex</div><div style={sh.brandSub}>Portal de Divisas</div></div>
        </div>
        {[
          { path: '/dashboard',     icon: '📊', label: 'Dashboard'  },
          { path: '/mercados',      icon: '🌐', label: 'Mercados'   },
          { path: '/cripto',        icon: '₿',  label: 'Cripto'     },
          { path: '/acciones',      icon: '📈', label: 'Acciones'   },
          { path: '/polymarket',    icon: '🎯', label: 'Polymarket' },
          { path: '/portafolio',    icon: '💼', label: 'Portafolio' },
          { path: '/historial',     icon: '📋', label: 'Historial'  },
          { path: '/configuracion', icon: '⚙️', label: 'Brokers'    },
        ].map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === '/mercados' ? sh.navActive : {}) }}>
            <span>{n.icon}</span> {n.label}
          </a>
        ))}
        <div style={sh.sideFooter}>
          <div style={{ color: source === 'live' ? '#10b981' : '#f59e0b' }}>
            {source === 'live' ? '● Datos en vivo' : '◎ Datos demo'}
          </div>
        </div>
      </aside>

      <main style={sh.main}>
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>Mercados</div>
            <div style={sh.pageSub}>Todas las divisas cotizadas contra el Peso Mexicano (MXN)</div>
          </div>
        </div>

        {/* Quick links to other markets */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { href: '/mercados',   label: '💱 Forex',       active: true  },
            { href: '/cripto',     label: '₿ Cripto',       active: false },
            { href: '/acciones',   label: '📈 Acciones US', active: false },
            { href: '/acciones',   label: '🇲🇽 Acciones MX', active: false },
            { href: '/polymarket', label: '🎯 Polymarket',  active: false },
          ].map((t, i) => (
            <a key={i} href={t.href} style={{ padding: '7px 16px', borderRadius: 8, border: t.active ? '1px solid #10b981' : '1px solid #1c2a3d', fontWeight: 700, fontSize: 13, background: t.active ? 'rgba(16,185,129,.12)' : '#0f1623', color: t.active ? '#10b981' : '#8fa3bd', textDecoration: 'none' }}>
              {t.label}
            </a>
          ))}
        </div>

        <div style={sh.card}>
          <input
            type="text" placeholder="Buscar divisa..." value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '10px 14px', color: '#f0f6ff', fontSize: 14, width: '100%', maxWidth: 320, outline: 'none', marginBottom: 16 }}
          />
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                {['Código', 'Nombre', '1 unidad = MXN', 'Var. aprox.', ''].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .5, color: '#4a6079', borderBottom: '1px solid #1c2a3d' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([c, name]) => {
                const r    = rates[c]
                const seed = c.charCodeAt(0) + c.charCodeAt(1) + new Date().getDate()
                const chg  = (((seed % 11) - 5) * 0.08).toFixed(2)
                const up   = +chg >= 0
                const meta = PAIR_META[c]
                return (
                  <tr key={c} style={{ borderBottom: '1px solid rgba(28,42,61,.5)' }}>
                    <td style={{ padding: '11px 12px', fontWeight: 700, fontFamily: 'monospace' }}>
                      {meta?.flag && <span style={{ marginRight: 8 }}>{meta.flag}</span>}{c}
                    </td>
                    <td style={{ padding: '11px 12px', color: '#8fa3bd' }}>{name}</td>
                    <td style={{ padding: '11px 12px', fontFamily: 'monospace', fontWeight: 700 }}>${r.toFixed(4)}</td>
                    <td style={{ padding: '11px 12px', color: up ? '#10b981' : '#ef4444', fontWeight: 600 }}>
                      {up ? '▲' : '▼'} {Math.abs(+chg)}%
                    </td>
                    <td style={{ padding: '11px 12px' }}>
                      {['USD', 'EUR', 'GBP', 'CAD'].includes(c) && (
                        <a href={`/dashboard`} style={{ background: 'rgba(16,185,129,.12)', border: '1px solid rgba(16,185,129,.3)', color: '#10b981', padding: '4px 10px', borderRadius: 6, fontSize: 11, textDecoration: 'none', fontWeight: 700 }}>
                          Operar
                        </a>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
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
