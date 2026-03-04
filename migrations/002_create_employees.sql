-- ============================================================
-- SIGECI – Migración 002: Tablas de Empleados y Documentos
-- Ejecutar: psql -U sigeci_user -d sigeci_db -h 127.0.0.1 -f 002_create_employees.sql
-- Requiere: 001_create_users.sql ejecutada previamente
-- ============================================================

-- ── Tabla: employees ─────────────────────────────────────────
-- Almacena tanto empleados activos como aspirantes
-- Los aspirantes tienen status='aspirante' y employment_type='aspirante'
-- Los aspirantes NUNCA tienen usuario del sistema (has_system_access=false)
CREATE TABLE IF NOT EXISTS employees (
    id                      SERIAL PRIMARY KEY,

    -- Datos personales
    first_name              VARCHAR(100) NOT NULL,
    last_name               VARCHAR(100) NOT NULL,
    dni                     VARCHAR(15)  UNIQUE NOT NULL,
    birth_date              DATE,
    gender                  VARCHAR(20),                -- masculino, femenino, no_binario, prefiero_no_decir

    -- Domicilio
    address                 TEXT,
    city                    VARCHAR(100),
    province                VARCHAR(100),

    -- Contacto
    phone                   VARCHAR(50),
    email                   VARCHAR(255),

    -- Datos laborales
    position                VARCHAR(100) NOT NULL,      -- cargo: psicólogo, enfermero, cocinero, etc.
    department              VARCHAR(50),                -- área: salud, administración, servicios, transporte, mantenimiento
    hire_date               DATE,                       -- NULL si es aspirante (aún no ingresó)
    employment_type         VARCHAR(30),
    CONSTRAINT employees_employment_type_check CHECK (
        employment_type IN ('planta', 'contrato', 'monotributo', 'aspirante')
    ),

    -- Estado del empleado
    status                  VARCHAR(20) NOT NULL DEFAULT 'active',
    CONSTRAINT employees_status_check CHECK (
        status IN ('active', 'inactive', 'aspirante', 'licencia')
    ),

    -- Acceso al sistema SIGECI
    -- Los aspirantes SIEMPRE tienen este campo en false
    has_system_access       BOOLEAN DEFAULT false,

    -- Datos fiscales
    cuit                    VARCHAR(15),
    cuil                    VARCHAR(15),

    -- Cobertura médica propia (no la de los concurrentes)
    health_insurance        VARCHAR(100),

    -- Contacto de emergencia
    emergency_contact_name  VARCHAR(100),
    emergency_contact_phone VARCHAR(50),

    -- Observaciones libres
    notes                   TEXT,

    -- Soft delete y auditoría
    active                  BOOLEAN   NOT NULL DEFAULT true,
    created_at              TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ── Índices ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_employees_dni        ON employees(dni);
CREATE INDEX IF NOT EXISTS idx_employees_status     ON employees(status);
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department);
CREATE INDEX IF NOT EXISTS idx_employees_active     ON employees(active);
CREATE INDEX IF NOT EXISTS idx_employees_name       ON employees(last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_employees_type       ON employees(employment_type);

-- ── Trigger: actualizar updated_at ───────────────────────────
-- La función update_updated_at_column() ya fue creada en la migración 001.
-- Si se ejecuta esta migración sola, crearla aquí:
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_employees_updated_at ON employees;
CREATE TRIGGER trg_employees_updated_at
    BEFORE UPDATE ON employees
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ── Comentarios ───────────────────────────────────────────────
COMMENT ON TABLE  employees                     IS 'Personal de la institución: empleados activos y aspirantes';
COMMENT ON COLUMN employees.position            IS 'Cargo profesional: psicólogo, enfermero, cocinero, etc.';
COMMENT ON COLUMN employees.department          IS 'Área: salud, administración, servicios, transporte, mantenimiento';
COMMENT ON COLUMN employees.hire_date           IS 'Fecha de ingreso efectivo. NULL si es aspirante.';
COMMENT ON COLUMN employees.employment_type     IS 'planta=relación de dependencia, contrato=temporal, monotributo=factura, aspirante=candidato';
COMMENT ON COLUMN employees.status             IS 'active=en funciones, inactive=dado de baja, aspirante=candidato, licencia=ausente temporalmente';
COMMENT ON COLUMN employees.has_system_access  IS 'Si true, el empleado tiene un usuario en la tabla users. Aspirantes siempre false.';
COMMENT ON COLUMN employees.notes              IS 'Observaciones libres: historial, situaciones especiales, etc.';
COMMENT ON COLUMN employees.active             IS 'Soft delete: false = registro archivado, no aparece en listados normales';

-- ── Agregar FK en users → employees (ahora que employees existe) ──
ALTER TABLE users
    DROP CONSTRAINT IF EXISTS fk_users_employee;

ALTER TABLE users
    ADD CONSTRAINT fk_users_employee
    FOREIGN KEY (employee_id)
    REFERENCES employees(id)
    ON DELETE SET NULL;

-- ============================================================
-- Tabla: employee_documents
-- Documentos del legajo de cada empleado
-- ============================================================
CREATE TABLE IF NOT EXISTS employee_documents (
    id              SERIAL PRIMARY KEY,
    employee_id     INTEGER NOT NULL,

    -- Tipo de documento (usar valores estandarizados)
    document_type   VARCHAR(50) NOT NULL,
    -- Valores esperados:
    -- dni_frente, dni_dorso, titulo, cv, antecedentes,
    -- aptitud_fisica, contrato, declaracion_jurada, foto, otro

    -- Archivo
    file_name       VARCHAR(255),                       -- nombre original del archivo
    file_path       VARCHAR(500),                       -- ruta en el filesystem del servidor

    -- Vencimiento (para documentos que expiran: aptitud física, etc.)
    expiration_date DATE NULL,

    -- Auditoría
    uploaded_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    active          BOOLEAN   NOT NULL DEFAULT true,    -- soft delete

    -- Relaciones
    CONSTRAINT fk_employee_documents_employee
        FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE CASCADE
);

-- ── Índices ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_emp_docs_employee    ON employee_documents(employee_id);
CREATE INDEX IF NOT EXISTS idx_emp_docs_type        ON employee_documents(document_type);
CREATE INDEX IF NOT EXISTS idx_emp_docs_active      ON employee_documents(active);
CREATE INDEX IF NOT EXISTS idx_emp_docs_expiration  ON employee_documents(expiration_date)
    WHERE expiration_date IS NOT NULL;

-- ── Comentarios ───────────────────────────────────────────────
COMMENT ON TABLE  employee_documents                  IS 'Documentos del legajo de cada empleado/aspirante';
COMMENT ON COLUMN employee_documents.document_type   IS 'Categoría del documento: dni_frente, titulo, cv, aptitud_fisica, etc.';
COMMENT ON COLUMN employee_documents.file_path       IS 'Ruta absoluta en el servidor donde está guardado el archivo';
COMMENT ON COLUMN employee_documents.expiration_date IS 'Fecha de vencimiento (para aptitud física, contratos con plazo, etc.)';
COMMENT ON COLUMN employee_documents.active          IS 'Soft delete: false = documento archivado/reemplazado';

SELECT 'Migración 002_create_employees.sql ejecutada correctamente' AS resultado;
