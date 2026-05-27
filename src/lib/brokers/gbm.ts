import type { BrokerCredentials, BrokerInterface, BrokerOrder, BrokerOrderResult, BrokerPosition, BrokerQuote } from './types'

const GBM_ERROR = 'GBM+ API en trámite — disponible próximamente'

// Precios de referencia BMV (MXN) para fallback UI
export const FALLBACK_MX_STOCKS_MXN: Record<string, { price: number; name: string }> = {
  'AMXL':      { price: 14.20,  name: 'América Móvil' },
  'WALMEX':    { price: 39.80,  name: 'Walmart de México' },
  'FEMSAUBD':  { price: 82.50,  name: 'FEMSA' },
  'GFNORTEO':  { price: 138.30, name: 'Banorte' },
  'BSMXB':     { price: 43.10,  name: 'Banco del Bajío' },
  'VOLARA':    { price: 18.60,  name: 'Volaris' },
  'ALPEKA':    { price: 22.40,  name: 'Alpek' },
  'GRUMAB':    { price: 255.00, name: 'Gruma' },
  'KOFUBL':    { price: 135.00, name: 'Coca-Cola FEMSA' },
  'PINFRA':    { price: 188.00, name: 'Pinfra' },
}

export class GBMBroker implements BrokerInterface {
  async getQuotes(symbols: string[]): Promise<BrokerQuote[]> {
    // GBM+ no tiene API pública — retorna precios de referencia
    return symbols.map(sym => {
      const ref = FALLBACK_MX_STOCKS_MXN[sym]
      return {
        symbol: sym,
        name: ref?.name ?? sym,
        price_mxn: ref?.price ?? 0,
        price_usd: 0,
        change_pct_24h: 0,
        volume_24h: 0,
        asset_type: 'stock_mx' as const,
        broker: 'gbm' as const,
      }
    })
  }

  async placeOrder(_order: BrokerOrder, _creds: BrokerCredentials): Promise<BrokerOrderResult> {
    throw new Error(GBM_ERROR)
  }

  async getPositions(_creds: BrokerCredentials): Promise<BrokerPosition[]> {
    throw new Error(GBM_ERROR)
  }
}
