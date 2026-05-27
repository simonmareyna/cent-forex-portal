import type { BrokerCredentials, BrokerInterface, BrokerOrder, BrokerOrderResult, BrokerPosition, BrokerQuote } from './types'
import { FALLBACK_RATES } from '@/lib/forex-utils'

const TESTNET_URL = 'https://testnet.binance.vision/api'
const LIVE_URL = 'https://api.binance.com/api'

function baseUrl(env: string) {
  return env === 'live' ? LIVE_URL : TESTNET_URL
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

export const CRYPTO_PAIRS: Record<string, string> = {
  BTC: 'BTCUSDT',
  ETH: 'ETHUSDT',
  SOL: 'SOLUSDT',
  BNB: 'BNBUSDT',
  XRP: 'XRPUSDT',
}

export const CRYPTO_NAMES: Record<string, string> = {
  BTC: 'Bitcoin',
  ETH: 'Ethereum',
  SOL: 'Solana',
  BNB: 'BNB',
  XRP: 'XRP',
}

export const FALLBACK_CRYPTO_USD: Record<string, number> = {
  BTC: 105000,
  ETH: 4800,
  SOL: 185,
  BNB: 750,
  XRP: 1.6,
}

export class BinanceBroker implements BrokerInterface {
  async getQuotes(symbols: string[]): Promise<BrokerQuote[]> {
    const usdMxn = await getUsdMxn()
    const pairs = symbols.map(s => CRYPTO_PAIRS[s]).filter(Boolean)

    try {
      const symbolsParam = JSON.stringify(pairs)
      const res = await fetch(
        `https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(symbolsParam)}`,
        { next: { revalidate: 30 } }
      )
      if (!res.ok) throw new Error('Binance fetch failed')
      const data: any[] = await res.json()

      return symbols.map(sym => {
        const pair = CRYPTO_PAIRS[sym]
        const ticker = data.find((t: any) => t.symbol === pair)
        const priceUsd = ticker ? parseFloat(ticker.lastPrice) : (FALLBACK_CRYPTO_USD[sym] ?? 0)
        return {
          symbol: sym,
          name: CRYPTO_NAMES[sym] ?? sym,
          price_mxn: priceUsd * usdMxn,
          price_usd: priceUsd,
          change_pct_24h: ticker ? parseFloat(ticker.priceChangePercent) : 0,
          volume_24h: ticker ? parseFloat(ticker.quoteVolume) : 0,
          asset_type: 'crypto' as const,
          broker: 'binance' as const,
        }
      })
    } catch {
      return symbols.map(sym => ({
        symbol: sym,
        name: CRYPTO_NAMES[sym] ?? sym,
        price_mxn: (FALLBACK_CRYPTO_USD[sym] ?? 0) * usdMxn,
        price_usd: FALLBACK_CRYPTO_USD[sym] ?? 0,
        change_pct_24h: 0,
        volume_24h: 0,
        asset_type: 'crypto' as const,
        broker: 'binance' as const,
      }))
    }
  }

  async placeOrder(order: BrokerOrder, creds: BrokerCredentials): Promise<BrokerOrderResult> {
    const usdMxn = await getUsdMxn()
    const pair = CRYPTO_PAIRS[order.symbol]
    if (!pair) throw new Error(`Par no soportado: ${order.symbol}`)

    const timestamp = Date.now()
    const params = new URLSearchParams({
      symbol: pair,
      side: order.side.toUpperCase(),
      type: 'MARKET',
      quantity: order.qty.toFixed(8),
      timestamp: timestamp.toString(),
    })

    // Firma HMAC-SHA256
    const { createHmac } = await import('crypto')
    const signature = createHmac('sha256', creds.api_secret)
      .update(params.toString())
      .digest('hex')
    params.append('signature', signature)

    const res = await fetch(`${baseUrl(creds.environment)}/v3/order?${params}`, {
      method: 'POST',
      headers: { 'X-MBX-APIKEY': creds.api_key },
    })

    if (!res.ok) throw new Error(`Binance order error: ${await res.text()}`)
    const data = await res.json()

    const fillUsd = parseFloat(data.fills?.[0]?.price ?? FALLBACK_CRYPTO_USD[order.symbol]?.toString() ?? '0')
    return {
      order_id: data.orderId.toString(),
      status: data.status === 'FILLED' ? 'filled' : 'pending',
      filled_qty: parseFloat(data.executedQty ?? order.qty.toString()),
      avg_price_mxn: fillUsd * usdMxn,
      broker: 'binance',
    }
  }

  async getPositions(creds: BrokerCredentials): Promise<BrokerPosition[]> {
    const usdMxn = await getUsdMxn()
    const timestamp = Date.now()
    const params = new URLSearchParams({ timestamp: timestamp.toString() })

    const { createHmac } = await import('crypto')
    const signature = createHmac('sha256', creds.api_secret)
      .update(params.toString())
      .digest('hex')
    params.append('signature', signature)

    try {
      const res = await fetch(`${baseUrl(creds.environment)}/v3/account?${params}`, {
        headers: { 'X-MBX-APIKEY': creds.api_key },
      })
      if (!res.ok) throw new Error('Binance account fetch failed')
      const data = await res.json()

      const supported = new Set(Object.keys(CRYPTO_PAIRS))
      return ((data.balances as any[]) ?? [])
        .filter(b => supported.has(b.asset) && parseFloat(b.free) + parseFloat(b.locked) > 0)
        .map(b => {
          const qty = parseFloat(b.free) + parseFloat(b.locked)
          const priceUsd = FALLBACK_CRYPTO_USD[b.asset] ?? 0
          return {
            symbol: b.asset,
            asset_type: 'crypto' as const,
            qty,
            avg_cost_mxn: priceUsd * usdMxn,
            current_price_mxn: priceUsd * usdMxn,
            unrealized_pnl: 0,
            unrealized_pnl_pct: 0,
            broker: 'binance' as const,
          }
        })
    } catch {
      return []
    }
  }
}
