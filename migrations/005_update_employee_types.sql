-- ============================================================
-- SIGECI – Migración 005: Actualizar tipos de empleados
-- Nuevas situaciones: administrador, administrativo, profesional,
-- enfermero, auxiliar, tallerista, cocinero, chofer, mantenimiento,
-- becario, postulante
-- ============================================================

-- Eliminar el constraint CHECK existente en employment_type
ALTER TABLE employees DROP CONSTRAINT IF EXISTS employees_employment_type_check;

-- Agregar nuevo constraint con todos los tipos
ALTER TABLE employees ADD CONSTRAINT employees_employment_type_check
  CHECK (employment_type IN (
    'administrador', 'administrativo', 'profesional',
    'enfermero', 'auxiliar', 'tallerista',
    'cocinero', 'chofer', 'mantenimiento',
    'becario', 'postulante',
    -- mantener compatibilidad con tipos anteriores
    'planta', 'contrato', 'monotributo', 'aspirante', 'pasante'
  ));

-- Eliminar el constraint CHECK existente en status
ALTER TABLE employees DROP CONSTRAINT IF EXISTS employees_status_check;

-- Agregar nuevo constraint de status
ALTER TABLE employees ADD CONSTRAINT employees_status_check
  CHECK (status IN (
    'active', 'inactive', 'licencia',
    'administrador', 'administrativo', 'profesional',
    'enfermero', 'auxiliar', 'tallerista',
    'cocinero', 'chofer', 'mantenimiento',
    'becario', 'postulante',
    -- mantener compatibilidad
    'aspirante', 'pasante'
  ));

-- Agregar columna situation para la nueva clasificación
ALTER TABLE employees ADD COLUMN IF NOT EXISTS situation VARCHAR(30);

-- Actualizar registros existentes para que tengan situation
UPDATE employees SET situation = employment_type WHERE situation IS NULL;

-- Agregar constraint CHECK en situation
ALTER TABLE employees DROP CONSTRAINT IF EXISTS employees_situation_check;
ALTER TABLE employees ADD CONSTRAINT employees_situation_check
  CHECK (situation IN (
    'administrador', 'administrativo', 'profesional',
    'enfermero', 'auxiliar', 'tallerista',
    'cocinero', 'chofer', 'mantenimiento',
    'becario', 'postulante',
    -- compatibilidad
    'planta', 'contrato', 'monotributo', 'aspirante', 'pasante'
  ) OR situation IS NULL);
