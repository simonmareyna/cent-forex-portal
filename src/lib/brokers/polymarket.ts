const GAMMA_API = 'https://gamma-api.polymarket.com'

export interface PolymarketMarket {
  id: string
  question: string
  description: string
  end_date_iso: string | null
  volume: number
  liquidity: number
  yes_price: number
  no_price: number
  status: 'open' | 'closed' | 'resolved'
  category: string
  image: string
}

export async function getActiveMarkets(limit = 20): Promise<PolymarketMarket[]> {
  try {
    const res = await fetch(
      `${GAMMA_API}/markets?limit=${limit}&active=true&closed=false&order=volume&ascending=false`,
      { next: { revalidate: 300 } }
    )
    if (!res.ok) throw new Error(`Polymarket API ${res.status}`)
    const data: any[] = await res.json()

    return data.map(m => ({
      id: m.id ?? m.conditionId ?? '',
      question: m.question ?? m.title ?? '',
      description: m.description ?? '',
      end_date_iso: m.endDateIso ?? m.end_date_iso ?? null,
      volume: parseFloat(m.volume ?? 0),
      liquidity: parseFloat(m.liquidity ?? 0),
      yes_price: parseFloat(m.outcomePrices?.[0] ?? m.bestBid ?? 0.5),
      no_price: parseFloat(m.outcomePrices?.[1] ?? (1 - (m.bestBid ?? 0.5))),
      status: m.active ? 'open' : (m.resolved ? 'resolved' : 'closed'),
      category: m.category ?? '',
      image: m.image ?? '',
    }))
  } catch {
    return FALLBACK_MARKETS
  }
}

export async function getMarket(id: string): Promise<PolymarketMarket | null> {
  try {
    const res = await fetch(`${GAMMA_API}/markets/${id}`, { next: { revalidate: 60 } })
    if (!res.ok) return null
    const m = await res.json()
    return {
      id: m.id ?? id,
      question: m.question ?? '',
      description: m.description ?? '',
      end_date_iso: m.endDateIso ?? null,
      volume: parseFloat(m.volume ?? 0),
      liquidity: parseFloat(m.liquidity ?? 0),
      yes_price: parseFloat(m.outcomePrices?.[0] ?? 0.5),
      no_price: parseFloat(m.outcomePrices?.[1] ?? 0.5),
      status: m.active ? 'open' : 'closed',
      category: m.category ?? '',
      image: m.image ?? '',
    }
  } catch {
    return null
  }
}

const FALLBACK_MARKETS: PolymarketMarket[] = [
  {
    id: 'demo-1',
    question: '¿Ganará el partido demócrata las elecciones de 2026?',
    description: 'Mercado de predicción sobre las elecciones de mitad de período.',
    end_date_iso: '2026-11-03T00:00:00Z',
    volume: 2500000,
    liquidity: 800000,
    yes_price: 0.42,
    no_price: 0.58,
    status: 'open',
    category: 'Politics',
    image: '',
  },
  {
    id: 'demo-2',
    question: '¿Bitcoin superará $150,000 USD antes de fin de 2025?',
    description: 'Precio spot de BTC en cualquier exchange principal.',
    end_date_iso: '2025-12-31T00:00:00Z',
    volume: 5200000,
    liquidity: 1800000,
    yes_price: 0.61,
    no_price: 0.39,
    status: 'open',
    category: 'Crypto',
    image: '',
  },
  {
    id: 'demo-3',
    question: '¿La Fed recortará tasas en su reunión de septiembre 2025?',
    description: 'Basado en la decisión de la Reserva Federal de EE.UU.',
    end_date_iso: '2025-09-18T00:00:00Z',
    volume: 3100000,
    liquidity: 950000,
    yes_price: 0.74,
    no_price: 0.26,
    status: 'open',
    category: 'Finance',
    image: '',
  },
]
