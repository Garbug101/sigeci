// ============================================================
// SIGECI – Store global compartido (singleton en memoria)
// Sincroniza empleados, usuarios y personas entre módulos
// La foto se guarda en base64 dentro del store y persiste
// durante toda la sesión
// ============================================================

import {
  employees as initialEmployees,
  users      as initialUsers,
  persons    as initialPersons,
  familyContacts as initialFamilyContacts,
} from './mockData';

import type { Employee, User, Person, FamilyContact } from './mockData';

// ── Tipos extendidos ──────────────────────────────────────────

export type EmploymentType =
  | 'planta'
  | 'contrato'
  | 'monotributo'
  | 'aspirante'
  | 'pasante'
  | 'becario';

export type EmployeeStatus =
  | 'active'
  | 'inactive'
  | 'aspirante'
  | 'licencia'
  | 'pasante'
  | 'becario';

export interface ExtendedEmployee extends Omit<Employee, 'employment_type' | 'status' | 'photo_url'> {
  employment_type: EmploymentType;
  status:          EmployeeStatus;
  photo_url:       string | null;
}

export type { User, Person, FamilyContact };

// ── Estado global (singleton en memoria) ─────────────────────

let _employees: ExtendedEmployee[] = initialEmployees.map(e => ({
  ...e,
  employment_type: e.employment_type as EmploymentType,
  status:          e.status          as EmployeeStatus,
  photo_url:       e.photo_url       ?? null,
}));

let _users:          User[]          = [...initialUsers];
let _persons:        Person[]        = [...initialPersons];
let _familyContacts: FamilyContact[] = [...initialFamilyContacts];

// Listeners para actualizar componentes suscritos
type Listener = () => void;
const _listeners: Set<Listener> = new Set();

function notify() {
  _listeners.forEach(fn => fn());
}

// ── Helpers ──────────────────────────────────────────────────

/** Etiqueta legible para el tipo de relación laboral */
export function employmentTypeLabel(type: EmploymentType): string {
  const labels: Record<EmploymentType, string> = {
    planta:      'Empleado (Planta)',
    contrato:    'Empleado (Contrato)',
    monotributo: 'Empleado (Monotributo)',
    aspirante:   'Aspirante',
    pasante:     'Pasante',
    becario:     'Becario',
  };
  return labels[type] ?? type;
}

/** Categoría simplificada para mostrar en Usuarios */
export function employmentCategory(type: EmploymentType): 'empleado' | 'pasante' | 'becario' | 'aspirante' {
  if (type === 'aspirante') return 'aspirante';
  if (type === 'pasante')   return 'pasante';
  if (type === 'becario')   return 'becario';
  return 'empleado';
}

// ── API del store ─────────────────────────────────────────────

