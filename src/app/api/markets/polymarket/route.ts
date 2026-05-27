import { NextRequest, NextResponse } from 'next/server'
import { getActiveMarkets, getMarket } from '@/lib/brokers/polymarket'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  const limit = parseInt(searchParams.get('limit') ?? '20', 10)

  if (id) {
    const market = await getMarket(id)
    if (!market) return NextResponse.json({ error: 'Mercado no encontrado' }, { status: 404 })
    return NextResponse.json({ market })
  }

  const markets = await getActiveMarkets(limit)
  return NextResponse.json({ markets }, { headers: { 'Cache-Control': 's-maxage=300' } })
}
