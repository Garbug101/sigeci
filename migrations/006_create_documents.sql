-- ============================================================
-- SIGECI – Migración 006: Tabla de documentos unificada
-- Soporta documentos para employees y persons
-- ============================================================

-- Tabla unificada de documentos
CREATE TABLE IF NOT EXISTS documents (
  id               SERIAL PRIMARY KEY,
  -- Referencia al dueño del documento (uno o el otro)
  employee_id      INTEGER REFERENCES employees(id) ON DELETE CASCADE,
  person_id        INTEGER REFERENCES persons(id)   ON DELETE CASCADE,
  -- Datos del archivo
  document_type    VARCHAR(80)  NOT NULL,
  original_name    VARCHAR(255) NOT NULL,
  file_name        VARCHAR(255) NOT NULL,
  file_path        VARCHAR(500) NOT NULL,
  file_size        INTEGER,
  mime_type        VARCHAR(100),
  -- Preview para Word/Excel convertidos a PDF
  preview_path     VARCHAR(500),
  preview_ready    BOOLEAN DEFAULT false,
  -- Vencimiento (para CUD, carnet, etc.)
  expiration_date  DATE NULL,
  notes            TEXT,
  active           BOOLEAN DEFAULT true,
  uploaded_at      TIMESTAMP DEFAULT NOW(),
  created_at       TIMESTAMP DEFAULT NOW(),
  updated_at       TIMESTAMP DEFAULT NOW(),
  -- Solo uno de los dos puede estar seteado
  CONSTRAINT chk_owner CHECK (
    (employee_id IS NOT NULL AND person_id IS NULL) OR
    (employee_id IS NULL AND person_id IS NOT NULL)
  )
);

-- Índices para búsquedas rápidas
CREATE INDEX IF NOT EXISTS idx_documents_employee ON documents(employee_id) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_documents_person   ON documents(person_id)   WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_documents_type     ON documents(document_type);

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_documents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_documents_updated_at ON documents;
CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION update_documents_updated_at();
