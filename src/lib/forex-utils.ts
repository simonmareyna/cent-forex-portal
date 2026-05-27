// ── Multi-asset types ──────────────────────────────────────────
export type AssetType = 'forex' | 'crypto' | 'stock_us' | 'stock_mx' | 'polymarket'

export const CRYPTO_ASSETS: Array<{ symbol: string; name: string; binance_pair: string; icon: string }> = [
  { symbol: 'BTC', name: 'Bitcoin',  binance_pair: 'BTCUSDT', icon: '₿' },
  { symbol: 'ETH', name: 'Ethereum', binance_pair: 'ETHUSDT', icon: 'Ξ' },
  { symbol: 'SOL', name: 'Solana',   binance_pair: 'SOLUSDT', icon: '◎' },
  { symbol: 'BNB', name: 'BNB',      binance_pair: 'BNBUSDT', icon: '⬡' },
  { symbol: 'XRP', name: 'XRP',      binance_pair: 'XRPUSDT', icon: '✕' },
]

export const US_STOCKS = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL', 'AMZN', 'META', 'SPY', 'QQQ', 'NFLX']
export const MX_STOCKS = ['AMXL', 'WALMEX', 'FEMSAUBD', 'GFNORTEO', 'BSMXB']

export const FALLBACK_CRYPTO_MXN: Record<string, number> = {
  BTC: 1_750_000, ETH: 83_000, SOL: 3_200, BNB: 13_000, XRP: 28,
}

// ── Forex currencies ───────────────────────────────────────────
export const CURRENCIES: Record<string, string> = {
  USD: 'Dólar Americano',
  EUR: 'Euro',
  GBP: 'Libra Esterlina',
  CAD: 'Dólar Canadiense',
  JPY: 'Yen Japonés',
  CHF: 'Franco Suizo',
  AUD: 'Dólar Australiano',
  BRL: 'Real Brasileño',
  CLP: 'Peso Chileno',
  CNY: 'Yuan Chino',
  HKD: 'Dólar Hong Kong',
  SEK: 'Corona Sueca',
  NZD: 'Dólar Neozelandés',
  SGD: 'Dólar Singapurense',
}

export const MAIN_PAIRS = ['USD', 'EUR', 'GBP', 'CAD'] as const
export type MainPair = typeof MAIN_PAIRS[number]

export const PAIR_META: Record<string, { flag: string; bg: string }> = {
  USD: { flag: '🇺🇸', bg: '#0d2035' },
  EUR: { flag: '🇪🇺', bg: '#0d1535' },
  GBP: { flag: '🇬🇧', bg: '#1d0d35' },
  CAD: { flag: '🇨🇦', bg: '#350d0d' },
  MXN: { flag: '🇲🇽', bg: '#0d2010' },
}

// Fallback rates (MXN por 1 unidad) — usados si Frankfurter no está disponible
export const FALLBACK_RATES: Record<string, number> = {
  USD: 17.42, EUR: 19.08, GBP: 22.54, CAD: 12.61,
  JPY: 0.1138, CHF: 20.31, AUD: 11.18, BRL: 3.12,
  CLP: 0.0185, CNY: 2.38, HKD: 2.24, SEK: 1.68,
  NZD: 10.33, SGD: 13.19,
}

export interface ForexCuenta {
  id: string
  user_id: string
  saldo_mxn: number
  saldo_usd: number
  saldo_eur: number
  saldo_gbp: number
  saldo_cad: number
  saldo_inicial: number
  updated_at: string
  created_at: string
}

export interface ForexOperacion {
  id: string
  user_id: string
  tipo: 'compra' | 'venta'
  divisa_base: string
  divisa_cotizada: string
  cantidad_gastada: number
  cantidad_recibida: number
  tasa_usada: number
  mxn_equivalente: number
  created_at: string
}

export interface ForexUser {
  id: string
  nombre: string
  email: string
  empresa_id: string | null
  tipo: 'ciente_plus' | 'publico'
  activo: boolean
  created_at: string
}

/** Calcula el valor total del portafolio en MXN */
export function calcTotalMXN(cuenta: ForexCuenta, rates: Record<string, number>): number {
  const r = (c: string) => c === 'MXN' ? 1 : (rates[c] ?? FALLBACK_RATES[c] ?? 0)
  return (
    cuenta.saldo_mxn +
    cuenta.saldo_usd * r('USD') +
    cuenta.saldo_eur * r('EUR') +
    cuenta.saldo_gbp * r('GBP') +
    cuenta.saldo_cad * r('CAD')
  )
}

/** Formatea un número como pesos mexicanos */
export function fmtMXN(n: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN', minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n)
}

/** Genera serie histórica sintética alrededor de una tasa base */
export function makeFallbackHistory(from: string, days: number): Record<string, { MXN: number }> {
  const base  = FALLBACK_RATES[from] ?? 17.42
  const today = new Date()
  const hist: Record<string, { MXN: number }> = {}
  for (let i = days; i >= 1; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key   = d.toISOString().slice(0, 10)
    const noise = base * (1 + (Math.sin(i * 1.3) * 0.004 + (Math.random() - 0.5) * 0.005))
    hist[key] = { MXN: parseFloat(noise.toFixed(4)) }
  }
  return hist
}
