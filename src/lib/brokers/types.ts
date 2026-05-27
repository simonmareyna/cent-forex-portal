export type AssetType = 'forex' | 'crypto' | 'stock_us' | 'stock_mx' | 'polymarket'
export type BrokerName = 'alpaca' | 'binance' | 'gbm' | 'internal'
export type OrderSide = 'buy' | 'sell'
export type OrderType = 'market' | 'limit'
export type OrderStatus = 'pending' | 'filled' | 'cancelled' | 'partial'
export type Environment = 'paper' | 'live'

export interface BrokerCredentials {
  api_key: string
  api_secret: string
  environment: Environment
}

export interface BrokerQuote {
  symbol: string
  name: string
  price_mxn: number
  price_usd: number
  change_pct_24h: number
  volume_24h: number
  asset_type: AssetType
  broker: BrokerName
}

export interface BrokerOrder {
  symbol: string
  side: OrderSide
  qty: number
  type: OrderType
  limit_price?: number
  asset_type: AssetType
}

export interface BrokerOrderResult {
  order_id: string
  status: OrderStatus
  filled_qty: number
  avg_price_mxn: number
  broker: BrokerName
}

export interface BrokerPosition {
  symbol: string
  asset_type: AssetType
  qty: number
  avg_cost_mxn: number
  current_price_mxn: number
  unrealized_pnl: number
  unrealized_pnl_pct: number
  broker: BrokerName
}

export interface BrokerInterface {
  getQuotes(symbols: string[], creds?: BrokerCredentials): Promise<BrokerQuote[]>
  placeOrder(order: BrokerOrder, creds: BrokerCredentials): Promise<BrokerOrderResult>
  getPositions(creds: BrokerCredentials): Promise<BrokerPosition[]>
}
