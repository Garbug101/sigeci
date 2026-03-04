-- ============================================================
-- SIGECI – Migración 004: Agregar tipos pasante/becario y photo_url
-- Ejecutar después de 003_create_persons.sql
-- ============================================================

-- ── 1. Ampliar el CHECK de employment_type en employees ───────
-- Eliminar constraint viejo y crear uno nuevo con los 4 tipos
ALTER TABLE employees
  DROP CONSTRAINT IF EXISTS employees_employment_type_check;

ALTER TABLE employees
  ADD CONSTRAINT employees_employment_type_check
  CHECK (employment_type IN ('planta', 'contrato', 'monotributo', 'aspirante', 'pasante', 'becario'));

-- ── 2. Ampliar el CHECK de status en employees ────────────────
ALTER TABLE employees
  DROP CONSTRAINT IF EXISTS employees_status_check;

ALTER TABLE employees
  ADD CONSTRAINT employees_status_check
  CHECK (status IN ('active', 'inactive', 'aspirante', 'licencia', 'pasante', 'becario'));

-- ── 3. Agregar columna photo_url a employees ─────────────────
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS photo_url VARCHAR(500) NULL;

COMMENT ON COLUMN employees.photo_url IS 'URL o path de la foto del empleado. Base64 o ruta en /uploads/';

-- ── 4. Agregar columna photo_url a persons ───────────────────
-- (ya debería existir por la migración 003, pero por si acaso)
ALTER TABLE persons
  ADD COLUMN IF NOT EXISTS photo_url VARCHAR(500) NULL;

COMMENT ON COLUMN persons.photo_url IS 'URL o path de la foto del concurrente/residente.';

-- ── 5. Agregar endpoint de edición en users ──────────────────
-- Agregar columna name_display por si se quiere separar (opcional)
-- No es necesario cambio de tabla, solo los endpoints

-- ── 6. Crear carpeta de uploads (documentar, no SQL) ─────────
-- El servidor necesita: mkdir -p /var/www/sigeci/uploads/{employees,persons}
-- Nginx debe servir: location /uploads/ { root /var/www/sigeci; }

SELECT '004_add_pasante_becario_photo.sql ejecutada correctamente' AS resultado;
