// ============================================================
// SIGECI – Employees Model
// Queries SQL directas para employees y employee_documents
// Soporta tipos: planta, contrato, monotributo, aspirante, pasante, becario
// ============================================================
import pool from '../../config/database.js';

// Situaciones válidas del personal (nueva clasificación unificada)
export const VALID_SITUATIONS = [
  'administrador', 'administrativo', 'profesional',
  'enfermero', 'auxiliar', 'tallerista',
  'cocinero', 'chofer', 'mantenimiento',
  'becario', 'postulante',
];

// Tipos de empleo (para compatibilidad contractual)
export const VALID_EMPLOYMENT_TYPES = [
  'planta', 'contrato', 'monotributo', 'pasante', 'becario',
  'ad_honorem', 'postulante',
];

export const VALID_STATUSES = [
  'active', 'inactive', 'licencia',
];

export class EmployeesModel {

  /** Listar empleados con filtros y paginación */
  static async findAll({ search = '', status = '', department = '', employment_type = '', situation = '', page = 1, limit = 20 } = {}) {
    const offset     = (page - 1) * limit;
    const conditions = ['e.active = true'];
    const params     = [];
    let   idx        = 1;

    if (situation) {
      conditions.push(`e.situation = $${idx}`);
      params.push(situation);
      idx++;
    }

    if (search) {
      conditions.push(`(
        e.first_name ILIKE $${idx} OR
        e.last_name  ILIKE $${idx} OR
        e.dni        ILIKE $${idx} OR
        e.position   ILIKE $${idx} OR
        e.email      ILIKE $${idx}
      )`);
      params.push(`%${search}%`);
      idx++;
    }

    if (status) {
      conditions.push(`e.status = $${idx}`);
      params.push(status);
      idx++;
    }

    if (department) {
      conditions.push(`e.department = $${idx}`);
      params.push(department);
      idx++;
    }

    if (employment_type) {
      conditions.push(`e.employment_type = $${idx}`);
      params.push(employment_type);
      idx++;
    }

    const where = conditions.join(' AND ');

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM employees e WHERE ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT
         e.id, e.first_name, e.last_name, e.dni, e.birth_date, e.gender,
         e.address, e.city, e.province, e.phone, e.email,
         e.position, e.department, e.hire_date, e.employment_type, e.situation,
         e.status, e.has_system_access, e.cuil, e.cuit,
         e.health_insurance, e.emergency_contact_name, e.emergency_contact_phone,
         e.photo_url, e.notes, e.active, e.created_at, e.updated_at,
         u.id AS user_id, u.email AS user_email, u.role AS user_role, u.name AS user_name
       FROM employees e
       LEFT JOIN users u ON u.employee_id = e.id AND u.active = true
       WHERE ${where}
       ORDER BY e.last_name ASC, e.first_name ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    );

    return {
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Buscar empleado por ID (detalle completo) */
  static async findById(id) {
    const result = await pool.query(
      `SELECT
         e.*,
         u.id AS user_id, u.email AS user_email, u.role AS user_role, u.name AS user_name
       FROM employees e
       LEFT JOIN users u ON u.employee_id = e.id AND u.active = true
       WHERE e.id = $1 AND e.active = true`,
      [id]
    );
    return result.rows[0] || null;
  }

  /** Crear empleado con situation */
  static async create(data) {
    const {
      first_name, last_name, dni, birth_date, gender,
      address, city, province, phone, email,
      position, department, hire_date, employment_type, status, situation,
      cuit, cuil, health_insurance,
      emergency_contact_name, emergency_contact_phone,
      photo_url, notes,
    } = data;

    const finalSituation  = situation || 'postulante';
    const finalPosition   = position || finalSituation;
    const defaultStatus   = status || 'active';

    const result = await pool.query(
      `INSERT INTO employees (
         first_name, last_name, dni, birth_date, gender,
         address, city, province, phone, email,
         position, department, hire_date, employment_type, situation, status,
         cuit, cuil, health_insurance,
         emergency_contact_name, emergency_contact_phone,
         photo_url, notes, has_system_access, active
       ) VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
         $11,$12,$13,$14,$15,$16,$17,$18,$19,$20,
         $21,$22,$23, false, true
       )
       RETURNING *`,
      [
        first_name, last_name, dni,
        birth_date       || null,
        gender           || null,
        address          || null,
        city             || null,
        province         || null,
        phone            || null,
        email            || null,
        finalPosition,
        department       || null,
        hire_date        || null,
        employment_type  || finalSituation,
        finalSituation,
        defaultStatus,
        cuit             || null,
        cuil             || null,
        health_insurance || null,
        emergency_contact_name  || null,
        emergency_contact_phone || null,
        photo_url        || null,
        notes            || null,
      ]
    );
    return result.rows[0];
  }

  /** Actualizar empleado — incluye photo_url */
  static async update(id, data) {
    const fields = [];
    const values = [];
    let idx = 1;

    const allowed = [
      'first_name', 'last_name', 'birth_date', 'gender',
      'address', 'city', 'province', 'phone', 'email',
      'position', 'department', 'hire_date', 'employment_type', 'situation', 'status',
      'cuit', 'cuil', 'health_insurance',
      'emergency_contact_name', 'emergency_contact_phone',
      'photo_url', 'notes',
    ];

    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = $${idx}`);
        // photo_url puede ser string largo (base64), no truncar
        values.push(data[key] === '' ? null : data[key]);
        idx++;
      }
    }

    if (fields.length === 0) return null;

    values.push(id);
    const result = await pool.query(
      `UPDATE employees SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx} AND active = true
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  /** Cambiar estado del empleado */
  static async updateStatus(id, { status, hire_date, employment_type }) {
    const result = await pool.query(
      `UPDATE employees
       SET status = $1,
           hire_date       = COALESCE($2, hire_date),
           employment_type = COALESCE($3, employment_type),
           updated_at = NOW()
       WHERE id = $4 AND active = true
       RETURNING *`,
      [status, hire_date || null, employment_type || null, id]
    );
    return result.rows[0] || null;
  }

  /** Soft delete */
  static async softDelete(id) {
    const result = await pool.query(
      `UPDATE employees SET active = false, updated_at = NOW()
       WHERE id = $1 RETURNING id`,
      [id]
    );
    return result.rows[0] || null;
  }

  /** Verificar si el DNI ya existe */
  static async dniExists(dni, excludeId = null) {
    const result = await pool.query(
      `SELECT id FROM employees WHERE dni = $1 AND active = true ${excludeId ? 'AND id != $2' : ''}`,
      excludeId ? [dni, excludeId] : [dni]
    );
    return result.rows.length > 0;
  }

  /** Marcar que el empleado tiene acceso al sistema */
  static async setSystemAccess(id, hasAccess) {
    await pool.query(
      'UPDATE employees SET has_system_access = $1, updated_at = NOW() WHERE id = $2',
      [hasAccess, id]
    );
  }

  /**
   * Sincronizar nombre/email del empleado → usuario vinculado
   * Se llama cuando se edita un empleado que tiene usuario en el sistema
   */
  static async syncToUser(employeeId, { first_name, last_name, email }) {
    const name = `${first_name} ${last_name}`.trim();
    await pool.query(
      `UPDATE users
       SET name = $1, updated_at = NOW()
       WHERE employee_id = $2 AND active = true`,
      [name, employeeId]
    );
    // Solo actualizar email del usuario si cambió
    if (email) {
      await pool.query(
        `UPDATE users
         SET email = $1, updated_at = NOW()
         WHERE employee_id = $2 AND active = true`,
        [email, employeeId]
      );
    }
  }
}
