'use client'
import { useState, useEffect } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'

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

interface Module {
  id: string
  icon: string
  title: string
  subtitle: string
  duration: string
  color: string
  sections: Array<{
    heading: string
    body: string
  }>
  concepts: Array<{ term: string; def: string }>
  exercise: { text: string; cta: string; link: string }
}

const MODULES: Module[] = [
  {
    id: 'mod-1',
    icon: '💰',
    title: '¿Qué es el dinero y las divisas?',
    subtitle: 'El punto de partida absoluto',
    duration: '5 min',
    color: '#3b82f6',
    sections: [
      {
        heading: 'El dinero es un acuerdo colectivo',
        body: 'El dinero no tiene valor por sí mismo — un billete de $500 es papel con tinta. Tiene valor porque todos acordamos que lo tiene. Es una herramienta que hace posible el intercambio: en lugar de cambiar manzanas por zapatos, usamos dinero como intermediario.',
      },
      {
        heading: 'Cada país tiene su propia moneda',
        body: 'México usa el peso mexicano (MXN), Estados Unidos el dólar (USD), Europa el euro (EUR), Reino Unido la libra esterlina (GBP). Estas monedas son emitidas y controladas por el banco central de cada país. En México eso es el Banco de México (Banxico).',
      },
      {
        heading: 'El tipo de cambio: la traducción entre monedas',
        body: 'Cuando ves "USD/MXN = 17.50", significa que 1 dólar estadounidense se puede comprar con 17.50 pesos mexicanos. Este número cambia cada segundo porque depende de cuánta gente en el mundo quiere dólares (demanda) y cuántos dólares hay disponibles (oferta).',
      },
      {
        heading: '¿Por qué sube o baja el tipo de cambio?',
        body: 'Si la economía de Estados Unidos va bien, más gente quiere dólares → el dólar sube (necesitas más pesos para comprarlo). Si México sube sus tasas de interés, los inversionistas traen sus dólares a México para ganar más → el peso se fortalece (el dólar baja). Las noticias, las elecciones y hasta los desastres naturales afectan los tipos de cambio.',
      },
    ],
    concepts: [
      { term: 'Divisa', def: 'Moneda de otro país. Para un mexicano, el dólar es una divisa.' },
      { term: 'Tipo de cambio', def: 'El precio de una moneda expresado en otra. Ej: 17.50 MXN por 1 USD.' },
      { term: 'Banco Central', def: 'Institución que controla la cantidad de dinero en circulación de un país. En México: Banxico.' },
      { term: 'Apreciación / Depreciación', def: 'Si el peso "se aprecia", vale más (necesitas menos pesos por dólar). Si "se deprecia", vale menos.' },
    ],
    exercise: {
      text: 'Ve al Dashboard y observa el precio actual de USD/MXN. Luego anótalo en papel. Mañana vuelve y ve si subió o bajó.',
      cta: 'Ir al Dashboard',
      link: '/dashboard',
    },
  },
  {
    id: 'mod-2',
    icon: '🔄',
    title: 'Cómo funciona el Forex',
    subtitle: 'El mercado de divisas más grande del mundo',
    duration: '8 min',
    color: '#10b981',
    sections: [
      {
        heading: '¿Qué es el Forex?',
        body: 'Forex viene de "Foreign Exchange" — mercado de divisas. Es el mercado financiero más grande del mundo: cada día se intercambian más de 7.5 billones de dólares. Opera 24 horas al día, 5 días a la semana, porque cuando cierran los mercados en Asia, abren en Europa, y cuando cierran en Europa, abren en América.',
      },
      {
        heading: 'Cómo se gana dinero en Forex',
        body: 'La idea es simple: comprar una divisa cuando está barata y venderla cuando está cara. Si compras 1,000 dólares hoy a $17.00 MXN cada uno (gastas $17,000 pesos) y el dólar sube a $17.50, cuando los vendas recibirás $17,500 pesos — ganaste $500 pesos.',
      },
      {
        heading: '¿Y cómo se pierde dinero?',
        body: 'Si el dólar baja en lugar de subir. Compraste dólares a $17.00, pero bajaron a $16.50. Cuando los vendes, recibes $16,500 en vez de $17,000 — perdiste $500 pesos. Por eso el Forex tiene riesgo: el precio puede ir en dirección contraria a lo que esperabas.',
      },
      {
        heading: 'El spread: el costo del intercambio',
        body: 'Habrás notado que el precio de compra y el de venta son ligeramente diferentes. A esa diferencia se le llama "spread" y es cómo ganan dinero los brokers (las empresas que te permiten operar). Si el dólar cotiza a $17.4990 para comprar y $17.4980 para vender, el spread es $0.0010. Es como la comisión del cambio de divisas.',
      },
    ],
    concepts: [
      { term: 'Forex', def: 'Foreign Exchange — el mercado global donde se intercambian divisas de todo el mundo.' },
      { term: 'Par de divisas', def: 'Siempre se opera una moneda contra otra. USD/MXN es el par "dólar contra peso".' },
      { term: 'Spread', def: 'Diferencia entre el precio de compra y el de venta. Es el costo de la operación.' },
      { term: 'Pip', def: 'La variación mínima de precio en un par de divisas. Un pip en USD/MXN es $0.0001.' },
      { term: 'Long / Short', def: '"Ir long" = apostar a que el precio sube (compras). "Ir short" = apostar a que baja (vendes primero).' },
    ],
    exercise: {
      text: 'Haz tu primera operación de prueba en el Dashboard: compra $100 MXN en dólares. Observa cuántos dólares recibes y el spread en los precios.',
      cta: 'Hacer mi primera operación',
      link: '/dashboard',
    },
  },
  {
    id: 'mod-3',
    icon: '₿',
    title: 'Criptomonedas desde cero',
    subtitle: 'Dinero digital sin banco central',
    duration: '7 min',
    color: '#f59e0b',
    sections: [
      {
        heading: '¿Qué es Bitcoin y por qué existe?',
        body: 'En 2008, durante la crisis financiera global, alguien publicó bajo el seudónimo "Satoshi Nakamoto" la idea de un dinero digital que no depende de ningún gobierno ni banco. El problema que resolvía: ¿cómo evitar que alguien gaste el mismo dinero digital dos veces sin necesitar un banco que lo controle?',
      },
      {
        heading: 'Blockchain: el libro de registro público',
        body: 'La solución fue la blockchain ("cadena de bloques"): un registro público e inmutable de todas las transacciones, guardado simultáneamente en miles de computadoras alrededor del mundo. Nadie puede modificarlo porque tendría que cambiar simultáneamente miles de copias. Es como un libro de cuentas que todo el mundo puede leer pero nadie puede borrar.',
      },
      {
        heading: '¿Por qué son tan volátiles?',
        body: 'Las cripto son un activo joven (Bitcoin tiene menos de 20 años) y su mercado es relativamente pequeño. Cuando una noticia importante sale — que un país regula las cripto, que una empresa grande invierte en Bitcoin — el precio puede subir o bajar 20% en horas. Esto se llama volatilidad. Es riesgo, pero también oportunidad.',
      },
      {
        heading: 'BTC, ETH y las altcoins',
        body: 'Bitcoin (BTC) fue la primera y sigue siendo la más grande. Ethereum (ETH) es la segunda y permite contratos inteligentes — programas que se ejecutan solos. Todo lo demás se llama "altcoin" (moneda alternativa). Hay miles de altcoins, la mayoría sin valor real. Las más establecidas son BNB (Binance), SOL (Solana) y XRP (Ripple).',
      },
    ],
    concepts: [
      { term: 'Bitcoin (BTC)', def: 'La primera criptomoneda. Diseñada para ser dinero digital descentralizado.' },
      { term: 'Blockchain', def: 'Registro de transacciones distribuido en miles de computadoras. Inmutable y público.' },
      { term: 'Wallet (billetera)', def: 'Programa que guarda tus criptomonedas. Puede ser una app, un archivo o un dispositivo físico.' },
      { term: 'Volatilidad', def: 'Qué tan drásticamente cambia el precio. Las cripto tienen alta volatilidad — pueden subir/bajar 10% en un día.' },
      { term: 'HODL', def: 'Jerga cripto para "hold" (mantener). Estrategia de comprar y no vender aunque baje el precio.' },
    ],
    exercise: {
      text: 'Ve a la sección Cripto y observa los precios de BTC y ETH. ¿Cuánto cambió su precio en las últimas 24 horas?',
      cta: 'Ver precios de cripto',
      link: '/cripto',
    },
  },
  {
    id: 'mod-4',
    icon: '🏢',
    title: 'Acciones: invierte en empresas',
    subtitle: 'Cómo ser dueño (en pequeño) de Apple o de América Móvil',
    duration: '8 min',
    color: '#8b5cf6',
    sections: [
      {
        heading: '¿Qué compras cuando compras una acción?',
        body: 'Una acción es una fracción de propiedad de una empresa. Si Apple tiene 1,000 acciones en total y tú compras 1, eres dueño del 0.1% de Apple. En la realidad, las empresas tienen miles de millones de acciones, así que con 1 acción eres dueño de una parte muy pequeña — pero real. Si Apple gana más dinero, tu acción vale más.',
      },
      {
        heading: '¿Qué es la bolsa de valores?',
        body: 'La bolsa (como NYSE, NASDAQ en EUA, o BMV en México) es el mercado organizado donde se compran y venden acciones. Antes había que ir físicamente a "La Bolsa" a gritar órdenes. Hoy todo se hace digitalmente en milisegundos. NYSE (New York Stock Exchange) es la más grande del mundo.',
      },
      {
        heading: 'Dividendos: cuando la empresa te paga',
        body: 'Algunas empresas reparten parte de sus ganancias entre los accionistas. A eso se llama dividendo. Si tienes acciones de una empresa que paga dividendos, recibirás dinero periódicamente — sin vender tus acciones. Es como la renta de un departamento que también se valoriza.',
      },
      {
        heading: '¿Por qué suben o bajan las acciones?',
        body: 'Principalmente por las expectativas sobre el futuro de la empresa. Si Apple anuncia un nuevo iPhone que todos quieren → la acción sube. Si una empresa reporta pérdidas inesperadas → la acción baja. También influyen la economía general, las tasas de interés y las noticias globales.',
      },
    ],
    concepts: [
      { term: 'Acción', def: 'Fracción de propiedad de una empresa. Si la empresa vale más, tu acción vale más.' },
      { term: 'Bolsa de valores', def: 'Mercado organizado donde se compran y venden acciones de empresas públicas.' },
      { term: 'NYSE / NASDAQ', def: 'Las dos bolsas más grandes de EUA. NYSE tiene empresas tradicionales; NASDAQ, principalmente tecnológicas.' },
      { term: 'BMV', def: 'Bolsa Mexicana de Valores. Aquí cotizan las grandes empresas de México: América Móvil, Femsa, Banorte, etc.' },
      { term: 'Dividendo', def: 'Parte de las ganancias de la empresa que se distribuye a los accionistas.' },
      { term: 'Market Cap', def: 'Valor total de una empresa en bolsa = precio de la acción × número total de acciones.' },
    ],
    exercise: {
      text: 'Ve a Acciones y busca Apple (AAPL). Observa su precio y el cambio en 24h. Luego busca una empresa mexicana en el tab de México.',
      cta: 'Explorar acciones',
      link: '/acciones',
    },
  },
  {
    id: 'mod-5',
    icon: '🛡️',
    title: 'Gestión de riesgo — lo más importante',
    subtitle: 'La diferencia entre un inversor y un apostador',
    duration: '6 min',
    color: '#ef4444',
    sections: [
      {
        heading: 'La regla número uno',
        body: 'Nunca inviertas dinero que no puedes permitirte perder completamente. Esto no es pesimismo — es realismo. Cualquier inversión puede ir a cero: una empresa puede quebrar, una divisa puede colapsar, una cripto puede desaparecer. El dinero que inviertes debe ser "excedente", no el de tu renta o comida.',
      },
      {
        heading: 'Diversificación: no pongas todos los huevos en una canasta',
        body: 'Si tienes todo tu dinero en una sola empresa y esa empresa quiebra, lo pierdes todo. Pero si lo repartes en 10 empresas diferentes de industrias distintas, si una quiebra solo pierdes el 10%. La diversificación no maximiza ganancias — minimiza riesgos. Un portafolio sano mezcla: acciones, divisas, algo de cripto y efectivo.',
      },
      {
        heading: 'La regla del 2%',
        body: 'Una regla usada por traders profesionales: en una sola operación, no arriesgues más del 2% de tu capital total. Si tienes $10,000 pesos para invertir, cada operación arriesga máximo $200 pesos. Así, aunque tengas 10 operaciones malas seguidas, solo habrás perdido el 20% — no todo. Puedes recuperarte.',
      },
      {
        heading: 'Stop-loss: define cuánto estás dispuesto a perder antes de entrar',
        body: 'Un stop-loss es un precio límite al que vendes automáticamente para evitar pérdidas mayores. Antes de comprar cualquier activo, pregúntate: "¿Hasta dónde está dispuesto a bajar antes de que salga?" Si compras dólar a $17.50 y tu respuesta es "si baja a $17.00 salgo", eso es un stop-loss mental. Los traders disciplinados lo respetan siempre.',
      },
    ],
    concepts: [
      { term: 'Riesgo', def: 'Posibilidad de perder parte o todo el dinero invertido. A mayor ganancia potencial, mayor riesgo.' },
      { term: 'Diversificación', def: 'Repartir el dinero en distintos activos para que la pérdida de uno no destruya el portafolio.' },
      { term: 'Stop-loss', def: 'Precio límite al que vendes un activo para evitar que una pérdida pequeña se convierta en grande.' },
      { term: 'Regla del 2%', def: 'No arriesgar más del 2% del capital total en una sola operación.' },
      { term: 'Drawdown', def: 'La caída máxima que ha tenido un portafolio desde su punto más alto. Indica el peor momento histórico.' },
      { term: 'Relación riesgo/recompensa', def: 'Cuánto puedes ganar por cada peso que arriesgas. Una relación 1:3 significa arriesgar $1 para ganar $3.' },
    ],
    exercise: {
      text: 'Abre tu Portafolio y revisa cómo está distribuido tu dinero. ¿Hay algún activo que represente más del 50% de tu portafolio?',
      cta: 'Ver mi portafolio',
      link: '/portafolio',
    },
  },
]

