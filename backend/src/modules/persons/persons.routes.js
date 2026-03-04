// ============================================================
// SIGECI – Persons Routes
// /api/v1/persons
// ============================================================
import { Router } from 'express';
import { PersonsController } from './persons.controller.js';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { personsReadAccess } from '../../middlewares/roleMiddleware.js';

const router = Router();

// Todos los endpoints requieren autenticación
router.use(authMiddleware);

// Personas (el controller aplica filtros de rol internamente)
router.get('/',                                   personsReadAccess, PersonsController.list);
router.get('/:id',                                personsReadAccess, PersonsController.getById);
router.post('/',                                  PersonsController.create);
router.put('/:id',                                PersonsController.update);
router.patch('/:id/discharge',                    PersonsController.discharge);

// Contactos familiares
router.get('/:id/family-contacts',                personsReadAccess, PersonsController.getContacts);
router.post('/:id/family-contacts',               PersonsController.createContact);
router.put('/:id/family-contacts/:contactId',     PersonsController.updateContact);
router.delete('/:id/family-contacts/:contactId',  PersonsController.deleteContact);

export default router;
