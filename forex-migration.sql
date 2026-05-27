-- ============================================================
-- CENT Forex Portal — Migración de base de datos
-- Ejecutar en Supabase SQL Editor del proyecto xixlkxegtcbrglhophdx
-- ============================================================

-- 1. Perfil Forex por usuario
CREATE TABLE IF NOT EXISTS forex_users (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre       TEXT NOT NULL DEFAULT '',
  email        TEXT NOT NULL UNIQUE,
  empresa_id   UUID REFERENCES empresas(id) ON DELETE SET NULL,
  tipo         TEXT NOT NULL CHECK (tipo IN ('ciente_plus', 'publico')) DEFAULT 'publico',
  activo       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_forex_users_email ON forex_users(email);

-- 2. Cuenta / saldo virtual por usuario
CREATE TABLE IF NOT EXISTS forex_cuentas (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL UNIQUE REFERENCES forex_users(id) ON DELETE CASCADE,
  saldo_mxn      NUMERIC(14,4) NOT NULL DEFAULT 10000,
  saldo_usd      NUMERIC(14,6) NOT NULL DEFAULT 0,
  saldo_eur      NUMERIC(14,6) NOT NULL DEFAULT 0,
  saldo_gbp      NUMERIC(14,6) NOT NULL DEFAULT 0,
  saldo_cad      NUMERIC(14,6) NOT NULL DEFAULT 0,
  saldo_inicial  NUMERIC(14,2) NOT NULL DEFAULT 10000,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Historial de operaciones
CREATE TABLE IF NOT EXISTS forex_operaciones (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES forex_users(id) ON DELETE CASCADE,
  tipo              TEXT NOT NULL CHECK (tipo IN ('compra', 'venta')),
  divisa_base       TEXT NOT NULL,
  divisa_cotizada   TEXT NOT NULL DEFAULT 'MXN',
  cantidad_gastada  NUMERIC(14,6) NOT NULL,
  cantidad_recibida NUMERIC(14,6) NOT NULL,
  tasa_usada        NUMERIC(12,6) NOT NULL,
  mxn_equivalente   NUMERIC(14,2) NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_forex_ops_user ON forex_operaciones(user_id, created_at DESC);

-- ── RLS ──────────────────────────────────────────────────────

ALTER TABLE forex_users       ENABLE ROW LEVEL SECURITY;
ALTER TABLE forex_cuentas     ENABLE ROW LEVEL SECURITY;
ALTER TABLE forex_operaciones ENABLE ROW LEVEL SECURITY;

-- Cada usuario solo ve y modifica sus propios registros
CREATE POLICY "forex_users_own"  ON forex_users
  FOR ALL USING (id = auth.uid());

CREATE POLICY "forex_cuentas_own" ON forex_cuentas
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "forex_ops_own" ON forex_operaciones
  FOR ALL USING (user_id = auth.uid());

-- Service role puede leer todo (para routes server-side con service_role_key)
CREATE POLICY "forex_users_service"  ON forex_users
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "forex_cuentas_service" ON forex_cuentas
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "forex_ops_service" ON forex_operaciones
  FOR ALL TO service_role USING (true) WITH CHECK (true);