export const appStore = {

  // ── SUSCRIPCIÓN ────────────────────────────────────────────

  subscribe(fn: Listener): () => void {
    _listeners.add(fn);
    return () => _listeners.delete(fn);
  },

  // ── EMPLEADOS ─────────────────────────────────────────────

  getEmployees(): ExtendedEmployee[] {
    return _employees;
  },

  getEmployee(id: number): ExtendedEmployee | undefined {
    return _employees.find(e => e.id === id);
  },

  addEmployee(data: Omit<ExtendedEmployee, 'id' | 'created_at' | 'updated_at'>): ExtendedEmployee {
    const now = new Date().toISOString();
    const newEmp: ExtendedEmployee = {
      ...data,
      id:         Date.now(),
      created_at: now,
      updated_at: now,
      active:     true,
    };
    _employees = [..._employees, newEmp];
    notify();
    return newEmp;
  },

  updateEmployee(id: number, data: Partial<ExtendedEmployee>): ExtendedEmployee | null {
    const idx = _employees.findIndex(e => e.id === id);
    if (idx === -1) return null;

    const prev    = _employees[idx];
    const updated = { ...prev, ...data, updated_at: new Date().toISOString() };
    _employees    = _employees.map(e => e.id === id ? updated : e);

    // ── Sincronizar nombre/email en el usuario vinculado ──────
    const linkedUser = _users.find(u => u.email === prev.email || u.email === updated.email);
    if (linkedUser) {
      const newName  = `${updated.first_name} ${updated.last_name}`.trim();
      const newEmail = updated.email || linkedUser.email;
      _users = _users.map(u =>
        u.id === linkedUser.id
          ? { ...u, name: newName, email: newEmail }
          : u
      );
    }

    notify();
    return updated;
  },

  deleteEmployee(id: number): void {
    _employees = _employees.map(e =>
      e.id === id ? { ...e, active: false } : e
    );
    notify();
  },

  // ── USUARIOS ──────────────────────────────────────────────

  getUsers(): User[] {
    return _users;
  },

  getUser(id: number): User | undefined {
    return _users.find(u => u.id === id);
  },

  addUser(data: Omit<User, 'id' | 'created_at'>): User {
    const newUser: User = {
      ...data,
      id:         Date.now(),
      created_at: new Date().toISOString(),
    };
    _users = [..._users, newUser];
    notify();
    return newUser;
  },

  updateUser(id: number, data: Partial<User>): User | null {
    const idx = _users.findIndex(u => u.id === id);
    if (idx === -1) return null;

    const prev    = _users[idx];
    const updated = { ...prev, ...data };
    _users        = _users.map(u => u.id === id ? updated : u);

    // ── Sincronizar nombre/email en el empleado vinculado ─────
    const linkedEmp = _employees.find(e => e.email === prev.email);
    if (linkedEmp && (data.name || data.email)) {
      const nameParts  = (data.name || linkedEmp.first_name + ' ' + linkedEmp.last_name).trim().split(' ');
      const first_name = nameParts.slice(0, -1).join(' ') || nameParts[0];
      const last_name  = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
      _employees = _employees.map(e =>
        e.id === linkedEmp.id
          ? {
              ...e,
              first_name: first_name || e.first_name,
              last_name:  last_name  || e.last_name,
              email:      data.email || e.email,
              updated_at: new Date().toISOString(),
            }
          : e
      );
    }

    notify();
    return updated;
  },

  toggleUserActive(id: number): void {
    _users = _users.map(u =>
      u.id === id ? { ...u, active: !u.active } : u
    );
    notify();
  },

  /** Vincular un empleado a un usuario nuevo o retornar el existente */
  linkEmployeeToUser(
    employeeId: number,
    userData: { email: string; password: string; role: import('./mockData').Role }
  ): User | null {
    const emp = _employees.find(e => e.id === employeeId);
    if (!emp) return null;

    // Si ya tiene usuario, retornarlo
    const existing = _users.find(u => u.email === emp.email);
    if (existing) return existing;

    const newUser: User = {
      id:         Date.now(),
      email:      userData.email || emp.email,
      password:   userData.password,
      name:       `${emp.first_name} ${emp.last_name}`.trim(),
      role:       userData.role,
      active:     true,
      last_login: null,
      created_at: new Date().toISOString(),
    };
    _users     = [..._users, newUser];
    _employees = _employees.map(e =>
      e.id === employeeId ? { ...e, has_system_access: true } : e
    );
    notify();
    return newUser;
  },

  // ── PERSONAS ─────────────────────────────────────────────

  getPersons(): Person[] {
    return _persons;
  },

  getPerson(id: number): Person | undefined {
    return _persons.find(p => p.id === id);
  },

  addPerson(data: Omit<Person, 'id' | 'created_at' | 'updated_at'>): Person {
    const now = new Date().toISOString();
    const newPerson: Person = {
      ...data,
      id:         Date.now(),
      created_at: now,
      updated_at: now,
      active:     true,
    };
    _persons = [..._persons, newPerson];
    notify();
    return newPerson;
  },

  updatePerson(id: number, data: Partial<Person>): Person | null {
    const idx = _persons.findIndex(p => p.id === id);
    if (idx === -1) return null;
    const updated = { ..._persons[idx], ...data, updated_at: new Date().toISOString() };
    _persons = _persons.map(p => p.id === id ? updated : p);
    notify();
    return updated;
  },

  deletePerson(id: number): void {
    _persons = _persons.map(p =>
      p.id === id ? { ...p, active: false } : p
    );
    notify();
  },

  // ── CONTACTOS FAMILIARES ──────────────────────────────────

  getFamilyContacts(personId: number): FamilyContact[] {
    return _familyContacts.filter(c => c.person_id === personId && c.active);
  },

  addFamilyContact(data: Omit<FamilyContact, 'id' | 'created_at'>): FamilyContact {
    const newContact: FamilyContact = {
      ...data,
      id:         Date.now(),
      created_at: new Date().toISOString(),
    };
    _familyContacts = [..._familyContacts, newContact];
    notify();
    return newContact;
  },

  updateFamilyContact(id: number, data: Partial<FamilyContact>): FamilyContact | null {
    const idx = _familyContacts.findIndex(c => c.id === id);
    if (idx === -1) return null;
    const updated = { ..._familyContacts[idx], ...data };
    _familyContacts = _familyContacts.map(c => c.id === id ? updated : c);
    notify();
    return updated;
  },

  deleteFamilyContact(id: number): void {
    _familyContacts = _familyContacts.map(c =>
      c.id === id ? { ...c, active: false } : c
    );
    notify();
  },
};
