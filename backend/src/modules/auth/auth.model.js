// ============================================================
// SIGECI – Auth Model
// Queries SQL directas para la tabla users
// ============================================================
import pool from '../../config/database.js';

export class AuthModel {

  /** Buscar usuario por email (incluyendo contraseña para verificar) */
  static async findByEmail(email) {
    const result = await pool.query(
      `SELECT id, email, password, name, role, active, employee_id, last_login
       FROM users
       WHERE email = $1`,
      [email]
    );
    return result.rows[0] || null;
  }

  /** Buscar usuario por ID (sin contraseña) */
  static async findById(id) {
    const result = await pool.query(
      `SELECT u.id, u.email, u.name, u.role, u.active, u.employee_id,
              u.last_login, u.created_at, u.updated_at,
              e.first_name, e.last_name, e.position, e.department,
              e.employment_type, e.status AS employee_status,
              e.photo_url, e.dni
       FROM users u
       LEFT JOIN employees e ON e.id = u.employee_id AND e.active = true
       WHERE u.id = $1 AND u.active = true`,
      [id]
    );
    return result.rows[0] || null;
  }

  /** Listar todos los usuarios con datos del empleado vinculado */
  static async findAll({ search = '', role = '', active = null, page = 1, limit = 20 } = {}) {
    const offset     = (page - 1) * limit;
    const conditions = ['1=1'];
    const params     = [];
    let   paramIdx   = 1;

    if (search) {
      conditions.push(`(u.name ILIKE $${paramIdx} OR u.email ILIKE $${paramIdx})`);
      params.push(`%${search}%`);
      paramIdx++;
    }
    if (role) {
      conditions.push(`u.role = $${paramIdx}`);
      params.push(role);
      paramIdx++;
    }
    if (active !== null) {
      conditions.push(`u.active = $${paramIdx}`);
      params.push(active);
      paramIdx++;
    }

    const where = conditions.join(' AND ');

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM users u WHERE ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT
         u.id, u.email, u.name, u.role, u.active,
         u.employee_id, u.last_login, u.created_at, u.updated_at,
         e.first_name, e.last_name, e.position, e.department,
         e.employment_type, e.status AS employee_status,
         e.photo_url, e.dni, e.phone
       FROM users u
       LEFT JOIN employees e ON e.id = u.employee_id AND e.active = true
       WHERE ${where}
       ORDER BY u.created_at DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, limit, offset]
    );

    return {
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Crear nuevo usuario */
  static async create({ email, password, name, role, employee_id = null }) {
    const result = await pool.query(
      `INSERT INTO users (email, password, name, role, employee_id, active)
       VALUES ($1, $2, $3, $4, $5, true)
       RETURNING id, email, name, role, active, employee_id, created_at`,
      [email, password, name, role, employee_id]
    );
    return result.rows[0];
  }

  /** Actualizar datos del usuario (nombre, email, rol, employee_id) */
  static async update(id, data) {
    const fields = [];
    const values = [];
    let   idx    = 1;

    const allowed = ['name', 'email', 'role', 'employee_id'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = $${idx}`);
        values.push(data[key]);
        idx++;
      }
    }

    if (fields.length === 0) return null;

    values.push(id);
    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx}
       RETURNING id, email, name, role, active, employee_id, created_at, updated_at`,
      values
    );
    return result.rows[0] || null;
  }

  /** Actualizar último login */
  static async updateLastLogin(id) {
    await pool.query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [id]
    );
  }

  /** Activar / desactivar usuario */
  static async setActive(id, active) {
    const result = await pool.query(
      `UPDATE users SET active = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, email, name, role, active`,
      [active, id]
    );
    return result.rows[0] || null;
  }

  /** Actualizar contraseña */
  static async updatePassword(id, hashedPassword) {
    await pool.query(
      'UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2',
      [hashedPassword, id]
    );
  }

  /** Verificar si ya existe un email */
  static async emailExists(email, excludeId = null) {
    const result = await pool.query(
      `SELECT id FROM users WHERE email = $1 ${excludeId ? 'AND id != $2' : ''}`,
      excludeId ? [email, excludeId] : [email]
    );
    return result.rows.length > 0;
  }

  /**
   * Sincronizar nombre del empleado → usuario vinculado
   * Se llama cuando se edita un empleado con has_system_access = true
   */
  static async syncFromEmployee(employeeId, { name, email }) {
    const fields = ['name = $1'];
    const values = [name];

    if (email) {
      fields.push('email = $2');
      values.push(email);
      values.push(employeeId);
      await pool.query(
        `UPDATE users SET ${fields.join(', ')}, updated_at = NOW()
         WHERE employee_id = $3 AND active = true`,
        values
      );
    } else {
      values.push(employeeId);
      await pool.query(
        `UPDATE users SET name = $1, updated_at = NOW()
         WHERE employee_id = $2 AND active = true`,
        values
      );
    }
  }
}
