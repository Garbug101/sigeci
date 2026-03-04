// ============================================================
// SIGECI – Servicio de concurrentes y residentes
// Llama a /api/v1/persons/*
// ============================================================
import api from './api';

export interface FamilyContactFromAPI {
  id: number;
  person_id: number;
  relationship: string;
  first_name: string;
  last_name: string;
  dni: string | null;
  phone: string;
  phone_secondary: string | null;
  email: string | null;
  address: string | null;
  is_legal_guardian: boolean;
  is_primary_contact: boolean;
  is_emergency_contact: boolean;
  notes: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PersonFromAPI {
  id: number;
  first_name: string;
  last_name: string;
  dni: string;
  birth_date: string;
  age?: number;
  gender: string | null;
  address: string | null;
  city: string | null;
  province: string | null;
  phone: string | null;
  photo_url: string | null;
  service_type: 'centro_de_dia' | 'hogar_con_centro_de_dia';
  admission_date: string;
  discharge_date: string | null;
  discharge_reason: string | null;
  cud_number: string | null;
  cud_expiration: string | null;
  cud_status?: 'vigente' | 'por_vencer' | 'vencido' | 'sin_cud';
  diagnosis: string | null;
  health_insurance: string | null;
  health_insurance_number: string | null;
  blood_type: string | null;
  allergies: string | null;
  dietary_restrictions: string | null;
  mobility: string | null;
  communication: string | null;
  status: string;
  notes: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
  family_contacts?: FamilyContactFromAPI[];
}

export interface PersonFilters {
  service_type?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

function buildQuery(params: PersonFilters): string {
  const q = new URLSearchParams();
  if (params.service_type) q.set('service_type', params.service_type);
  if (params.status)       q.set('status', params.status);
  if (params.search)       q.set('search', params.search);
  if (params.page)         q.set('page', String(params.page));
  if (params.limit)        q.set('limit', String(params.limit));
  return q.toString();
}

export const personsService = {
  /** GET /api/v1/persons */
  list: (filters: PersonFilters = {}) =>
    api.get<PersonFromAPI[]>(`/persons?${buildQuery(filters)}`),

  /** GET /api/v1/persons/:id */
  getById: (id: number) =>
    api.get<PersonFromAPI>(`/persons/${id}`),

  /** POST /api/v1/persons */
  create: (data: Partial<PersonFromAPI>) =>
    api.post<PersonFromAPI>('/persons', data),

  /** PUT /api/v1/persons/:id */
  update: (id: number, data: Partial<PersonFromAPI>) =>
    api.put<PersonFromAPI>(`/persons/${id}`, data),

  /** PATCH /api/v1/persons/:id/discharge */
  discharge: (id: number, data: { discharge_date: string; discharge_reason?: string }) =>
    api.patch<PersonFromAPI>(`/persons/${id}/discharge`, data),

  // ── Contactos familiares ────────────────────────────────
  /** GET /api/v1/persons/:id/family-contacts */
  getContacts: (personId: number) =>
    api.get<FamilyContactFromAPI[]>(`/persons/${personId}/family-contacts`),

  /** POST /api/v1/persons/:id/family-contacts */
  createContact: (personId: number, data: Partial<FamilyContactFromAPI>) =>
    api.post<FamilyContactFromAPI>(`/persons/${personId}/family-contacts`, data),

  /** PUT /api/v1/persons/:id/family-contacts/:contactId */
  updateContact: (personId: number, contactId: number, data: Partial<FamilyContactFromAPI>) =>
    api.put<FamilyContactFromAPI>(`/persons/${personId}/family-contacts/${contactId}`, data),

  /** DELETE /api/v1/persons/:id/family-contacts/:contactId */
  deleteContact: (personId: number, contactId: number) =>
    api.delete<void>(`/persons/${personId}/family-contacts/${contactId}`),
};
