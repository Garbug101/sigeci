// ============================================================
// SIGECI – Servicio de usuarios del sistema
// Llama a /api/v1/auth/users/*
// ============================================================
import api from './api';

export interface UserFromAPI {
  id: number;
  email: string;
  name: string;
  role: string;
  active: boolean;
  employee_id: number | null;
  last_login: string | null;
  created_at: string;
  updated_at: string;
  // Del JOIN con employees
  first_name?: string;
  last_name?: string;
  position?: string;
  department?: string;
  employment_type?: string;
  employee_status?: string;
  photo_url?: string | null;
  dni?: string;
  phone?: string;
}

export interface CreateUserData {
  email: string;
  password: string;
  name: string;
  role: string;
  employee_id?: number | null;
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  role?: string;
  employee_id?: number | null;
  password?: string;
}

export interface UserFilters {
  search?: string;
  role?: string;
  active?: boolean | null;
  page?: number;
  limit?: number;
}

function buildQuery(params: UserFilters): string {
  const q = new URLSearchParams();
  if (params.search)              q.set('search', params.search);
  if (params.role)                q.set('role',   params.role);
  if (params.active !== null && params.active !== undefined)
                                  q.set('active', String(params.active));
  if (params.page)                q.set('page',   String(params.page));
  if (params.limit)               q.set('limit',  String(params.limit));
  return q.toString();
}

export const usersService = {
  /** GET /api/v1/auth/users */
  list: (filters: UserFilters = {}) =>
    api.get<UserFromAPI[]>(`/auth/users?${buildQuery(filters)}`),

  /** POST /api/v1/auth/register */
  create: (data: CreateUserData) =>
    api.post<UserFromAPI>('/auth/register', data),

  /** PUT /api/v1/auth/users/:id */
  update: (id: number, data: UpdateUserData) =>
    api.put<UserFromAPI>(`/auth/users/${id}`, data),

  /** PATCH /api/v1/auth/users/:id/status */
  toggleStatus: (id: number, active: boolean) =>
    api.patch<UserFromAPI>(`/auth/users/${id}/status`, { active }),
};
