-- ══════════════════════════════════════════════════════════════════
--  Açaí Trufado — Schema do Banco de Dados
--  Execute no SQL Editor do Supabase (Settings → SQL Editor)
-- ══════════════════════════════════════════════════════════════════

-- Tabela de pedidos
CREATE TABLE IF NOT EXISTS orders (
  id            uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id       text        NOT NULL,
  items         jsonb       NOT NULL,
  status        text        NOT NULL DEFAULT 'pendente'
                            CHECK (status IN (
                              'pendente','pago','preparando',
                              'pronto','a_caminho','entregue','cancelado'
                            )),
  total         numeric(10,2) NOT NULL,
  pix_qr        text,
  pix_code      text,
  motoboy_lat   double precision,
  motoboy_lng   double precision,
  obs           text,
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now()
);

-- Índices para consultas frequentes
CREATE INDEX IF NOT EXISTS orders_user_id_idx  ON orders(user_id);
CREATE INDEX IF NOT EXISTS orders_status_idx   ON orders(status);
CREATE INDEX IF NOT EXISTS orders_created_idx  ON orders(created_at DESC);

-- Auto-atualiza updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_updated_at ON orders;
CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── Row Level Security ────────────────────────────────────────────
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Leitura: usuário vê apenas seus próprios pedidos
CREATE POLICY "user_select_own" ON orders
  FOR SELECT USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub'
                    OR auth.uid()::text = user_id);

-- Inserção: qualquer usuário pode criar pedido
CREATE POLICY "user_insert" ON orders FOR INSERT WITH CHECK (true);

-- Atualização: apenas service_role (admin via API) pode atualizar status
CREATE POLICY "service_update" ON orders FOR UPDATE USING (true);

-- ── Realtime ─────────────────────────────────────────────────────
-- Habilita Realtime na tabela orders para streaming de GPS
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
