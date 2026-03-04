// ============================================================
// SIGECI – Auth Service
// Lógica de negocio: login, registro, gestión de usuarios
// ============================================================
import bcrypt from 'bcryptjs';
import jwt    from 'jsonwebtoken';
import { AuthModel } from './auth.model.js';

const SALT_ROUNDS = 12;
const VALID_ROLES = [
  'administrador', 'administrativo', 'profesional',
  'enfermero', 'cocinero', 'chofer', 'mantenimiento',
];

export class AuthService {

  /** Login: verifica credenciales y devuelve JWT */
  static async login(email, password) {
    const user = await AuthModel.findByEmail(email.toLowerCase().trim());
    if (!user) throw { status: 401, message: 'Credenciales incorrectas' };
    if (!user.active) throw { status: 401, message: 'Usuario desactivado. Contactar al administrador.' };

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) throw { status: 401, message: 'Credenciales incorrectas' };

    await AuthModel.updateLastLogin(user.id);

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    return {
      token,
      user: {
        id:          user.id,
        email:       user.email,
        name:        user.name,
        role:        user.role,
        employee_id: user.employee_id,
      },
    };
  }

  /** Registrar nuevo usuario (solo administrador) */
  static async register({ email, password, name, role, employee_id }) {
    if (!VALID_ROLES.includes(role)) {
      throw { status: 400, message: `Rol inválido. Válidos: ${VALID_ROLES.join(', ')}` };
    }

    const exists = await AuthModel.emailExists(email.toLowerCase().trim());
    if (exists) throw { status: 409, message: `Ya existe un usuario con el email ${email}` };

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Si viene employee_id, marcar has_system_access = true en employees
    if (employee_id) {
      const { default: pool } = await import('../../config/database.js');
      await pool.query(
        'UPDATE employees SET has_system_access = true, updated_at = NOW() WHERE id = $1',
        [employee_id]
      );
    }

    return AuthModel.create({
      email:       email.toLowerCase().trim(),
      password:    hashedPassword,
      name:        name.trim(),
      role,
      employee_id: employee_id || null,
    });
  }

  /** Editar usuario existente */
  static async updateUser(id, { name, email, role, employee_id, password }, requestingUserId) {
    // Validar rol si viene
    if (role && !VALID_ROLES.includes(role)) {
      throw { status: 400, message: `Rol inválido. Válidos: ${VALID_ROLES.join(', ')}` };
    }

    // Verificar email único si cambió
    if (email) {
      const exists = await AuthModel.emailExists(email.toLowerCase().trim(), id);
      if (exists) throw { status: 409, message: `Ya existe un usuario con el email ${email}` };
    }

    const updateData = {};
    if (name)        updateData.name = name.trim();
    if (email)       updateData.email = email.toLowerCase().trim();
    if (role)        updateData.role = role;
    if (employee_id !== undefined) updateData.employee_id = employee_id || null;

    const updated = await AuthModel.update(id, updateData);
    if (!updated) throw { status: 404, message: 'Usuario no encontrado' };

    // Cambiar contraseña si se envió
    if (password && password.length >= 8) {
      const hashed = await bcrypt.hash(password, SALT_ROUNDS);
      await AuthModel.updatePassword(id, hashed);
    }

    // Si se vinculó a un empleado, marcar has_system_access
    if (employee_id) {
      const { default: pool } = await import('../../config/database.js');
      await pool.query(
        'UPDATE employees SET has_system_access = true, updated_at = NOW() WHERE id = $1',
        [employee_id]
      );
    }

    return updated;
  }

  /** Obtener datos del usuario autenticado */
  static async getMe(userId) {
    const user = await AuthModel.findById(userId);
    if (!user) throw { status: 404, message: 'Usuario no encontrado' };
    return user;
  }

  /** Listar usuarios (solo admin/administrativo) */
  static async listUsers(filters) {
    return AuthModel.findAll(filters);
  }

  /** Activar/desactivar usuario */
  static async toggleUserActive(id, active, requestingUserId) {
    if (parseInt(id) === parseInt(requestingUserId)) {
      throw { status: 400, message: 'No podés desactivar tu propio usuario' };
    }
    const user = await AuthModel.setActive(id, active);
    if (!user) throw { status: 404, message: 'Usuario no encontrado' };

    // Si se desactiva, quitar has_system_access del empleado vinculado
    if (!active) {
      const { default: pool } = await import('../../config/database.js');
      await pool.query(
        `UPDATE employees SET has_system_access = false, updated_at = NOW()
         WHERE id = (SELECT employee_id FROM users WHERE id = $1)`,
        [id]
      );
    }

    return user;
  }

  /** Cambiar contraseña */
  static async changePassword(userId, newPassword) {
    if (!newPassword || newPassword.length < 8) {
      throw { status: 400, message: 'La contraseña debe tener al menos 8 caracteres' };
    }
    const hashed = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await AuthModel.updatePassword(userId, hashed);
  }
}
