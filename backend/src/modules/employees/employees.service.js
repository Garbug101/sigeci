// ============================================================
// SIGECI – Employees Service
// Lógica de negocio: empleados, pasantes, becarios y aspirantes
// ============================================================
import { EmployeesModel, VALID_EMPLOYMENT_TYPES, VALID_STATUSES } from './employees.model.js';
import pool from '../../config/database.js';

export class EmployeesService {

  // Lista todos los empleados con filtros opcionales (incluye situation)
  static async listEmployees(filters) {
    return EmployeesModel.findAll({ ...filters });
  }

  // Mantener compatibilidad — lista solo postulantes
  static async listAspirants(filters) {
    return EmployeesModel.findAll({ ...filters, situation: 'postulante' });
  }

  static async getById(id) {
    const emp = await EmployeesModel.findById(id);
    if (!emp) throw { status: 404, message: 'Empleado no encontrado' };
    return emp;
  }

  static async create(data) {
    // Verificar DNI único
    if (data.dni && await EmployeesModel.dniExists(data.dni)) {
      throw { status: 409, message: `Ya existe un registro con el DNI ${data.dni}` };
    }
    return EmployeesModel.create(data);
  }

  static async update(id, data) {
    // Si se cambia el DNI, verificar que no exista
    if (data.dni) {
      if (await EmployeesModel.dniExists(data.dni, id)) {
        throw { status: 409, message: `Ya existe un registro con el DNI ${data.dni}` };
      }
    }

    const updated = await EmployeesModel.update(id, data);
    if (!updated) throw { status: 404, message: 'Empleado no encontrado' };

    // ⭐ Sincronizar nombre y email al usuario vinculado (si existe)
    if (data.first_name || data.last_name || data.email) {
      const emp = await EmployeesModel.findById(id);
      if (emp) {
        await EmployeesModel.syncToUser(id, {
          first_name: emp.first_name,
          last_name:  emp.last_name,
          email:      emp.email,
        });
      }
    }

    return updated;
  }

  static async updateStatus(id, { status, hire_date, employment_type }) {
    const emp = await EmployeesModel.findById(id);
    if (!emp) throw { status: 404, message: 'Empleado no encontrado' };

    if (!VALID_STATUSES.includes(status)) {
      throw { status: 400, message: `Estado inválido. Válidos: ${VALID_STATUSES.join(', ')}` };
    }

    const updated = await EmployeesModel.updateStatus(id, { status, hire_date, employment_type });
    return updated;
  }

  /**
   * Convertir aspirante a empleado, pasante o becario.
   * Opcionalmente crea un usuario del sistema.
   */
  static async convertAspirantToEmployee(id, { hire_date, employment_type, createUser, userEmail, userPassword, userRole }) {
    const emp = await EmployeesModel.findById(id);
    if (!emp) throw { status: 404, message: 'Aspirante no encontrado' };
    if (emp.status !== 'aspirante') throw { status: 400, message: 'Este registro no es un aspirante' };

    // Determinar el nuevo status según el tipo de empleo
    const newStatus = employment_type === 'pasante' ? 'pasante'
                    : employment_type === 'becario'  ? 'becario'
                    : 'active';

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Cambiar estado
      await client.query(
        `UPDATE employees
         SET status = $1, employment_type = $2,
             hire_date = $3, updated_at = NOW()
         WHERE id = $4`,
        [newStatus, employment_type || 'planta', hire_date || null, id]
      );

      // Crear usuario del sistema si se solicitó
      if (createUser && userEmail && userPassword && userRole) {
        const emailCheck = await client.query(
          'SELECT id FROM users WHERE email = $1', [userEmail]
        );
        if (emailCheck.rows.length > 0) {
          throw { status: 409, message: `Ya existe un usuario con el email ${userEmail}` };
        }

        const bcrypt = await import('bcryptjs');
        const hashed = await bcrypt.default.hash(userPassword, 12);

        await client.query(
          `INSERT INTO users (email, password, name, role, employee_id, active)
           VALUES ($1, $2, $3, $4, $5, true)`,
          [userEmail, hashed, `${emp.first_name} ${emp.last_name}`, userRole, id]
        );

        await client.query(
          'UPDATE employees SET has_system_access = true, updated_at = NOW() WHERE id = $1',
          [id]
        );
      }

      await client.query('COMMIT');
      return await EmployeesModel.findById(id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async softDelete(id) {
    const deleted = await EmployeesModel.softDelete(id);
    if (!deleted) throw { status: 404, message: 'Empleado no encontrado' };
    return deleted;
  }
}
