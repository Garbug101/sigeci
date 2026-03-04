// ============================================================
// SIGECI – Cliente HTTP centralizado
// Conecta el frontend con el backend real en /api/v1/
// ============================================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
// Si VITE_API_URL está definido (ej: "https://192.168.68.72"), agregar /api/v1
// Si no está definido, usar ruta relativa /api/v1 (para cuando Nginx hace el proxy)
// SIEMPRE usar rutas relativas (/api/v1/...)
// Nginx se encarga de redirigir /api/ → backend Node.js
// Esto funciona desde cualquier IP o dominio sin recompilar
const API_BASE = '/api/v1';

// ── Token management ─────────────────────────────────────────
export function getToken(): string | null {
  return localStorage.getItem('sigeci_token');
}

export function setToken(token: string): void {
  localStorage.setItem('sigeci_token', token);
}

export function removeToken(): void {
  localStorage.removeItem('sigeci_token');
  localStorage.removeItem('sigeci_user');
}

// ── Headers base ─────────────────────────────────────────────
function buildHeaders(withAuth = true): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (withAuth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// ── Respuesta estándar del backend ───────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: { field: string; message: string }[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ── Fetch genérico con manejo de errores ─────────────────────
async function request<T>(
  path: string,
  options: RequestInit = {},
  withAuth = true
): Promise<ApiResponse<T>> {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: buildHeaders(withAuth),
  });

  const json: ApiResponse<T> = await response.json();

  // Si el token expiró, limpiar sesión
  if (response.status === 401) {
    removeToken();
    window.location.href = '/login';
  }

  return json;
}

// ── Helpers por método HTTP ───────────────────────────────────
export const api = {
  get: <T>(path: string) =>
    request<T>(path, { method: 'GET' }),

  post: <T>(path: string, body: unknown, withAuth = true) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }, withAuth),

  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),

  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),

  delete: <T>(path: string) =>
    request<T>(path, { method: 'DELETE' }),
};

export default api;