function ConceptPill({ term, def }: { term: string; def: string }) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setShow(s => !s)}
        style={{ background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.15)', borderRadius: 20, padding: '5px 13px', fontSize: 12, color: '#c8d8ea', cursor: 'pointer', fontWeight: 600 }}
      >
        {term} ℹ️
      </button>
      {show && (
        <div style={{
          position: 'absolute', bottom: '110%', left: 0, zIndex: 100,
          background: '#0f1f35', border: '1px solid #2a3a50',
          borderRadius: 10, padding: '11px 14px', minWidth: 240, maxWidth: 300,
          fontSize: 12.5, color: '#c8d8ea', lineHeight: 1.6,
          boxShadow: '0 8px 30px rgba(0,0,0,.7)',
        }}>
          <strong style={{ color: '#f0f6ff', display: 'block', marginBottom: 4 }}>{term}</strong>
          {def}
          <button onClick={() => setShow(false)} style={{ position: 'absolute', top: 6, right: 8, background: 'none', border: 'none', color: '#4a6079', cursor: 'pointer', fontSize: 16 }}>×</button>
        </div>
      )}
    </div>
  )
}

export default function AprenderPage() {
  const supabase = createClientComponentClient()
  const router   = useRouter()
  const [expanded, setExpanded] = useState<string | null>('mod-1')
  const [done,     setDone]     = useState<Record<string, boolean>>({})

  useEffect(() => {
    try {
      const saved = localStorage.getItem('cent-aprender-progress')
      if (saved) setDone(JSON.parse(saved))
    } catch { /* ignore */ }
  }, [])

  function markDone(id: string) {
    const next = { ...done, [id]: true }
    setDone(next)
    try { localStorage.setItem('cent-aprender-progress', JSON.stringify(next)) } catch { /* ignore */ }
  }

  const totalDone = Object.values(done).filter(Boolean).length

  return (
    <div style={sh.shell}>
      <aside style={sh.sidebar}>
        <div style={sh.brand}>
          <div style={sh.brandIcon}>C+</div>
          <div><div style={sh.brandName}>CENT</div><div style={sh.brandSub}>Multi-Asset</div></div>
        </div>
        {NAV.map(n => (
          <a key={n.path} href={n.path} style={{ ...sh.navItem, ...(n.path === '/aprender' ? sh.navActive : {}) }}>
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
        {/* Header */}
        <div style={sh.pageHead}>
          <div>
            <div style={sh.pageTitle}>🎓 Centro de Aprendizaje</div>
            <div style={sh.pageSub}>Finanzas explicadas desde cero, con ejemplos en pesos mexicanos</div>
          </div>
          <div style={{ background: 'rgba(16,185,129,.1)', border: '1px solid rgba(16,185,129,.25)', borderRadius: 10, padding: '8px 16px', textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#10b981', fontFamily: 'monospace' }}>{totalDone}/{MODULES.length}</div>
            <div style={{ fontSize: 11, color: '#4a6079', marginTop: 2 }}>módulos completados</div>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ background: '#1c2a3d', borderRadius: 4, height: 6, overflow: 'hidden' }}>
          <div style={{ height: 6, background: '#10b981', borderRadius: 4, width: `${(totalDone / MODULES.length) * 100}%`, transition: 'width .4s ease' }} />
        </div>

        {/* Modules */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {MODULES.map((mod, idx) => {
            const isOpen = expanded === mod.id
            const isDone = done[mod.id]

            return (
              <div key={mod.id} style={{ background: '#0f1623', border: `1px solid ${isOpen ? mod.color + '55' : '#1c2a3d'}`, borderRadius: 14, overflow: 'hidden', transition: 'border-color .2s' }}>
                {/* Card header — always visible */}
                <button
                  onClick={() => setExpanded(isOpen ? null : mod.id)}
                  style={{ width: '100%', padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 14, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                  <div style={{ width: 46, height: 46, borderRadius: 12, background: isDone ? 'rgba(16,185,129,.15)' : `${mod.color}18`, border: `1.5px solid ${isDone ? 'rgba(16,185,129,.4)' : mod.color + '40'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                    {isDone ? '✓' : mod.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                      <span style={{ fontSize: 11, color: '#4a6079', fontWeight: 700 }}>Módulo {idx + 1}</span>
                      <span style={{ fontSize: 11, color: '#4a6079' }}>·</span>
                      <span style={{ fontSize: 11, color: '#4a6079' }}>{mod.duration}</span>
                      {isDone && <span style={{ fontSize: 10, fontWeight: 700, background: 'rgba(16,185,129,.12)', color: '#10b981', border: '1px solid rgba(16,185,129,.25)', borderRadius: 10, padding: '1px 8px' }}>COMPLETADO</span>}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 15.5, color: '#f0f6ff' }}>{mod.title}</div>
                    <div style={{ fontSize: 12, color: '#8fa3bd', marginTop: 2 }}>{mod.subtitle}</div>
                  </div>
                  <div style={{ color: '#4a6079', fontSize: 18, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>▾</div>
                </button>

                {/* Expanded content */}
                {isOpen && (
                  <div style={{ padding: '0 22px 22px', borderTop: `1px solid ${mod.color}30` }}>
                    {/* Sections */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 20 }}>
                      {mod.sections.map((sec, si) => (
                        <div key={si}>
                          <div style={{ fontWeight: 700, fontSize: 14, color: '#f0f6ff', marginBottom: 7 }}>{sec.heading}</div>
                          <div style={{ fontSize: 13.5, color: '#b0c4d8', lineHeight: 1.75 }}>{sec.body}</div>
                        </div>
                      ))}
                    </div>

                    {/* Concepts */}
                    <div style={{ marginTop: 22, padding: '16px 18px', background: '#070c18', border: '1px solid #1c2a3d', borderRadius: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .6, color: '#4a6079', marginBottom: 12 }}>Conceptos clave — haz clic para ver la definición</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {mod.concepts.map(c => (
                          <ConceptPill key={c.term} term={c.term} def={c.def} />
                        ))}
                      </div>
                    </div>

                    {/* Exercise */}
                    <div style={{ marginTop: 16, padding: '16px 18px', background: `${mod.color}0d`, border: `1px solid ${mod.color}30`, borderRadius: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .6, color: mod.color, marginBottom: 8 }}>🎯 Ejercicio práctico</div>
                      <div style={{ fontSize: 13.5, color: '#c8d8ea', lineHeight: 1.6, marginBottom: 14 }}>{mod.exercise.text}</div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <a href={mod.exercise.link} style={{ padding: '9px 18px', borderRadius: 9, background: mod.color, color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 13 }}>
                          {mod.exercise.cta} →
                        </a>
                        {!isDone && (
                          <button onClick={() => markDone(mod.id)} style={{ padding: '9px 18px', borderRadius: 9, background: 'rgba(16,185,129,.12)', border: '1px solid rgba(16,185,129,.3)', color: '#10b981', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                            ✓ Marcar como completado
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Footer tip */}
        <div style={{ textAlign: 'center', padding: '12px 0 4px', fontSize: 12, color: '#4a6079' }}>
          ¿Tienes dudas mientras lees? El botón <strong style={{ color: '#10b981' }}>Tutor IA</strong> en la esquina inferior derecha responde cualquier pregunta al instante.
        </div>
      </main>
    </div>
  )
}

const sh: Record<string, React.CSSProperties> = {
  shell:     { display: 'flex', minHeight: '100vh', background: '#070c18', color: '#f0f6ff', fontFamily: 'system-ui, -apple-system, sans-serif' },
  sidebar:   { width: 220, flexShrink: 0, background: '#080d18', borderRight: '1px solid #1c2a3d', display: 'flex', flexDirection: 'column', padding: '0 12px 24px' },
  brand:     { display: 'flex', alignItems: 'center', gap: 10, padding: '22px 10px 24px', borderBottom: '1px solid #1c2a3d', marginBottom: 14 },
  brandIcon: { width: 36, height: 36, borderRadius: 9, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, color: '#fff', flexShrink: 0 },
  brandName: { fontWeight: 800, fontSize: 16, color: '#f0f6ff' },
  brandSub:  { fontSize: 10, color: '#4a6079', letterSpacing: 1, textTransform: 'uppercase' },
  navItem:   { display: 'flex', alignItems: 'center', gap: 9, padding: '10px 12px', borderRadius: 8, fontSize: 13.5, color: '#8fa3bd', textDecoration: 'none', marginBottom: 2 },
  navActive: { background: 'rgba(16,185,129,.12)', color: '#10b981', fontWeight: 600 },
  sideFooter:{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid #1c2a3d', paddingLeft: 12, fontSize: 11, color: '#4a6079' },
  main:      { flex: 1, overflowY: 'auto', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20 },
  pageHead:  { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  pageTitle: { fontSize: 22, fontWeight: 800, color: '#f0f6ff' },
  pageSub:   { fontSize: 13, color: '#8fa3bd', marginTop: 4 },
}
