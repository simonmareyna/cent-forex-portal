import { NextRequest, NextResponse } from 'next/server'
import { FALLBACK_RATES, makeFallbackHistory, CURRENCIES } from '@/lib/forex-utils'

const FRANKFURTER = 'https://api.frankfurter.app'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const mode = searchParams.get('mode') ?? 'latest'   // 'latest' | 'history'
  const from = searchParams.get('from') ?? 'USD'
  const days = parseInt(searchParams.get('days') ?? '30', 10)

  if (mode === 'history') {
    const end   = new Date()
    const start = new Date()
    start.setDate(start.getDate() - days)
    const s = start.toISOString().slice(0, 10)
    const e = end.toISOString().slice(0, 10)

    try {
      const res  = await fetch(`${FRANKFURTER}/${s}..${e}?from=${from}&to=MXN`, { next: { revalidate: 3600 } })
      const data = await res.json()
      return NextResponse.json({ rates: data.rates, source: 'live' })
    } catch {
      return NextResponse.json({ rates: makeFallbackHistory(from, days), source: 'fallback' })
    }
  }

  // latest
  try {
    const all = Object.keys(CURRENCIES).join(',')
    const res  = await fetch(`${FRANKFURTER}/latest?from=MXN&to=${all}`, { next: { revalidate: 60 } })
    const data = await res.json()
    const rates: Record<string, number> = {}
    for (const [c, r] of Object.entries(data.rates as Record<string, number>)) {
      rates[c] = 1 / r
    }
    return NextResponse.json({ rates, source: 'live' })
  } catch {
    return NextResponse.json({ rates: FALLBACK_RATES, source: 'fallback' })
  }
}
