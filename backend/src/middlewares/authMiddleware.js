// ============================================================
// SIGECI – Middleware de autenticación JWT
// Verifica el Bearer token en cada request protegido
// ============================================================
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

export async function authMiddleware(req, res, next) {
  try {
    // Extraer token del header Authorization: Bearer <token>
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token no proporcionado. Incluir Authorization: Bearer <token>',
      });
    }

    const token = authHeader.split(' ')[1];

    // Verificar y decodificar el token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Verificar que el usuario sigue activo en la DB
    const result = await pool.query(
      'SELECT id, email, name, role, active FROM users WHERE id = $1 AND active = true',
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Usuario no encontrado o desactivado',
      });
    }

    // Adjuntar el usuario al request para uso en controllers
    req.user = result.rows[0];
    next();
  } catch (err) {
    next(err); // Pasa al errorHandler (maneja JsonWebTokenError, TokenExpiredError)
  }
}
