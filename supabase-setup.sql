-- ============================================================
-- TAW App — Script de inicialización de Supabase
-- Ejecutar en: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- 1. TABLA PRINCIPAL DE REGISTROS
-- ============================================================
CREATE TABLE IF NOT EXISTS warehouse_records (
  id           TEXT        PRIMARY KEY,
  timestamp    TIMESTAMPTZ NOT NULL DEFAULT now(),
  order_id     TEXT        NOT NULL,
  dealer       TEXT        NOT NULL,
  operator     TEXT        NOT NULL,
  date         TEXT        NOT NULL,
  barcode      TEXT        NOT NULL,
  status       TEXT        NOT NULL,
  status_label TEXT        NOT NULL,
  photo_url    TEXT        DEFAULT ''
);

-- Índices para mejorar velocidad de filtrado por pedido y fecha
CREATE INDEX IF NOT EXISTS idx_wh_order_id  ON warehouse_records (order_id);
CREATE INDEX IF NOT EXISTS idx_wh_timestamp ON warehouse_records (timestamp DESC);


-- 2. SEGURIDAD — Row Level Security (RLS)
-- ============================================================
ALTER TABLE warehouse_records ENABLE ROW LEVEL SECURITY;

-- Los trabajadores (anónimos, acceso por QR) solo pueden INSERTAR
CREATE POLICY "workers_insert" ON warehouse_records
  FOR INSERT TO anon
  WITH CHECK (true);

-- El administrador (autenticado con Supabase Auth) puede leer, actualizar y borrar
CREATE POLICY "admin_select" ON warehouse_records
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "admin_delete" ON warehouse_records
  FOR DELETE TO authenticated
  USING (true);

CREATE POLICY "admin_update" ON warehouse_records
  FOR UPDATE TO authenticated
  USING (true);


-- 3. STORAGE — Bucket de fotos
-- ============================================================
-- IMPORTANTE: Esto NO se puede hacer con SQL directamente.
-- Ve a: Supabase Dashboard > Storage > New Bucket
--   Nombre: warehouse-photos
--   Público: SÍ (marcar "Public bucket")
--
-- Luego en Storage > Policies añade:
--   - INSERT para rol anon (trabajadores suben fotos)
--   - SELECT para todos (URLs públicas accesibles)


-- 4. USUARIO ADMINISTRADOR
-- ============================================================
-- Ve a: Supabase Dashboard > Authentication > Users > Add user
--   Email: tu-email@empresa.com
--   Password: contraseña segura
-- Con ese email y contraseña podrás hacer login en /dashboard
