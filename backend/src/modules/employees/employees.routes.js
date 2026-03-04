// ============================================================
// SIGECI – Employees Routes
// /api/v1/employees
// ============================================================
import { Router } from 'express';
import { EmployeesController } from './employees.controller.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { adminOrAdministrativo } from '../../middlewares/roleMiddleware.js';

const router = Router();

// Todos los endpoints requieren autenticación y rol admin/administrativo
router.use(authMiddleware, adminOrAdministrativo);

// ⭐ Ruta específica de aspirantes ANTES de /:id para evitar conflicto
router.get('/aspirants',         EmployeesController.listAspirants);

// CRUD estándar
router.get('/',                  EmployeesController.list);
router.get('/:id',               EmployeesController.getById);
router.post('/',                 EmployeesController.create);
router.put('/:id',               EmployeesController.update);
router.patch('/:id/status',      EmployeesController.updateStatus);
router.post('/:id/convert',      EmployeesController.convertToEmployee);
router.delete('/:id',            EmployeesController.softDelete);

export default router;
