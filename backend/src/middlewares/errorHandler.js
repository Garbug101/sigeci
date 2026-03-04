// ============================================================
// SIGECI – Middleware de manejo de errores centralizado
// Todos los errores llegan aquí vía next(error)
// ============================================================

export function errorHandler(err, req, res, next) {
  // Log del error (en producción usar un logger como Winston)
  console.error(`❌ [${new Date().toISOString()}] ${req.method} ${req.path}:`, err.message);
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // Error de validación personalizado
  if (err.type === 'validation') {
    return res.status(400).json({
      success: false,
      message: err.message || 'Datos inválidos',
      errors:  err.errors || [],
    });
  }

  // Error de JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Token inválido',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expirado. Iniciá sesión nuevamente.',
    });
  }

  // Error de PostgreSQL: constraint violation
  if (err.code === '23505') {
    const detail = err.detail || '';
    const field  = detail.match(/Key \((.+?)\)/)?.[1] || 'campo';
    return res.status(409).json({
      success: false,
      message: `Ya existe un registro con ese ${field}`,
      errors:  [{ field, message: err.detail }],
    });
  }

  // Error de PostgreSQL: foreign key violation
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referencia a un registro que no existe',
    });
  }

  // Error de PostgreSQL: check constraint
  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      message: 'Valor no permitido para ese campo',
    });
  }

  // Error genérico
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Error interno del servidor' : err.message,
    ...(process.env.NODE_ENV === 'development' && { detail: err.message }),
  });
}
