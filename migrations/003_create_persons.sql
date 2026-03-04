-- ============================================================
-- SIGECI – Migración 003: Tablas de Personas, Familiares y Documentos
-- Ejecutar: psql -U sigeci_user -d sigeci_db -h 127.0.0.1 -f 003_create_persons.sql
-- Requiere: 001 y 002 ejecutadas previamente
-- ============================================================

-- ── Tabla: persons ───────────────────────────────────────────
-- Almacena tanto Concurrentes (centro_de_dia) como Residentes (hogar_con_centro_de_dia)
-- La diferencia está en el campo service_type
CREATE TABLE IF NOT EXISTS persons (
    id                      SERIAL PRIMARY KEY,

    -- Datos personales obligatorios
    first_name              VARCHAR(100) NOT NULL,
    last_name               VARCHAR(100) NOT NULL,
    dni                     VARCHAR(15)  UNIQUE NOT NULL,
    birth_date              DATE         NOT NULL,

    -- Nota: la edad se calcula en el servicio con:
    -- EXTRACT(YEAR FROM AGE(NOW(), birth_date)) AS age
    -- No se guarda en la tabla para evitar desactualización

    gender                  VARCHAR(20),                -- masculino, femenino, no_binario, prefiero_no_decir

    -- Domicilio legal (puede diferir del lugar de residencia en el hogar)
    address                 TEXT,
    city                    VARCHAR(100),
    province                VARCHAR(100),

    -- Contacto
    phone                   VARCHAR(50),
    photo_url               VARCHAR(500),               -- URL/ruta de la foto de perfil

    -- ── Tipo de servicio ────────────────────────────────────
    -- CORE del dominio: define si es Concurrente o Residente
    service_type            VARCHAR(30) NOT NULL,
    CONSTRAINT persons_service_type_check CHECK (
        service_type IN (
            'centro_de_dia',            -- Concurrente: va de día y vuelve a su casa
            'hogar_con_centro_de_dia'   -- Residente: vive en la institución
        )
    ),

    -- ── Fechas de ingreso y egreso ──────────────────────────
    admission_date          DATE NOT NULL,              -- fecha de ingreso a la institución
    discharge_date          DATE NULL,                  -- NULL si sigue activo
    discharge_reason        TEXT NULL,                  -- motivo del egreso (si aplica)

    -- ── CUD: Certificado Único de Discapacidad ──────────────
    -- Documento obligatorio para percibir la prestación
    cud_number              VARCHAR(50),                -- número del certificado
    cud_expiration          DATE,                       -- fecha de vencimiento (CRÍTICO para alertas)

    -- ── Datos médicos ────────────────────────────────────────
    diagnosis               TEXT,                       -- diagnóstico principal en texto libre
    health_insurance        VARCHAR(100),               -- obra social que financia la prestación
    health_insurance_number VARCHAR(50),                -- número de afiliado a la obra social
    blood_type              VARCHAR(10),                -- A+, A-, B+, B-, AB+, AB-, O+, O-
    allergies               TEXT,                       -- alergias conocidas
    dietary_restrictions    TEXT,                       -- restricciones alimentarias (relevante para el cocinero)

    -- ── Funcionalidad ────────────────────────────────────────
    mobility                VARCHAR(30),
    CONSTRAINT persons_mobility_check CHECK (
        mobility IN ('independiente', 'asistida', 'silla_de_ruedas', 'cama')
    ),

    communication           VARCHAR(30),
    CONSTRAINT persons_communication_check CHECK (
        communication IN ('verbal', 'no_verbal', 'limitada', 'signos')
    ),

    -- ── Estado ───────────────────────────────────────────────
    status                  VARCHAR(20) NOT NULL DEFAULT 'active',
    CONSTRAINT persons_status_check CHECK (
        status IN (
            'active',       -- asistiendo normalmente
            'inactive',     -- baja temporal
            'discharged',   -- egresado definitivamente
            'hospitalized'  -- internado, no asiste temporalmente
        )
    ),

    -- Observaciones libres
    notes                   TEXT,

    -- Soft delete y auditoría
    active                  BOOLEAN   NOT NULL DEFAULT true,
    created_at              TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ── Índices ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_persons_dni              ON persons(dni);
CREATE INDEX IF NOT EXISTS idx_persons_service_type     ON persons(service_type);
CREATE INDEX IF NOT EXISTS idx_persons_status           ON persons(status);
CREATE INDEX IF NOT EXISTS idx_persons_active           ON persons(active);
CREATE INDEX IF NOT EXISTS idx_persons_name             ON persons(last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_persons_cud_expiration   ON persons(cud_expiration)
    WHERE cud_expiration IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_persons_health_insurance ON persons(health_insurance);

-- ── Trigger: actualizar updated_at ───────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_persons_updated_at ON persons;
CREATE TRIGGER trg_persons_updated_at
    BEFORE UPDATE ON persons
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ── Comentarios ───────────────────────────────────────────────
COMMENT ON TABLE  persons                          IS 'Concurrentes (centro_de_dia) y Residentes (hogar_con_centro_de_dia)';
COMMENT ON COLUMN persons.service_type            IS 'Tipo de prestación: centro_de_dia=Concurrente, hogar_con_centro_de_dia=Residente';
COMMENT ON COLUMN persons.admission_date          IS 'Fecha de ingreso a la institución (no confundir con fecha de nacimiento)';
COMMENT ON COLUMN persons.discharge_date          IS 'Fecha de egreso definitivo. NULL si la persona sigue activa.';
COMMENT ON COLUMN persons.cud_number             IS 'Número del Certificado Único de Discapacidad (CUD). Obligatorio para cobertura.';
COMMENT ON COLUMN persons.cud_expiration         IS 'Vencimiento del CUD. El sistema alerta 30 días antes del vencimiento.';
COMMENT ON COLUMN persons.health_insurance       IS 'Obra social que financia la prestación (OSDE, IOMA, PAMI, etc.)';
COMMENT ON COLUMN persons.dietary_restrictions   IS 'Restricciones alimentarias. Visible para el rol cocinero.';
COMMENT ON COLUMN persons.mobility               IS 'Nivel de movilidad: independiente, asistida, silla_de_ruedas, cama';
COMMENT ON COLUMN persons.communication         IS 'Tipo de comunicación: verbal, no_verbal, limitada, signos';
COMMENT ON COLUMN persons.status                IS 'Estado actual: active=asistiendo, discharged=egresado, hospitalized=internado';
COMMENT ON COLUMN persons.active                IS 'Soft delete: false = registro archivado';

-- ============================================================
-- Vista útil para obtener la edad calculada
-- ============================================================
CREATE OR REPLACE VIEW v_persons_with_age AS
SELECT
    p.*,
    EXTRACT(YEAR FROM AGE(NOW(), p.birth_date))::INTEGER AS age,
    CASE
        WHEN p.cud_expiration IS NULL THEN 'sin_cud'
        WHEN p.cud_expiration < NOW() THEN 'vencido'
        WHEN p.cud_expiration < NOW() + INTERVAL '30 days' THEN 'por_vencer'
        ELSE 'vigente'
    END AS cud_status
FROM persons p
WHERE p.active = true;

COMMENT ON VIEW v_persons_with_age IS 'Vista de personas con edad calculada y estado del CUD. Usar en consultas de listado.';

-- ============================================================
-- Tabla: family_contacts
-- Referentes familiares / tutores legales de cada persona
-- ============================================================
CREATE TABLE IF NOT EXISTS family_contacts (
    id                  SERIAL PRIMARY KEY,
    person_id           INTEGER NOT NULL,

    -- Parentesco
    relationship        VARCHAR(50) NOT NULL,           -- madre, padre, hermano, tutor, cónyuge, otro

    -- Datos personales del contacto
    first_name          VARCHAR(100) NOT NULL,
    last_name           VARCHAR(100) NOT NULL,
    dni                 VARCHAR(15),

    -- Contacto (teléfono es obligatorio)
    phone               VARCHAR(50) NOT NULL,
    phone_secondary     VARCHAR(50),                    -- número alternativo
    email               VARCHAR(255),

    -- Domicilio del familiar
    address             TEXT,

    -- Roles del contacto (pueden ser múltiples)
    is_legal_guardian   BOOLEAN NOT NULL DEFAULT false, -- tutor legal designado por juzgado
    is_primary_contact  BOOLEAN NOT NULL DEFAULT false, -- primer contacto ante cualquier situación
    is_emergency_contact BOOLEAN NOT NULL DEFAULT false, -- contactar solo en emergencias

    -- Observaciones
    notes               TEXT,

    -- Soft delete y auditoría
    active              BOOLEAN   NOT NULL DEFAULT true,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW(),

    -- Relaciones
    CONSTRAINT fk_family_contacts_person
        FOREIGN KEY (person_id)
        REFERENCES persons(id)
        ON DELETE CASCADE
);

-- ── Índices ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_family_contacts_person    ON family_contacts(person_id);
CREATE INDEX IF NOT EXISTS idx_family_contacts_active    ON family_contacts(active);
CREATE INDEX IF NOT EXISTS idx_family_contacts_guardian  ON family_contacts(is_legal_guardian)
    WHERE is_legal_guardian = true;
CREATE INDEX IF NOT EXISTS idx_family_contacts_primary   ON family_contacts(is_primary_contact)
    WHERE is_primary_contact = true;

-- ── Trigger ───────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_family_contacts_updated_at ON family_contacts;
CREATE TRIGGER trg_family_contacts_updated_at
    BEFORE UPDATE ON family_contacts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ── Comentarios ───────────────────────────────────────────────
COMMENT ON TABLE  family_contacts                       IS 'Referentes familiares y tutores legales de concurrentes/residentes';
COMMENT ON COLUMN family_contacts.relationship          IS 'Parentesco: madre, padre, hermano/a, tutor/a, cónyuge, abuelo/a, otro';
COMMENT ON COLUMN family_contacts.is_legal_guardian     IS 'Si es tutor legal designado judicialmente (sentencia de curatela)';
COMMENT ON COLUMN family_contacts.is_primary_contact    IS 'Contacto principal para comunicaciones cotidianas';
COMMENT ON COLUMN family_contacts.is_emergency_contact  IS 'Llamar solo ante emergencias médicas o situaciones graves';

-- ============================================================
-- Tabla: person_documents
-- Documentos del legajo de cada concurrente/residente
-- ============================================================
CREATE TABLE IF NOT EXISTS person_documents (
    id              SERIAL PRIMARY KEY,
    person_id       INTEGER NOT NULL,

    -- Tipo de documento (valores estandarizados)
    document_type   VARCHAR(50) NOT NULL,
    -- Valores esperados:
    -- cud               → Certificado Único de Discapacidad
    -- dni_frente        → DNI lado frente
    -- dni_dorso         → DNI lado dorso
    -- informe_ingreso   → Informe de admisión
    -- certificado_medico → Certificado médico actualizado
    -- sentencia_curatela → Sentencia judicial de curatela (si aplica)
    -- obra_social       → Carnet o documentación de obra social
    -- foto              → Fotografía de perfil
    -- otro              → Cualquier otro documento

    -- Archivo
    file_name       VARCHAR(255),                       -- nombre original del archivo subido
    file_path       VARCHAR(500),                       -- ruta en el filesystem del servidor

    -- Vencimiento (crítico para CUD)
    expiration_date DATE NULL,

    -- Auditoría
    uploaded_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    active          BOOLEAN   NOT NULL DEFAULT true,    -- soft delete

    -- Relaciones
    CONSTRAINT fk_person_documents_person
        FOREIGN KEY (person_id)
        REFERENCES persons(id)
        ON DELETE CASCADE
);

-- ── Índices ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_person_docs_person       ON person_documents(person_id);
CREATE INDEX IF NOT EXISTS idx_person_docs_type         ON person_documents(document_type);
CREATE INDEX IF NOT EXISTS idx_person_docs_active       ON person_documents(active);
CREATE INDEX IF NOT EXISTS idx_person_docs_expiration   ON person_documents(expiration_date)
    WHERE expiration_date IS NOT NULL;

-- ── Comentarios ───────────────────────────────────────────────
COMMENT ON TABLE  person_documents                   IS 'Documentos del legajo de concurrentes y residentes';
COMMENT ON COLUMN person_documents.document_type    IS 'Categoría: cud, dni_frente, dni_dorso, informe_ingreso, etc.';
COMMENT ON COLUMN person_documents.file_path        IS 'Ruta absoluta en el servidor (ej: /var/www/sigeci/uploads/persons/1/cud.pdf)';
COMMENT ON COLUMN person_documents.expiration_date  IS 'Vencimiento del documento. Especialmente importante para el CUD.';
COMMENT ON COLUMN person_documents.active           IS 'Soft delete: false = versión anterior reemplazada por una nueva';

-- ============================================================
-- Consultas útiles de referencia (no se ejecutan, solo comentarios)
-- ============================================================

-- Ver todos los CUD vencidos:
-- SELECT p.first_name, p.last_name, p.cud_number, p.cud_expiration
-- FROM persons p
-- WHERE p.active = true
--   AND p.cud_expiration < NOW()
-- ORDER BY p.cud_expiration;

-- Ver CUD por vencer en los próximos 30 días:
-- SELECT p.first_name, p.last_name, p.cud_number, p.cud_expiration
-- FROM persons p
-- WHERE p.active = true
--   AND p.cud_expiration BETWEEN NOW() AND NOW() + INTERVAL '30 days'
-- ORDER BY p.cud_expiration;

-- Ver persona con sus familiares:
-- SELECT p.first_name, p.last_name, fc.relationship, fc.first_name AS familiar_nombre, fc.phone
-- FROM persons p
-- JOIN family_contacts fc ON fc.person_id = p.id AND fc.active = true
-- WHERE p.id = $1;

-- Estadísticas por tipo de servicio:
-- SELECT service_type, status, COUNT(*) AS total
-- FROM persons
-- WHERE active = true
-- GROUP BY service_type, status
-- ORDER BY service_type, status;

SELECT 'Migración 003_create_persons.sql ejecutada correctamente' AS resultado;
