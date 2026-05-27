import { NextResponse } from 'next/server'
import { BinanceBroker, CRYPTO_PAIRS } from '@/lib/brokers/binance'

const broker = new BinanceBroker()

export async function GET() {
  const symbols = Object.keys(CRYPTO_PAIRS)
  const quotes = await broker.getQuotes(symbols)
  return NextResponse.json({ quotes }, { headers: { 'Cache-Control': 's-maxage=30' } })
}
