// ============================================================
// SIGECI – Persons Controller
// Aplica filtros de rol según permisos de la tabla
// ============================================================
import { PersonsService } from './persons.service.js';

// Roles que tienen acceso completo (incluyendo datos de salud)
const FULL_ACCESS    = ['administrador', 'administrativo'];
const HEALTH_ACCESS  = ['administrador', 'administrativo', 'profesional', 'enfermero'];
const LIMITED_ROLES  = ['cocinero', 'chofer'];

function filterPersonByRole(person, role) {
  if (HEALTH_ACCESS.includes(role)) return person; // acceso completo

  if (role === 'cocinero') {
    return {
      id: person.id,
      first_name: person.first_name,
      last_name: person.last_name,
      service_type: person.service_type,
      status: person.status,
      dietary_restrictions: person.dietary_restrictions,
      allergies: person.allergies,
    };
  }

  if (role === 'chofer') {
    return {
      id: person.id,
      first_name: person.first_name,
      last_name: person.last_name,
      service_type: person.service_type,
      status: person.status,
      address: person.address,
      city: person.city,
      phone: person.phone,
      family_contacts: (person.family_contacts || [])
        .filter(c => c.is_emergency_contact)
        .map(c => ({ first_name: c.first_name, last_name: c.last_name, phone: c.phone, relationship: c.relationship })),
    };
  }

  return person;
}

export class PersonsController {

  /** GET /api/v1/persons */
  static async list(req, res, next) {
    try {
      const { service_type = '', status = '', search = '', page = 1, limit = 20 } = req.query;
      const result = await PersonsService.list({
        service_type, status, search,
        page: parseInt(page), limit: parseInt(limit),
      });

      // Filtrar campos según rol
      const role = req.user.role;
      const filteredData = result.data.map(p => filterPersonByRole(p, role));

      res.json({ success: true, data: filteredData, pagination: result.pagination });
    } catch (err) { next(err); }
  }

  /** GET /api/v1/persons/:id */
  static async getById(req, res, next) {
    try {
      const person = await PersonsService.getById(req.params.id);
      const filtered = filterPersonByRole(person, req.user.role);
      res.json({ success: true, data: filtered });
    } catch (err) { next(err); }
  }

  /** POST /api/v1/persons */
  static async create(req, res, next) {
    try {
      if (!FULL_ACCESS.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Sin permisos para crear personas' });
      }

      const { first_name, last_name, dni, birth_date, service_type, admission_date } = req.body;
      const errors = [];
      if (!first_name)    errors.push({ field: 'first_name',    message: 'Nombre requerido' });
      if (!last_name)     errors.push({ field: 'last_name',     message: 'Apellido requerido' });
      if (!dni)           errors.push({ field: 'dni',           message: 'DNI requerido' });
      if (!birth_date)    errors.push({ field: 'birth_date',    message: 'Fecha de nacimiento requerida' });
      if (!service_type)  errors.push({ field: 'service_type',  message: 'Tipo de servicio requerido' });
      if (!admission_date)errors.push({ field: 'admission_date',message: 'Fecha de ingreso requerida' });

      if (!['centro_de_dia','hogar_con_centro_de_dia'].includes(service_type)) {
        errors.push({ field: 'service_type', message: 'Tipo de servicio inválido' });
      }

      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: 'Datos inválidos', errors });
      }

      const person = await PersonsService.create(req.body);
      res.status(201).json({ success: true, message: 'Persona registrada exitosamente', data: person });
    } catch (err) { next(err); }
  }

  /** PUT /api/v1/persons/:id */
  static async update(req, res, next) {
    try {
      if (!HEALTH_ACCESS.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Sin permisos para editar personas' });
      }
      const person = await PersonsService.update(req.params.id, req.body);
      res.json({ success: true, message: 'Datos actualizados', data: person });
    } catch (err) { next(err); }
  }

  /** PATCH /api/v1/persons/:id/discharge */
  static async discharge(req, res, next) {
    try {
      if (!FULL_ACCESS.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Sin permisos para registrar egresos' });
      }
      const { discharge_date, discharge_reason } = req.body;
      const person = await PersonsService.discharge(req.params.id, { discharge_date, discharge_reason });
      res.json({ success: true, message: 'Egreso registrado', data: person });
    } catch (err) { next(err); }
  }

  // ── Family Contacts ──────────────────────────────────────

  /** GET /api/v1/persons/:id/family-contacts */
  static async getContacts(req, res, next) {
    try {
      const contacts = await PersonsService.getContacts(req.params.id);
      res.json({ success: true, data: contacts });
    } catch (err) { next(err); }
  }

  /** POST /api/v1/persons/:id/family-contacts */
  static async createContact(req, res, next) {
    try {
      if (!FULL_ACCESS.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Sin permisos para agregar contactos' });
      }
      const contact = await PersonsService.createContact(req.params.id, req.body);
      res.status(201).json({ success: true, message: 'Contacto agregado', data: contact });
    } catch (err) { next(err); }
  }

  /** PUT /api/v1/persons/:id/family-contacts/:contactId */
  static async updateContact(req, res, next) {
    try {
      if (!FULL_ACCESS.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Sin permisos para editar contactos' });
      }
      const contact = await PersonsService.updateContact(req.params.id, req.params.contactId, req.body);
      res.json({ success: true, message: 'Contacto actualizado', data: contact });
    } catch (err) { next(err); }
  }

  /** DELETE /api/v1/persons/:id/family-contacts/:contactId */
  static async deleteContact(req, res, next) {
    try {
      if (!FULL_ACCESS.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Sin permisos para eliminar contactos' });
      }
      await PersonsService.deleteContact(req.params.id, req.params.contactId);
      res.json({ success: true, message: 'Contacto eliminado' });
    } catch (err) { next(err); }
  }
}
