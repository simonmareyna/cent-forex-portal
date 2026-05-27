'use client'
import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import Link from 'next/link'

export default function LoginPage() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const supabase     = createClientComponentClient()

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError('Credenciales incorrectas. Verifica tu email y contraseña.')
    } else {
      const next = searchParams.get('next') ?? '/dashboard'
      router.push(next)
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>
          <div style={s.logoIcon}>C+</div>
          <div>
            <div style={s.logoName}>CENT Forex</div>
            <div style={s.logoSub}>Portal de Divisas</div>
          </div>
        </div>

        <h1 style={s.title}>Iniciar sesión</h1>
        <p style={s.sub}>
          Usa tus credenciales CiENTe+ o las de este portal
        </p>

        {error && <div style={s.errorBox}>{error}</div>}

        <form onSubmit={handleLogin} style={s.form}>
          <label style={s.label}>Email</label>
          <input
            type="email" required style={s.input}
            value={email} onChange={e => setEmail(e.target.value)}
            placeholder="tu@email.com"
          />
          <label style={s.label}>Contraseña</label>
          <input
            type="password" required style={s.input}
            value={password} onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <button type="submit" disabled={loading} style={{ ...s.btn, opacity: loading ? .6 : 1 }}>
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p style={s.footer}>
          ¿No tienes cuenta?{' '}
          <Link href="/registro" style={{ color: '#10b981' }}>Crear cuenta gratis</Link>
        </p>
        <p style={{ ...s.footer, marginTop: 8 }}>
          <Link href="/" style={{ color: '#4a6079', fontSize: 12 }}>← Volver al inicio</Link>
        </p>
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  page:     { minHeight: '100vh', background: '#070c18', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card:     { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 16, padding: '36px 32px', width: '100%', maxWidth: 400 },
  logo:     { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 },
  logoIcon: { width: 38, height: 38, borderRadius: 9, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, color: '#fff' },
  logoName: { fontWeight: 800, fontSize: 16, color: '#f0f6ff' },
  logoSub:  { fontSize: 10, color: '#4a6079', letterSpacing: 1, textTransform: 'uppercase' },
  title:    { fontSize: 22, fontWeight: 800, color: '#f0f6ff', marginBottom: 6 },
  sub:      { fontSize: 13, color: '#8fa3bd', marginBottom: 24, lineHeight: 1.5 },
  errorBox: { background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.3)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ef4444', marginBottom: 16 },
  form:     { display: 'flex', flexDirection: 'column', gap: 0 },
  label:    { fontSize: 12, fontWeight: 600, color: '#8fa3bd', marginBottom: 6, marginTop: 14, display: 'block' },
  input:    { background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '11px 14px', color: '#f0f6ff', fontSize: 14, outline: 'none', width: '100%' },
  btn:      { marginTop: 22, padding: '12px', borderRadius: 8, background: '#10b981', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', cursor: 'pointer', width: '100%' },
  footer:   { textAlign: 'center', marginTop: 20, fontSize: 13, color: '#8fa3bd' },
}
