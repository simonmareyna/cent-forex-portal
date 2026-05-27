'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import Link from 'next/link'

export default function RegistroPage() {
  const router   = useRouter()
  const supabase = createClientComponentClient()

  const [nombre,   setNombre]   = useState('')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [ok,       setOk]       = useState(false)

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return }
    setLoading(true); setError('')

    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { nombre } },
    })
    if (error) {
      setError(error.message === 'User already registered'
        ? 'Este email ya tiene cuenta. Inicia sesión.'
        : 'Error al crear cuenta. Intenta de nuevo.')
    } else {
      setOk(true)
    }
    setLoading(false)
  }

  if (ok) return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>✅</div>
        <h2 style={{ fontWeight: 800, fontSize: 20, marginBottom: 12 }}>¡Cuenta creada!</h2>
        <p style={{ color: '#8fa3bd', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
          Revisa tu email para confirmar tu cuenta y luego inicia sesión.
        </p>
        <Link href="/login" style={{ background: '#10b981', color: '#fff', padding: '11px 24px', borderRadius: 8, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
          Ir al login
        </Link>
      </div>
    </div>
  )

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>
          <div style={s.logoIcon}>C+</div>
          <div>
            <div style={s.logoName}>CENT Forex</div>
            <div style={s.logoSub}>Registro gratuito</div>
          </div>
        </div>

        <h1 style={s.title}>Crear cuenta</h1>
        <p style={s.sub}>Empieza con $10,000 MXN virtuales para operar divisas</p>

        {error && <div style={s.errorBox}>{error}</div>}

        <form onSubmit={handleRegister} style={s.form}>
          <label style={s.label}>Nombre</label>
          <input type="text" required style={s.input} value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Tu nombre" />
          <label style={s.label}>Email</label>
          <input type="email" required style={s.input} value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" />
          <label style={s.label}>Contraseña</label>
          <input type="password" required style={s.input} value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" />
          <button type="submit" disabled={loading} style={{ ...s.btn, opacity: loading ? .6 : 1 }}>
            {loading ? 'Creando cuenta…' : 'Crear cuenta gratis'}
          </button>
        </form>

        <p style={s.footer}>
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" style={{ color: '#10b981' }}>Iniciar sesión</Link>
        </p>
        <p style={{ ...s.footer, marginTop: 8, fontSize: 11, color: '#4a6079' }}>
          Si ya eres miembro CiENTe+, no necesitas registrarte — usa tus credenciales actuales.
        </p>
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  page:     { minHeight: '100vh', background: '#070c18', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card:     { background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 16, padding: '36px 32px', width: '100%', maxWidth: 400, textAlign: 'center' as const },
  logo:     { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28, textAlign: 'left' as const },
  logoIcon: { width: 38, height: 38, borderRadius: 9, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, color: '#fff', flexShrink: 0 },
  logoName: { fontWeight: 800, fontSize: 16, color: '#f0f6ff' },
  logoSub:  { fontSize: 10, color: '#4a6079', letterSpacing: 1, textTransform: 'uppercase' as const },
  title:    { fontSize: 22, fontWeight: 800, color: '#f0f6ff', marginBottom: 6, textAlign: 'left' as const },
  sub:      { fontSize: 13, color: '#8fa3bd', marginBottom: 24, lineHeight: 1.5, textAlign: 'left' as const },
  errorBox: { background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.3)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ef4444', marginBottom: 16, textAlign: 'left' as const },
  form:     { display: 'flex', flexDirection: 'column', gap: 0, textAlign: 'left' as const },
  label:    { fontSize: 12, fontWeight: 600, color: '#8fa3bd', marginBottom: 6, marginTop: 14, display: 'block' },
  input:    { background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 8, padding: '11px 14px', color: '#f0f6ff', fontSize: 14, outline: 'none', width: '100%' },
  btn:      { marginTop: 22, padding: '12px', borderRadius: 8, background: '#10b981', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', cursor: 'pointer', width: '100%' },
  footer:   { marginTop: 20, fontSize: 13, color: '#8fa3bd' },
}
