import { AlpacaBroker } from './alpaca'
import { BinanceBroker } from './binance'
import { GBMBroker } from './gbm'
import type { BrokerCredentials, BrokerInterface, BrokerName } from './types'

export * from './types'
export * from './alpaca'
export * from './binance'
export * from './gbm'
export * from './polymarket'

const brokerInstances: Record<string, BrokerInterface> = {}

export function getBroker(name: BrokerName): BrokerInterface {
  if (!brokerInstances[name]) {
    if (name === 'alpaca') brokerInstances[name] = new AlpacaBroker()
    else if (name === 'binance') brokerInstances[name] = new BinanceBroker()
    else if (name === 'gbm') brokerInstances[name] = new GBMBroker()
    else throw new Error(`Broker desconocido: ${name}`)
  }
  return brokerInstances[name]
}

export function emptyCredentials(): BrokerCredentials {
  return { api_key: '', api_secret: '', environment: 'paper' }
}
