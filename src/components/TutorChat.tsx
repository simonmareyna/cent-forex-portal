'use client'
import { useState, useRef, useEffect } from 'react'
import { usePathname } from 'next/navigation'

interface Msg { role: 'user' | 'assistant'; content: string }

const PAGE_LABELS: Record<string, string> = {
  '/dashboard':     'Dashboard de Forex (divisas)',
  '/cripto':        'Página de Criptomonedas',
  '/acciones':      'Página de Acciones (bolsa)',
  '/polymarket':    'Página de Polymarket (mercados de predicción)',
  '/portafolio':    'Vista de su Portafolio personal',
  '/historial':     'Historial de Operaciones realizadas',
  '/configuracion': 'Configuración de Brokers (API keys)',
  '/aprender':      'Módulos de Aprendizaje',
}

const WELCOME = `¡Hola! Soy tu tutor de finanzas 🎓

Pregúntame cualquier cosa: ¿qué es el Forex?, ¿por qué sube el dólar?, ¿cómo funciona el Bitcoin?, ¿qué es una acción?

Estoy aquí para explicarte todo sin complicaciones, con ejemplos en pesos mexicanos.`

const HIDDEN_PATHS = ['/', '/login', '/registro']

export default function TutorChat() {
  const pathname = usePathname()
  const [open, setOpen]         = useState(false)
  const [msgs, setMsgs]         = useState<Msg[]>([])
  const [input, setInput]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [streaming, setStream]  = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, streaming])

  useEffect(() => {
    if (open && msgs.length === 0) {
      setMsgs([{ role: 'assistant', content: WELCOME }])
    }
    if (open) setTimeout(() => inputRef.current?.focus(), 100)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  if (HIDDEN_PATHS.includes(pathname)) return null

  const context = `Página actual: ${PAGE_LABELS[pathname] ?? pathname}`

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    const next: Msg[] = [...msgs, { role: 'user', content: text }]
    setMsgs(next)
    setLoading(true)
    setStream('')

    try {
      const res = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next, context }),
      })
      if (!res.ok || !res.body) throw new Error('error')

      const reader  = res.body.getReader()
      const decoder = new TextDecoder()
      let acc = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        acc += decoder.decode(value, { stream: true })
        setStream(acc)
      }
      setMsgs(prev => [...prev, { role: 'assistant', content: acc }])
      setStream('')
    } catch {
      setMsgs(prev => [...prev, { role: 'assistant', content: 'Hubo un error de conexión. Intenta de nuevo.' }])
    }
    setLoading(false)
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const bubble: React.CSSProperties = {
    position: 'fixed', bottom: 26, right: 26, zIndex: 1000,
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'linear-gradient(135deg,#10b981,#059669)',
    color: '#fff', border: 'none', borderRadius: 50,
    padding: '11px 18px 11px 14px', cursor: 'pointer',
    fontWeight: 700, fontSize: 14,
    boxShadow: '0 4px 24px rgba(16,185,129,.45)',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  }

  const panel: React.CSSProperties = {
    position: 'fixed', bottom: 20, right: 20, zIndex: 1000,
    width: 360, height: 520,
    background: '#0d1a27', border: '1px solid #1c2a3d',
    borderRadius: 16, display: 'flex', flexDirection: 'column',
    boxShadow: '0 10px 50px rgba(0,0,0,.7)',
    overflow: 'hidden',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  }

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} style={bubble} aria-label="Abrir Tutor IA">
          <span style={{ fontSize: 19 }}>🎓</span> Tutor IA
        </button>
      )}

      {open && (
        <div style={panel}>
          {/* Header */}
          <div style={{ padding: '13px 16px', borderBottom: '1px solid #1c2a3d', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#071020' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 9, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>🎓</div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 14, color: '#f0f6ff' }}>Tutor IA</div>
                <div style={{ fontSize: 10, color: '#4a6079', letterSpacing: .3 }}>Pregúntame cualquier cosa</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: '#4a6079', cursor: 'pointer', fontSize: 22, lineHeight: 1, padding: '2px 4px' }}>×</button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px 13px 8px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: m.role === 'user' ? 'row-reverse' : 'row', gap: 7, alignItems: 'flex-end' }}>
                {m.role === 'assistant' && (
                  <div style={{ width: 26, height: 26, borderRadius: 7, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0 }}>🎓</div>
                )}
                <div style={{
                  maxWidth: '83%', padding: '9px 13px',
                  borderRadius: m.role === 'user' ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                  background: m.role === 'user' ? 'rgba(16,185,129,.18)' : '#112030',
                  border: m.role === 'user' ? '1px solid rgba(16,185,129,.3)' : '1px solid #1c2a3d',
                  fontSize: 13, lineHeight: 1.6, color: '#e8f0fe', whiteSpace: 'pre-wrap',
                }}>
                  {m.content}
                </div>
              </div>
            ))}

            {/* Streaming bubble */}
            {streaming && (
              <div style={{ display: 'flex', gap: 7, alignItems: 'flex-end' }}>
                <div style={{ width: 26, height: 26, borderRadius: 7, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0 }}>🎓</div>
                <div style={{ maxWidth: '83%', padding: '9px 13px', borderRadius: '12px 12px 12px 3px', background: '#112030', border: '1px solid #1c2a3d', fontSize: 13, lineHeight: 1.6, color: '#e8f0fe', whiteSpace: 'pre-wrap' }}>
                  {streaming}
                </div>
              </div>
            )}

            {loading && !streaming && (
              <div style={{ display: 'flex', gap: 7 }}>
                <div style={{ width: 26, height: 26, borderRadius: 7, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>🎓</div>
                <div style={{ padding: '9px 13px', borderRadius: '12px 12px 12px 3px', background: '#112030', border: '1px solid #1c2a3d', color: '#4a6079', fontSize: 13 }}>Pensando…</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{ padding: '10px 12px', borderTop: '1px solid #1c2a3d', display: 'flex', gap: 8, alignItems: 'flex-end', background: '#071020' }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="Escribe tu pregunta..."
              rows={1}
              style={{ flex: 1, background: '#0a1520', border: '1px solid #1c2a3d', borderRadius: 10, padding: '9px 12px', color: '#f0f6ff', fontSize: 13, outline: 'none', resize: 'none', fontFamily: 'inherit', lineHeight: 1.45 }}
            />
            <button
              onClick={send}
              disabled={!input.trim() || loading}
              style={{ width: 38, height: 38, borderRadius: 10, background: '#10b981', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: !input.trim() || loading ? .45 : 1, flexShrink: 0 }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
