// ============================================================
// SIGECI – Registro central de módulos
// ⭐ Agregar nuevos módulos aquí
// ============================================================
import authRoutes      from './auth/auth.routes.js';
import employeesRoutes from './employees/employees.routes.js';
import personsRoutes   from './persons/persons.routes.js';
import uploadRoutes    from './upload/upload.routes.js';
import documentsRoutes from './documents/documents.routes.js';
// ⭐ import healthRoutes   from './health/health.routes.js';
// ⭐ import billingRoutes  from './billing/billing.routes.js';

/**
 * Registra todos los módulos en la app Express
 * @param {import('express').Application} app
 */
export function registerModules(app) {
  // ── Módulo Auth ──────────────────────────────────────────
  app.use('/api/v1/auth', authRoutes);

  // ── Módulo RRHH (Empleados y Aspirantes) ─────────────────
  app.use('/api/v1/employees', employeesRoutes);

  // ── Módulo Personas (Concurrentes y Residentes) ───────────
  app.use('/api/v1/persons', personsRoutes);

  // ── Módulo Upload (fotos) ─────────────────────────────────
  app.use('/api/v1/upload', uploadRoutes);

  // ── Módulo Documentos (empleados y personas) ──────────────
  app.use('/api/v1/documents', documentsRoutes);

  // ⭐ Registrar nuevos módulos aquí:
  // app.use('/api/v1/health',   healthRoutes);
  // app.use('/api/v1/billing',  billingRoutes);

  console.log('✅ Módulos registrados: auth, employees, persons, upload, documents');
}
