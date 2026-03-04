-- ============================================================
-- SIGECI – Migración 001: Tabla de Usuarios del Sistema
-- Ejecutar: psql -U sigeci_user -d sigeci_db -h 127.0.0.1 -f 001_create_users.sql
-- ============================================================

-- Extensión para UUID (por si se necesita en el futuro)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Tabla: users ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,

    -- Credenciales
    email           VARCHAR(255) UNIQUE NOT NULL,
    password        VARCHAR(255) NOT NULL,               -- bcrypt hash, nunca texto plano

    -- Datos de presentación
    name            VARCHAR(100) NOT NULL,               -- nombre para mostrar en la UI

    -- Rol dentro del sistema
    role            VARCHAR(30) NOT NULL,
    CONSTRAINT users_role_check CHECK (
        role IN (
            'administrador',
            'administrativo',
            'profesional',
            'enfermero',
            'cocinero',
            'chofer',
            'mantenimiento'
        )
    ),

    -- Relación opcional con la tabla employees (se agrega vía FK más abajo)
    -- Se deja como INTEGER NULL para poder crearlo antes que employees
    employee_id     INTEGER NULL,

    -- Estado y auditoría
    active          BOOLEAN     DEFAULT true,
    last_login      TIMESTAMP   NULL,
    created_at      TIMESTAMP   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP   NOT NULL DEFAULT NOW()
);

-- ── Índices ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_email      ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role       ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_active     ON users(active);
CREATE INDEX IF NOT EXISTS idx_users_employee   ON users(employee_id);

-- ── Trigger: actualizar updated_at automáticamente ────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ── Comentarios de columnas ───────────────────────────────────
COMMENT ON TABLE  users                IS 'Usuarios con acceso al sistema SIGECI';
COMMENT ON COLUMN users.email          IS 'Email único, usado como username para login';
COMMENT ON COLUMN users.password       IS 'Hash bcrypt de la contraseña (nunca texto plano)';
COMMENT ON COLUMN users.name           IS 'Nombre completo para mostrar en la interfaz';
COMMENT ON COLUMN users.role           IS 'Rol que determina los permisos de acceso';
COMMENT ON COLUMN users.employee_id    IS 'FK a employees.id (se activa después de la migración 002)';
COMMENT ON COLUMN users.active         IS 'Soft delete: false = usuario desactivado, no puede loguearse';
COMMENT ON COLUMN users.last_login     IS 'Timestamp del último login exitoso';

-- ── Seed: usuario administrador inicial ───────────────────────
-- Contraseña: Admin123!
-- Hash bcrypt generado con saltRounds=12
-- Para regenerar: node -e "const b=require('bcryptjs'); b.hash('Admin123!',12).then(console.log)"
INSERT INTO users (email, password, name, role, active)
VALUES (
    'admin@sigeci.com',
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewqDQtJnVJ8zEhXS',
    'Administrador SIGECI',
    'administrador',
    true
)
ON CONFLICT (email) DO NOTHING;

-- ⭐ Para agregar la FK a employees después de crear esa tabla:
-- ALTER TABLE users
--   ADD CONSTRAINT fk_users_employee
--   FOREIGN KEY (employee_id) REFERENCES employees(id)
--   ON DELETE SET NULL;

SELECT 'Migración 001_create_users.sql ejecutada correctamente' AS resultado;
