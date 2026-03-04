// ============================================================
// SIGECI – Employees Controller
// Soporta: planta, contrato, monotributo, aspirante, pasante, becario
// ============================================================
import { EmployeesService } from './employees.service.js';
import { VALID_EMPLOYMENT_TYPES, VALID_STATUSES, VALID_SITUATIONS } from './employees.model.js';

export class EmployeesController {

  /** GET /api/v1/employees */
  static async list(req, res, next) {
    try {
      const { search = '', status = '', department = '', employment_type = '', situation = '', page = 1, limit = 20 } = req.query;
      const result = await EmployeesService.listEmployees({
        search, status, department, employment_type, situation,
        page: parseInt(page), limit: parseInt(limit),
      });
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  }

  /** GET /api/v1/employees/aspirants */
  static async listAspirants(req, res, next) {
    try {
      const { search = '', department = '', page = 1, limit = 20 } = req.query;
      const result = await EmployeesService.listAspirants({
        search, department,
        page: parseInt(page), limit: parseInt(limit),
      });
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  }

  /** GET /api/v1/employees/:id */
  static async getById(req, res, next) {
    try {
      const emp = await EmployeesService.getById(req.params.id);
      res.json({ success: true, data: emp });
    } catch (err) { next(err); }
  }

  /** POST /api/v1/employees */
  static async create(req, res, next) {
    try {
      const { first_name, last_name, dni, employment_type, situation } = req.body;
      const errors = [];

      if (!first_name) errors.push({ field: 'first_name', message: 'Nombre es requerido' });
      if (!last_name)  errors.push({ field: 'last_name',  message: 'Apellido es requerido' });
      if (!dni)        errors.push({ field: 'dni',        message: 'DNI es requerido' });

      if (employment_type && !VALID_EMPLOYMENT_TYPES.includes(employment_type)) {
        errors.push({ field: 'employment_type', message: `Modalidad inválida. Válidas: ${VALID_EMPLOYMENT_TYPES.join(', ')}` });
      }

      if (situation && !VALID_SITUATIONS.includes(situation)) {
        errors.push({ field: 'situation', message: `Situación inválida. Válidas: ${VALID_SITUATIONS.join(', ')}` });
      }

      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: 'Datos inválidos', errors });
      }

      const emp = await EmployeesService.create(req.body);
      res.status(201).json({ success: true, message: 'Registro creado exitosamente', data: emp });
    } catch (err) { next(err); }
  }

  /** PUT /api/v1/employees/:id */
  static async update(req, res, next) {
    try {
      const { employment_type, situation } = req.body;

      if (employment_type && !VALID_EMPLOYMENT_TYPES.includes(employment_type)) {
        return res.status(400).json({
          success: false,
          message: `Modalidad inválida. Válidas: ${VALID_EMPLOYMENT_TYPES.join(', ')}`,
        });
      }

      if (situation && !VALID_SITUATIONS.includes(situation)) {
        return res.status(400).json({
          success: false,
          message: `Situación inválida. Válidas: ${VALID_SITUATIONS.join(', ')}`,
        });
      }

      const emp = await EmployeesService.update(req.params.id, req.body);
      res.json({ success: true, message: 'Registro actualizado', data: emp });
    } catch (err) { next(err); }
  }

  /** PATCH /api/v1/employees/:id/status */
  static async updateStatus(req, res, next) {
    try {
      const { status, hire_date, employment_type } = req.body;
      if (!status) {
        return res.status(400).json({ success: false, message: 'El campo "status" es requerido' });
      }
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Estado inválido. Válidos: ${VALID_STATUSES.join(', ')}`,
        });
      }
      const emp = await EmployeesService.updateStatus(req.params.id, { status, hire_date, employment_type });
      res.json({ success: true, message: `Estado actualizado a: ${status}`, data: emp });
    } catch (err) { next(err); }
  }

  /** POST /api/v1/employees/:id/convert */
  static async convertToEmployee(req, res, next) {
    try {
      const { hire_date, employment_type, createUser, userEmail, userPassword, userRole } = req.body;

      if (employment_type && !VALID_EMPLOYMENT_TYPES.includes(employment_type)) {
        return res.status(400).json({
          success: false,
          message: `Tipo inválido. Válidos: ${VALID_EMPLOYMENT_TYPES.join(', ')}`,
        });
      }

      const emp = await EmployeesService.convertAspirantToEmployee(req.params.id, {
        hire_date, employment_type, createUser, userEmail, userPassword, userRole,
      });
      res.json({ success: true, message: 'Aspirante incorporado exitosamente', data: emp });
    } catch (err) { next(err); }
  }

  /** DELETE /api/v1/employees/:id (soft delete) */
  static async softDelete(req, res, next) {
    try {
      await EmployeesService.softDelete(req.params.id);
      res.json({ success: true, message: 'Registro desactivado del sistema' });
    } catch (err) { next(err); }
  }
}
