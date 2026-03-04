// ============================================================
// SIGECI – Middleware de control de roles (RBAC)
// Uso: router.get('/ruta', authMiddleware, requireRole('administrador', 'administrativo'), controller)
// ============================================================

/**
 * Middleware de fábrica: verifica que el usuario tenga uno de los roles permitidos.
 * @param {...string} roles - Roles permitidos para acceder al endpoint
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'No autenticado',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Acceso denegado. Roles permitidos: ${roles.join(', ')}. Tu rol: ${req.user.role}`,
      });
    }

    next();
  };
}

// ── Grupos de roles predefinidos para reutilizar ─────────────

/** Solo administrador */
export const onlyAdmin = requireRole('administrador');

/** Administrador y administrativo */
export const adminOrAdministrativo = requireRole('administrador', 'administrativo');

/** Acceso a datos de personas (todos menos mantenimiento y cocinero/chofer) */
export const healthAccess = requireRole('administrador', 'administrativo', 'profesional', 'enfermero');

/** Todos los que pueden ver personas */
export const personsReadAccess = requireRole(
  'administrador', 'administrativo', 'profesional', 'enfermero', 'cocinero', 'chofer'
);
