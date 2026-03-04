// ============================================================
// SIGECI – Servicio de autenticación y usuarios
// Llama a /api/v1/auth/*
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
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: string;
    employee_id: number | null;
  };
}

export const authService = {
  /** POST /api/v1/auth/login */
  login: (email: string, password: string) =>
    api.post<LoginResponse>('/auth/login', { email, password }, false),

  /** GET /api/v1/auth/me */
  me: () => api.get<UserFromAPI>('/auth/me'),

  /** POST /api/v1/auth/register (solo admin) */
  register: (data: {
    email: string;
    password: string;
    name: string;
    role: string;
    employee_id?: number | null;
  }) => api.post<UserFromAPI>('/auth/register', data),

  /** GET /api/v1/auth/users */
  listUsers: (params: {
    search?: string;
    role?: string;
    active?: boolean | null;
    page?: number;
    limit?: number;
  } = {}) => {
    const q = new URLSearchParams();
    if (params.search)  q.set('search', params.search);
    if (params.role)    q.set('role', params.role);
    if (params.active !== undefined && params.active !== null)
      q.set('active', String(params.active));
    if (params.page)    q.set('page', String(params.page));
    if (params.limit)   q.set('limit', String(params.limit));
    return api.get<UserFromAPI[]>(`/auth/users?${q.toString()}`);
  },

  /** PATCH /api/v1/auth/users/:id/status */
  toggleStatus: (id: number, active: boolean) =>
    api.patch<UserFromAPI>(`/auth/users/${id}/status`, { active }),
};
