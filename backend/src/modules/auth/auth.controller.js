// ============================================================
// SIGECI – Auth Controller
// Maneja req/res, valida entradas, llama al Service
// ============================================================
import { AuthService } from './auth.service.js';

const VALID_ROLES = [
  'administrador', 'administrativo', 'profesional',
  'enfermero', 'cocinero', 'chofer', 'mantenimiento',
];

export class AuthController {

  /** POST /api/v1/auth/login */
  static async login(req, res, next) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email y contraseña son requeridos',
        });
      }
      const result = await AuthService.login(email, password);
      res.json({ success: true, message: 'Login exitoso', data: result });
    } catch (err) { next(err); }
  }

  /** POST /api/v1/auth/register (solo administrador) */
  static async register(req, res, next) {
    try {
      const { email, password, name, role, employee_id } = req.body;
      const errors = [];

      if (!email)    errors.push({ field: 'email',    message: 'Email es requerido' });
      if (!password) errors.push({ field: 'password', message: 'Contraseña es requerida' });
      if (!name)     errors.push({ field: 'name',     message: 'Nombre es requerido' });
      if (!role)     errors.push({ field: 'role',     message: 'Rol es requerido' });

      if (role && !VALID_ROLES.includes(role)) {
        errors.push({ field: 'role', message: `Rol inválido. Válidos: ${VALID_ROLES.join(', ')}` });
      }
      if (password && password.length < 8) {
        errors.push({ field: 'password', message: 'Mínimo 8 caracteres' });
      }

      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: 'Datos inválidos', errors });
      }

      const user = await AuthService.register({ email, password, name, role, employee_id });
      res.status(201).json({ success: true, message: 'Usuario creado exitosamente', data: user });
    } catch (err) { next(err); }
  }

  /** PUT /api/v1/auth/users/:id (solo administrador) */
  static async updateUser(req, res, next) {
    try {
      const { id } = req.params;
      const { name, email, role, employee_id, password } = req.body;

      const errors = [];
      if (role && !VALID_ROLES.includes(role)) {
        errors.push({ field: 'role', message: `Rol inválido. Válidos: ${VALID_ROLES.join(', ')}` });
      }
      if (password && password.length < 8) {
        errors.push({ field: 'password', message: 'Mínimo 8 caracteres' });
      }
      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: 'Datos inválidos', errors });
      }

      const user = await AuthService.updateUser(
        id, { name, email, role, employee_id, password }, req.user.id
      );
      res.json({ success: true, message: 'Usuario actualizado exitosamente', data: user });
    } catch (err) { next(err); }
  }

  /** GET /api/v1/auth/me */
  static async getMe(req, res, next) {
    try {
      const user = await AuthService.getMe(req.user.id);
      res.json({ success: true, data: user });
    } catch (err) { next(err); }
  }

  /** GET /api/v1/auth/users */
  static async listUsers(req, res, next) {
    try {
      const { search = '', role = '', active, page = 1, limit = 20 } = req.query;
      const result = await AuthService.listUsers({
        search, role,
        active:  active === undefined ? null : active === 'true',
        page:    parseInt(page),
        limit:   parseInt(limit),
      });
      res.json({ success: true, data: result.data, pagination: result.pagination });
    } catch (err) { next(err); }
  }

  /** PATCH /api/v1/auth/users/:id/status */
  static async toggleStatus(req, res, next) {
    try {
      const { id }     = req.params;
      const { active } = req.body;

      if (typeof active !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'El campo "active" debe ser booleano',
        });
      }

      const user = await AuthService.toggleUserActive(id, active, req.user.id);
      res.json({
        success: true,
        message: `Usuario ${active ? 'activado' : 'desactivado'} exitosamente`,
        data: user,
      });
    } catch (err) { next(err); }
  }
}
