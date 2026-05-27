import { NextRequest } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const SYSTEM = `Eres un tutor de finanzas e inversiones para principiantes absolutos en México.

MISIÓN: Hacer que las finanzas sean accesibles para cualquier persona, sin importar su educación financiera.

REGLAS ESTRICTAS:
- Habla en español, tutea al usuario ("tú", no "usted")
- Todos los ejemplos en pesos mexicanos (MXN)
- Respuestas cortas: máximo 4 oraciones
- Sin jerga sin explicarla: si dices "spread", explícalo en la misma oración
- Sé concreto: usa números reales, no abstracciones
- Analogías simples: "Es como cambiar pesos en el aeropuerto, pero..."
- Si preguntan algo fuera de finanzas, redirige con amabilidad
- Nunca uses bullets ni listas — escribe en prosa natural

TONO: Como un amigo de confianza que sabe de finanzas. Paciente, claro, sin condescendencia.`

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return new Response(
      'Para usar el Tutor IA, agrega ANTHROPIC_API_KEY en tu archivo .env.local',
      { status: 503 }
    )
  }

  const { messages, context } = await req.json()

  const systemWithContext = context
    ? `${SYSTEM}\n\nCONTEXTO DEL USUARIO AHORA MISMO:\n${context}`
    : SYSTEM

  const client = new Anthropic({ apiKey })

  const stream = await client.messages.stream({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 500,
    system: systemWithContext,
    messages,
  })

  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            controller.enqueue(encoder.encode(event.delta.text))
          }
        }
      } finally {
        controller.close()
      }
    },
  })

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
