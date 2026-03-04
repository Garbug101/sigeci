// ============================================================
// SIGECI – Persons Service
// ============================================================
import { PersonsModel } from './persons.model.js';

export class PersonsService {

  static async list(filters) {
    return PersonsModel.findAll(filters);
  }

  static async getById(id) {
    const person = await PersonsModel.findById(id, true);
    if (!person) throw { status: 404, message: 'Persona no encontrada' };
    return person;
  }

  static async create(data) {
    if (await PersonsModel.dniExists(data.dni)) {
      throw { status: 409, message: `Ya existe una persona registrada con el DNI ${data.dni}` };
    }
    return PersonsModel.create(data);
  }

  static async update(id, data) {
    if (data.dni && await PersonsModel.dniExists(data.dni, id)) {
      throw { status: 409, message: `Ya existe una persona registrada con el DNI ${data.dni}` };
    }
    const updated = await PersonsModel.update(id, data);
    if (!updated) throw { status: 404, message: 'Persona no encontrada' };
    return updated;
  }

  static async discharge(id, dischargeData) {
    if (!dischargeData.discharge_date) {
      throw { status: 400, message: 'La fecha de egreso es requerida' };
    }
    const updated = await PersonsModel.discharge(id, dischargeData);
    if (!updated) throw { status: 404, message: 'Persona no encontrada' };
    return updated;
  }

  // ── Contactos familiares ────────────────────────────────

  static async getContacts(personId) {
    await PersonsService.getById(personId); // verifica que exista
    return PersonsModel.getContacts(personId);
  }

  static async createContact(personId, data) {
    await PersonsService.getById(personId);
    if (!data.first_name || !data.last_name || !data.phone) {
      throw { status: 400, message: 'Nombre, apellido y teléfono son requeridos' };
    }
    return PersonsModel.createContact(personId, data);
  }

  static async updateContact(personId, contactId, data) {
    await PersonsService.getById(personId);
    const contact = await PersonsModel.updateContact(contactId, personId, data);
    if (!contact) throw { status: 404, message: 'Contacto no encontrado' };
    return contact;
  }

  static async deleteContact(personId, contactId) {
    await PersonsService.getById(personId);
    const deleted = await PersonsModel.softDeleteContact(contactId, personId);
    if (!deleted) throw { status: 404, message: 'Contacto no encontrado' };
    return deleted;
  }
}
