'use client'
import { useState, useEffect, useCallback } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'

interface BrokerConnection {
  broker: string
  environment: 'paper' | 'live'
  is_active: boolean
  connected_at: string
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

const BROKERS: Array<{
  key: string; name: string; icon: string; desc: string
  docsUrl: string; sandboxUrl: string; status: 'available' | 'pending'
  envLabel: { paper: string; live: string }
}> = [
  {
    key: 'alpaca', name: 'Alpaca', icon: '🦙',
    desc: 'Acciones US (NYSE / NASDAQ). Paper trading incluido.',
    docsUrl: 'https://alpaca.markets/docs/trading/',
    sandboxUrl: 'https://app.alpaca.markets/paper-account',
    status: 'available',
    envLabel: { paper: 'Paper Trading', live: 'Live Trading' },
  },
  {
    key: 'binance', name: 'Binance', icon: '🔶',
    desc: 'Criptomonedas — BTC, ETH, SOL, BNB, XRP. Testnet disponible.',
    docsUrl: 'https://binance-docs.github.io/apidocs/spot/en/',
    sandboxUrl: 'https://testnet.binance.vision/',
    status: 'available',
    envLabel: { paper: 'Testnet', live: 'Live Trading' },
  },
  {
    key: 'gbm', name: 'GBM+', icon: '🇲🇽',
    desc: 'Acciones mexicanas (BMV / BIVA). API en trámite.',
    docsUrl: 'https://gbm.com.mx',
    sandboxUrl: '',
    status: 'pending',
    envLabel: { paper: 'Sandbox', live: 'Live Trading' },
  },
]

export default function ConfiguracionPage() {
  const supabase = createClientComponentClient()
  const router = useRouter()
  const [connections, setConnections] = useState<BrokerConnection[]>([])
  const [forms, setForms] = useState<Record<string, { api_key: string; api_secret: string; environment: 'paper' | 'live' }>>({})
  const [saving, setSaving] = useState<Record<string, boolean>>({})
  const [msgs, setMsgs] = useState<Record<string, { text: string; ok: boolean }>>({})

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { router.push('/login'); return }
    const res = await fetch('/api/broker-connect', {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    if (res.ok) {
      const data = await res.json()
      setConnections(data.connections ?? [])
    }
  }, [supabase, router])

  useEffect(() => {
    load()
    const init: Record<string, any> = {}
    BROKERS.forEach(b => { init[b.key] = { api_key: '', api_secret: '', environment: 'paper' } })
    setForms(init)
  }, [load])

  function getConn(broker: string) {
    return connections.find(c => c.broker === broker && c.is_active)
  }

  function setField(broker: string, field: string, value: string) {
    setForms(prev => ({ ...prev, [broker]: { ...prev[broker], [field]: value } }))
  }

  async function connect(broker: string) {
    const form = forms[broker]
    if (!form?.api_key || !form?.api_secret) return
    setSaving(prev => ({ ...prev, [broker]: true }))
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/broker-connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ broker, ...form }),
    })
    const data = await res.json()
    setSaving(prev => ({ ...prev, [broker]: false }))
    setMsgs(prev => ({ ...prev, [broker]: { text: res.ok ? `✓ ${broker} conectado correctamente` : data.error ?? 'Error', ok: res.ok } }))
    if (res.ok) {
      setForms(prev => ({ ...prev, [broker]: { api_key: '', api_secret: '', environment: 'paper' } }))
      await load()
    }
    setTimeout(() => setMsgs(prev => { const n = { ...prev }; delete n[broker]; return n }), 5000)
  }

  async function disconnect(broker: string) {
    const { data: { session } } = await supabase.auth.getSession()
    await fetch('/api/broker-connect', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ broker }),
    })
    await load()
  }

  return (
    <div style={sh.shell}>
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div><div style={sh.brandName}>CENT</div><div style={sh.brandSub}>Multi-Asset</div></div>
        </div>
        {NAV.map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === '/configuracion' ? sh.navActive : {}) }}>
            <span>{n.icon}</span> {n.label}
          </a>
        ))}
      </aside>

      <main style={sh.main}>
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>Configuración de Brokers</div>
            <div style={sh.pageSub}>Conecta tus API keys para operar con dinero real o en paper trading</div>
          </div>
        </div>

        <div style={{ background: 'rgba(245,158,11,.07)', border: '1px solid rgba(245,158,11,.25)', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: '#f59e0b' }}>
          ⚠️ Las API keys se almacenan en Supabase. En producción se recomienda cifrado adicional (KMS/Vault). Nunca compartas tus keys con nadie.
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {BROKERS.map(broker => {
            const conn = getConn(broker.key)
            const form = forms[broker.key] ?? { api_key: '', api_secret: '', environment: 'paper' }
            const msg = msgs[broker.key]
            const isSaving = saving[broker.key]

            return (
              <div key={broker.key} style={sh.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ fontSize: 28 }}>{broker.icon}</div>
                    <div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: '#f0f6ff' }}>{broker.name}</div>
                      <div style={{ fontSize: 13, color: '#8fa3bd', marginTop: 2 }}>{broker.desc}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {broker.status === 'pending' && (
                      <span style={{ background: 'rgba(245,158,11,.1)', color: '#f59e0b', border: '1px solid rgba(245,158,11,.3)', borderRadius: 6, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>EN TRÁMITE</span>
                    )}
                    {conn
                      ? <span style={{ background: 'rgba(16,185,129,.1)', color: '#10b981', border: '1px solid rgba(16,185,129,.3)', borderRadius: 6, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>● CONECTADO</span>
                      : <span style={{ background: 'rgba(100,116,139,.1)', color: '#64748b', border: '1px solid rgba(100,116,139,.3)', borderRadius: 6, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>SIN CONECTAR</span>
                    }
                  </div>
                </div>

                {conn && (
                  <div style={{ background: 'rgba(16,185,129,.06)', border: '1px solid rgba(16,185,129,.15)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 13 }}>
                    <span style={{ color: '#10b981', fontWeight: 700 }}>{broker.envLabel[conn.environment]}</span>
                    <span style={{ color: '#4a6079', marginLeft: 10 }}>Conectado: {new Date(conn.connected_at).toLocaleDateString('es-MX')}</span>
                    <button onClick={() => disconnect(broker.key)} style={{ marginLeft: 14, background: 'rgba(239,68,68,.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,.25)', borderRadius: 5, padding: '2px 10px', fontSize: 11, cursor: 'pointer', fontWeight: 700 }}>Desconectar</button>
                  </div>
                )}

                {broker.status !== 'pending' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, color: '#4a6079', display: 'block', marginBottom: 4 }}>API Key</label>
                      <input type="password" value={form.api_key} onChange={e => setField(broker.key, 'api_key', e.target.value)}
                        placeholder={conn ? '••••••••••••' : 'Pega tu API Key'}
                        style={{ width: '100%', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '9px 12px', color: '#f0f6ff', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: '#4a6079', display: 'block', marginBottom: 4 }}>API Secret</label>
                      <input type="password" value={form.api_secret} onChange={e => setField(broker.key, 'api_secret', e.target.value)}
                        placeholder={conn ? '••••••••••••' : 'Pega tu API Secret'}
                        style={{ width: '100%', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '9px 12px', color: '#f0f6ff', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: '#4a6079', display: 'block', marginBottom: 4 }}>Entorno</label>
                      <select value={form.environment} onChange={e => setField(broker.key, 'environment', e.target.value)}
                        style={{ width: '100%', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '9px 12px', color: '#f0f6ff', fontSize: 13, outline: 'none' }}>
                        <option value="paper">{broker.envLabel.paper}</option>
                        <option value="live">{broker.envLabel.live}</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                      <button onClick={() => connect(broker.key)} disabled={isSaving || !form.api_key || !form.api_secret}
                        style={{ flex: 1, padding: '9px 0', borderRadius: 8, border: 'none', cursor: 'pointer', background: '#10b981', color: '#fff', fontWeight: 700, fontSize: 13, opacity: isSaving || !form.api_key ? .5 : 1 }}>
                        {isSaving ? 'Conectando...' : conn ? 'Actualizar' : 'Conectar'}
                      </button>
                      {broker.sandboxUrl && (
                        <a href={broker.sandboxUrl} target="_blank" rel="noreferrer"
                          style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #1c2a3d', color: '#8fa3bd', textDecoration: 'none', fontSize: 12, fontWeight: 600 }}>
                          Obtener Keys
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {msg && (
                  <div style={{ background: msg.ok ? 'rgba(16,185,129,.08)' : 'rgba(239,68,68,.08)', border: `1px solid ${msg.ok ? 'rgba(16,185,129,.25)' : 'rgba(239,68,68,.25)'}`, borderRadius: 8, padding: '8px 12px', marginTop: 12, color: msg.ok ? '#10b981' : '#ef4444', fontSize: 13 }}>
                    {msg.text}
                  </div>
                )}
              </div>
            )
          })}
        </div>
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
  main:       { flex: 1, overflowY: 'auto', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20 },
  pageHead:   { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  pageTitle:  { fontSize: 21, fontWeight: 800, color: '#f0f6ff' },
  pageSub:    { fontSize: 13, color: '#8fa3bd', marginTop: 3 },
  card:       { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 12, padding: 22 },
}
