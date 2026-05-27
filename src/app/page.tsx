import Link from 'next/link'

const BENEFITS = [
  { icon: '📊', title: 'Cotizaciones en vivo', desc: 'Tipos de cambio actualizados cada minuto desde los mercados internacionales.' },
  { icon: '💱', title: 'Compra y vende divisas', desc: 'Opera USD, EUR, GBP, CAD y más desde una interfaz simple y rápida.' },
  { icon: '💼', title: 'Portafolio personal', desc: 'Visualiza tus posiciones, ganancia/pérdida y distribución en tiempo real.' },
  { icon: '🎓', title: 'Plataforma educativa', desc: 'Aprende cómo funcionan los mercados de divisas sin arriesgar dinero real.' },
]

export default function Landing() {
  return (
    <div style={{ minHeight: '100vh', background: '#070c18', color: '#f0f6ff', fontFamily: 'system-ui, sans-serif' }}>

      {/* Navbar */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 48px', borderBottom: '1px solid #1c2a3d' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14 }}>C+</div>
          <span style={{ fontWeight: 800, fontSize: 17 }}>CENT <span style={{ color: '#10b981' }}>Forex</span></span>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link href="/login"    style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #1c2a3d', color: '#8fa3bd', textDecoration: 'none', fontSize: 14 }}>Iniciar sesión</Link>
          <Link href="/registro" style={{ padding: '8px 18px', borderRadius: 8, background: '#10b981', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>Crear cuenta gratis</Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ textAlign: 'center', padding: '80px 24px 60px' }}>
        <div style={{ display: 'inline-block', background: 'rgba(16,185,129,.12)', border: '1px solid rgba(16,185,129,.3)', borderRadius: 20, padding: '5px 16px', fontSize: 12, fontWeight: 700, color: '#10b981', marginBottom: 20, letterSpacing: 1 }}>
          SIMULADOR EDUCATIVO DE DIVISAS
        </div>
        <h1 style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', fontWeight: 900, lineHeight: 1.15, marginBottom: 20 }}>
          El mercado Forex,<br /><span style={{ color: '#10b981' }}>al alcance de todos</span>
        </h1>
        <p style={{ fontSize: 16, color: '#8fa3bd', maxWidth: 540, margin: '0 auto 36px', lineHeight: 1.7 }}>
          Aprende a operar divisas con $10,000 MXN virtuales. Si ya eres miembro CiENTe+, entra con las mismas credenciales.
        </p>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/registro" style={{ padding: '13px 28px', borderRadius: 10, background: '#10b981', color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none' }}>
            Empezar gratis
          </Link>
          <Link href="/login" style={{ padding: '13px 28px', borderRadius: 10, border: '1px solid #1c2a3d', color: '#8fa3bd', fontSize: 15, textDecoration: 'none' }}>
            Ya tengo cuenta CiENTe+
          </Link>
        </div>
      </section>

      {/* Benefits */}
      <section style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px 80px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 20 }}>
        {BENEFITS.map(b => (
          <div key={b.title} style={{ background: '#0f1623', border: '1px solid #1c2a3d', borderRadius: 12, padding: '22px 20px' }}>
            <div style={{ fontSize: 28, marginBottom: 10 }}>{b.icon}</div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{b.title}</div>
            <div style={{ fontSize: 13, color: '#8fa3bd', lineHeight: 1.6 }}>{b.desc}</div>
          </div>
        ))}
      </section>

      {/* CiENTe+ badge */}
      <section style={{ background: 'rgba(16,185,129,.06)', borderTop: '1px solid rgba(16,185,129,.15)', borderBottom: '1px solid rgba(16,185,129,.15)', padding: '40px 24px', textAlign: 'center' }}>
        <div style={{ fontSize: 13, color: '#10b981', fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>INTEGRACIÓN CiENTe+</div>
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>¿Ya eres miembro CiENTe+?</h2>
        <p style={{ color: '#8fa3bd', fontSize: 14, maxWidth: 480, margin: '0 auto' }}>
          Accede con las mismas credenciales de tu portal de empleado. Tu cuenta se reconoce automáticamente como CiENTe+ sin registro adicional.
        </p>
      </section>

      {/* Disclaimer */}
      <footer style={{ textAlign: 'center', padding: '24px', fontSize: 12, color: '#4a6079', borderTop: '1px solid #1c2a3d' }}>
        ⚠️ Este es un <strong>simulador educativo</strong>. Los saldos son virtuales y no representan dinero real. Las tasas son orientativas.<br />
        CENT Forex no es una institución financiera regulada. © {new Date().getFullYear()} CNTAPP S.A.P.I. de C.V.
      </footer>
    </div>
  )
}
