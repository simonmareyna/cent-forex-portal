-- ============================================================
-- CENT Multi-Asset Platform — Migration
-- Agrega soporte para Crypto, Acciones y Polymarket
-- Ejecutar DESPUÉS de forex-migration.sql
-- ============================================================

-- ----------------------------------------------------------------
-- 1. asset_holdings — posiciones flexibles por usuario y activo
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asset_holdings (
  id                  UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id             UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  asset_type          TEXT NOT NULL CHECK (asset_type IN ('forex','crypto','stock_us','stock_mx','polymarket')),
  symbol              TEXT NOT NULL,
  nombre              TEXT,
  cantidad            NUMERIC(20, 8) NOT NULL DEFAULT 0,
  precio_promedio_mxn NUMERIC(20, 4),
  broker              TEXT,
  updated_at          TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, asset_type, symbol)
);

ALTER TABLE asset_holdings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "holdings_own" ON asset_holdings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "holdings_service" ON asset_holdings
  FOR ALL TO service_role USING (true);

-- ----------------------------------------------------------------
-- 2. Extender forex_operaciones con asset_type, broker, order_id
-- ----------------------------------------------------------------
ALTER TABLE forex_operaciones
  ADD COLUMN IF NOT EXISTS asset_type TEXT DEFAULT 'forex',
  ADD COLUMN IF NOT EXISTS symbol     TEXT,
  ADD COLUMN IF NOT EXISTS broker     TEXT,
  ADD COLUMN IF NOT EXISTS order_id   TEXT,
  ADD COLUMN IF NOT EXISTS status     TEXT DEFAULT 'filled'
    CHECK (status IN ('pending','filled','cancelled'));

-- ----------------------------------------------------------------
-- 3. broker_connections — credenciales de brokers por usuario
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS broker_connections (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  broker       TEXT NOT NULL CHECK (broker IN ('alpaca','binance','gbm')),
  api_key      TEXT,
  api_secret   TEXT,
  environment  TEXT DEFAULT 'paper' CHECK (environment IN ('paper','live')),
  is_active    BOOLEAN DEFAULT true,
  connected_at TIMESTAMPTZ DEFAULT now(),
  last_sync    TIMESTAMPTZ,
  UNIQUE(user_id, broker)
);

ALTER TABLE broker_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "broker_own" ON broker_connections
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "broker_service" ON broker_connections
  FOR ALL TO service_role USING (true);

-- ----------------------------------------------------------------
-- 4. polymarket_virtual — apuestas virtuales en mercados reales
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS polymarket_virtual (
  id             UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  market_id      TEXT NOT NULL,
  market_title   TEXT NOT NULL,
  outcome        TEXT NOT NULL CHECK (outcome IN ('YES','NO')),
  shares         NUMERIC(20, 4) NOT NULL,
  precio_entrada NUMERIC(5, 4) NOT NULL,
  mxn_apostado   NUMERIC(14, 2) NOT NULL,
  status         TEXT DEFAULT 'open' CHECK (status IN ('open','won','lost','resolved')),
  resolved_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE polymarket_virtual ENABLE ROW LEVEL SECURITY;

CREATE POLICY "polymarket_own" ON polymarket_virtual
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "polymarket_service" ON polymarket_virtual
  FOR ALL TO service_role USING (true);

-- ----------------------------------------------------------------
-- 5. Índices
-- ----------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_asset_holdings_user ON asset_holdings(user_id);
CREATE INDEX IF NOT EXISTS idx_asset_holdings_type ON asset_holdings(user_id, asset_type);
CREATE INDEX IF NOT EXISTS idx_broker_connections_user ON broker_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_polymarket_user ON polymarket_virtual(user_id);
CREATE INDEX IF NOT EXISTS idx_forex_operaciones_asset ON forex_operaciones(user_id, asset_type);
