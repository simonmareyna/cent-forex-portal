'use client'

export interface DebriefTrade {
  asset_type: 'forex' | 'crypto' | 'stock_us' | 'stock_mx'
  symbol: string
  side: 'compra' | 'venta' | 'buy' | 'sell'
  qty_formatted: string
  mxn_formatted: string
}

interface Props {
  trade: DebriefTrade
  onClose: () => void
}

interface Content {
  headline: string
  explanation: string
  tip: string
  learnPath: string
}

const CONTENT: Record<string, Content> = {
  'forex-compra': {
    headline: 'Compraste divisas 💱',
    explanation: 'Tus pesos se convirtieron en la divisa que elegiste. Si esa divisa sube de valor (se necesitan más pesos para comprarla), ganarás dinero al venderla después.',
    tip: 'El tipo de cambio cambia cada segundo porque depende de cuánta gente en el mundo quiere esa moneda en este momento.',
    learnPath: '/aprender',
  },
  'forex-venta': {
    headline: 'Vendiste divisas 💱',
    explanation: 'Convertiste tus divisas de regreso a pesos. Tu ganancia (o pérdida) es la diferencia entre el precio al que compraste y el precio al que vendiste hoy.',
    tip: 'En Forex, la clave es el timing: comprar barato y vender caro. El mercado de divisas opera 24 horas al día, 5 días a la semana.',
    learnPath: '/aprender',
  },
  'crypto-compra': {
    headline: 'Compraste criptomoneda ₿',
    explanation: 'Ahora tienes una fracción de una criptomoneda. Las cripto son muy volátiles: pueden subir o bajar 10% en un solo día, cosa que no pasa con divisas normales.',
    tip: 'Regla de oro: nunca inviertas en cripto más de lo que estás dispuesto a perder por completo. Empieza con montos pequeños mientras aprendes.',
    learnPath: '/aprender',
  },
  'crypto-venta': {
    headline: 'Vendiste criptomoneda ₿',
    explanation: 'Convertiste tu cripto a pesos. Si el precio subió desde que la compraste, realizaste una ganancia. Si bajó, una pérdida — ambas son parte del aprendizaje.',
    tip: 'Muchos inversores exitosos en cripto usan la estrategia DCA (Costo Promedio en Dólares): comprar pequeñas cantidades regularmente, sin importar el precio.',
    learnPath: '/aprender',
  },
  'stock-compra': {
    headline: 'Compraste acciones 📈',
    explanation: 'Ahora eres dueño de una pequeña parte de esa empresa. Si la empresa crece y genera más ganancias en el futuro, el precio de tu acción sube.',
    tip: 'Las acciones son inversión a largo plazo. En el corto plazo fluctúan mucho; en el largo plazo, las empresas sólidas tienden a crecer.',
    learnPath: '/aprender',
  },
  'stock-venta': {
    headline: 'Vendiste acciones 📈',
    explanation: 'Vendiste tu participación en la empresa. Tu ganancia o pérdida es la diferencia entre el precio de compra y el de venta de hoy.',
    tip: 'Warren Buffett, el inversor más exitoso de la historia, dice: "Mi tiempo de espera favorito es para siempre." La paciencia es clave en acciones.',
    learnPath: '/aprender',
  },
}

export default function TradeDebrief({ trade, onClose }: Props) {
  const typeKey = trade.asset_type === 'forex'
    ? 'forex'
    : trade.asset_type.startsWith('stock') ? 'stock' : 'crypto'
  const sideKey = (trade.side === 'buy' || trade.side === 'compra') ? 'compra' : 'venta'
  const info = CONTENT[`${typeKey}-${sideKey}`] ?? CONTENT['forex-compra']

  const actionLabel = sideKey === 'compra' ? 'Compraste' : 'Vendiste'
  const flowLabel   = sideKey === 'compra'
    ? `pagaste ${trade.mxn_formatted}`
    : `recibiste ${trade.mxn_formatted}`

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 2000,
      background: 'rgba(0,0,0,.75)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20,
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      <div style={{
        background: '#0f1623', border: '1px solid #1c2a3d',
        borderRadius: 20, padding: '30px 28px',
        maxWidth: 420, width: '100%',
        boxShadow: '0 24px 64px rgba(0,0,0,.85)',
      }}>
        {/* Check icon */}
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'rgba(16,185,129,.14)',
            border: '2px solid rgba(16,185,129,.45)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 30, color: '#10b981',
          }}>✓</div>
        </div>

        {/* Title */}
        <div style={{ textAlign: 'center', fontSize: 19, fontWeight: 800, color: '#f0f6ff', marginBottom: 6 }}>
          {info.headline}
        </div>
        <div style={{ textAlign: 'center', fontSize: 13, color: '#10b981', fontFamily: 'monospace', fontWeight: 700, marginBottom: 22 }}>
          {actionLabel} {trade.qty_formatted} {trade.symbol} · {flowLabel}
        </div>

        {/* What happened */}
        <div style={{ background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 12, padding: '14px 16px', marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .5, color: '#4a6079', marginBottom: 7 }}>¿Qué acaba de pasar?</div>
          <div style={{ fontSize: 13.5, color: '#e2e8f0', lineHeight: 1.65 }}>{info.explanation}</div>
        </div>

        {/* Tip */}
        <div style={{ background: 'rgba(16,185,129,.07)', border: '1px solid rgba(16,185,129,.2)', borderRadius: 12, padding: '12px 15px', marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .5, color: '#10b981', marginBottom: 6 }}>💡 Dato clave</div>
          <div style={{ fontSize: 13, color: '#a7f3d0', lineHeight: 1.6 }}>{info.tip}</div>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <a href={info.learnPath} style={{
            flex: 1, textAlign: 'center', padding: '12px 0',
            borderRadius: 11, background: 'rgba(16,185,129,.12)',
            border: '1px solid rgba(16,185,129,.28)',
            color: '#10b981', textDecoration: 'none',
            fontWeight: 700, fontSize: 13.5,
          }}>
            🎓 Seguir aprendiendo
          </a>
          <button onClick={onClose} style={{
            flex: 1, padding: '12px 0', borderRadius: 11,
            background: '#10b981', border: 'none',
            color: '#fff', fontWeight: 700, fontSize: 13.5, cursor: 'pointer',
          }}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  )
}
