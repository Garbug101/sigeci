-- ============================================================
-- Migración 007: Sistema de carpetas para documentos
-- ============================================================

-- Tabla de carpetas de documentos
CREATE TABLE IF NOT EXISTS document_folders (
    id          SERIAL PRIMARY KEY,
    entity_type VARCHAR(20)  NOT NULL CHECK (entity_type IN ('employee', 'person')),
    entity_id   INTEGER      NOT NULL,
    name        VARCHAR(255) NOT NULL,
    parent_id   INTEGER      NULL REFERENCES document_folders(id) ON DELETE CASCADE,
    active      BOOLEAN      DEFAULT true,
    created_at  TIMESTAMP    DEFAULT NOW(),
    updated_at  TIMESTAMP    DEFAULT NOW()
);

-- Índices para búsqueda eficiente
CREATE INDEX IF NOT EXISTS idx_document_folders_entity
    ON document_folders(entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_document_folders_parent
    ON document_folders(parent_id);

-- Agregar columna folder_id a la tabla documents si no existe
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'documents'
        AND column_name = 'folder_id'
    ) THEN
        ALTER TABLE documents
        ADD COLUMN folder_id INTEGER NULL
        REFERENCES document_folders(id) ON DELETE SET NULL;

        CREATE INDEX IF NOT EXISTS idx_documents_folder
            ON documents(folder_id);

        RAISE NOTICE 'Columna folder_id agregada a documents';
    ELSE
        RAISE NOTICE 'Columna folder_id ya existe en documents';
    END IF;
END $$;

-- Trigger para updated_at en document_folders
CREATE OR REPLACE FUNCTION update_document_folders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_document_folders_updated_at ON document_folders;
CREATE TRIGGER trg_document_folders_updated_at
    BEFORE UPDATE ON document_folders
    FOR EACH ROW
    EXECUTE FUNCTION update_document_folders_updated_at();

-- Verificación final
DO $$
DECLARE
    folder_count INTEGER;
    col_exists   BOOLEAN;
BEGIN
    SELECT COUNT(*) INTO folder_count FROM document_folders;
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'documents' AND column_name = 'folder_id'
    ) INTO col_exists;

    RAISE NOTICE '=== Migración 007 completada ===';
    RAISE NOTICE 'Tabla document_folders: OK (% registros)', folder_count;
    RAISE NOTICE 'Columna documents.folder_id: %', CASE WHEN col_exists THEN 'OK' ELSE 'ERROR' END;
END $$;
