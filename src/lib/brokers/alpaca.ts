import type { BrokerCredentials, BrokerInterface, BrokerOrder, BrokerOrderResult, BrokerPosition, BrokerQuote } from './types'
import { FALLBACK_RATES } from '@/lib/forex-utils'

const PAPER_URL = 'https://paper-api.alpaca.markets'
const LIVE_URL = 'https://api.alpaca.markets'
const DATA_URL = 'https://data.alpaca.markets'

function baseUrl(env: string) {
  return env === 'live' ? LIVE_URL : PAPER_URL
}

async function getUsdMxn(): Promise<number> {
  try {
    const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=MXN', { next: { revalidate: 60 } })
    const data = await res.json()
    return data.rates?.MXN ?? FALLBACK_RATES.USD
  } catch {
    return FALLBACK_RATES.USD
  }
}

async function alpacaFetch(path: string, creds: BrokerCredentials, baseOverride?: string) {
  const base = baseOverride ?? baseUrl(creds.environment)
  const res = await fetch(`${base}${path}`, {
    headers: {
      'APCA-API-KEY-ID': creds.api_key,
      'APCA-API-SECRET-KEY': creds.api_secret,
    },
    next: { revalidate: 30 },
  })
  if (!res.ok) throw new Error(`Alpaca API error ${res.status}: ${await res.text()}`)
  return res.json()
}

export const US_STOCKS_DEFAULT = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL', 'AMZN', 'META', 'SPY', 'QQQ', 'NFLX']
// Acciones MX disponibles en Alpaca con sufijo .MX (mercado de BIVA/BMV via IB)
export const MX_STOCKS_DEFAULT = ['AMXL.MX', 'WALMEX.MX', 'FEMSAUBD.MX', 'GFNORTEO.MX', 'BSMXB.MX']

export const FALLBACK_STOCK_USD: Record<string, number> = {
  AAPL: 213, TSLA: 175, NVDA: 118, MSFT: 432, GOOGL: 175,
  AMZN: 198, META: 522, SPY: 538, QQQ: 461, NFLX: 645,
  'AMXL.MX': 14.2, 'WALMEX.MX': 39.8, 'FEMSAUBD.MX': 82.5,
  'GFNORTEO.MX': 138.3, 'BSMXB.MX': 43.1,
}

export class AlpacaBroker implements BrokerInterface {
  async getQuotes(symbols: string[], creds?: BrokerCredentials): Promise<BrokerQuote[]> {
    const usdMxn = await getUsdMxn()
    const symbolList = symbols.join(',')

    if (!creds?.api_key) {
      return symbols.map(s => ({
        symbol: s,
        name: s,
        price_mxn: (FALLBACK_STOCK_USD[s] ?? 100) * usdMxn,
        price_usd: FALLBACK_STOCK_USD[s] ?? 100,
        change_pct_24h: 0,
        volume_24h: 0,
        asset_type: s.endsWith('.MX') ? 'stock_mx' : 'stock_us',
        broker: 'alpaca',
      } as BrokerQuote))
    }

    try {
      const data = await alpacaFetch(
        `/v2/stocks/snapshots?symbols=${symbolList}&feed=iex`,
        creds,
        DATA_URL
      )
      return Object.entries(data).map(([sym, snap]: [string, any]) => ({
        symbol: sym,
        name: sym,
        price_mxn: (snap.latestTrade?.p ?? FALLBACK_STOCK_USD[sym] ?? 0) * usdMxn,
        price_usd: snap.latestTrade?.p ?? FALLBACK_STOCK_USD[sym] ?? 0,
        change_pct_24h: snap.dailyBar
          ? ((snap.latestTrade?.p - snap.prevDailyBar?.c) / snap.prevDailyBar?.c) * 100
          : 0,
        volume_24h: snap.dailyBar?.v ?? 0,
        asset_type: sym.endsWith('.MX') ? 'stock_mx' : 'stock_us',
        broker: 'alpaca' as const,
      }))
    } catch {
      return symbols.map(s => ({
        symbol: s,
        name: s,
        price_mxn: (FALLBACK_STOCK_USD[s] ?? 100) * usdMxn,
        price_usd: FALLBACK_STOCK_USD[s] ?? 100,
        change_pct_24h: 0,
        volume_24h: 0,
        asset_type: s.endsWith('.MX') ? 'stock_mx' : 'stock_us',
        broker: 'alpaca' as const,
      }))
    }
  }

  async placeOrder(order: BrokerOrder, creds: BrokerCredentials): Promise<BrokerOrderResult> {
    const usdMxn = await getUsdMxn()
    const body = {
      symbol: order.symbol,
      qty: order.qty.toString(),
      side: order.side,
      type: order.type,
      time_in_force: 'day',
      ...(order.type === 'limit' && order.limit_price
        ? { limit_price: (order.limit_price / usdMxn).toFixed(2) }
        : {}),
    }

    const res = await fetch(`${baseUrl(creds.environment)}/v2/orders`, {
      method: 'POST',
      headers: {
        'APCA-API-KEY-ID': creds.api_key,
        'APCA-API-SECRET-KEY': creds.api_secret,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) throw new Error(`Alpaca order error: ${await res.text()}`)
    const data = await res.json()
    const fillPrice = parseFloat(data.filled_avg_price ?? '0') || (FALLBACK_STOCK_USD[order.symbol] ?? 100)

    return {
      order_id: data.id,
      status: data.status === 'filled' ? 'filled' : 'pending',
      filled_qty: parseFloat(data.filled_qty ?? order.qty.toString()),
      avg_price_mxn: fillPrice * usdMxn,
      broker: 'alpaca',
    }
  }

  async getPositions(creds: BrokerCredentials): Promise<BrokerPosition[]> {
    const usdMxn = await getUsdMxn()
    try {
      const data = await alpacaFetch('/v2/positions', creds)
      return (data as any[]).map(p => ({
        symbol: p.symbol,
        asset_type: p.symbol.endsWith('.MX') ? 'stock_mx' : 'stock_us',
        qty: parseFloat(p.qty),
        avg_cost_mxn: parseFloat(p.avg_entry_price) * usdMxn,
        current_price_mxn: parseFloat(p.current_price) * usdMxn,
        unrealized_pnl: parseFloat(p.unrealized_pl) * usdMxn,
        unrealized_pnl_pct: parseFloat(p.unrealized_plpc) * 100,
        broker: 'alpaca' as const,
      }))
    } catch {
      return []
    }
  }
}
