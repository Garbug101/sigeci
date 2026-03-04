// ============================================================
// SIGECI – Auth Routes
// /api/v1/auth
// ============================================================
import { Router }         from 'express';
import { AuthController } from './auth.controller.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { onlyAdmin, adminOrAdministrativo } from '../../middlewares/roleMiddleware.js';

const router = Router();

// ── Rutas públicas ────────────────────────────────────────────
router.post('/login',    AuthController.login);

// ── Rutas protegidas ─────────────────────────────────────────
router.get('/me',        authMiddleware, AuthController.getMe);

// ── Gestión de usuarios (solo administrador) ─────────────────
router.post  ('/register',          authMiddleware, onlyAdmin, AuthController.register);
router.put   ('/users/:id',         authMiddleware, onlyAdmin, AuthController.updateUser);    // ⭐ NUEVO
router.patch ('/users/:id/status',  authMiddleware, onlyAdmin, AuthController.toggleStatus);

// ── Listar usuarios (admin y administrativo) ──────────────────
router.get('/users', authMiddleware, adminOrAdministrativo, AuthController.listUsers);

export default router;
