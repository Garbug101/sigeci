const API = '/api/v1';

function getToken(): string {
  return localStorage.getItem('sigeci_token') || '';
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}

async function handleResponse(res: Response) {
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Error en la petición');
  return data;
}

export interface EmployeeFromAPI {
  id: number;
  first_name: string;
  last_name: string;
  dni: string;
  birth_date: string;
  gender: string;
  address: string;
  city: string;
  province: string;
  phone: string;
  email: string;
  position: string;
  department: string;
  hire_date: string;
  employment_type: string;
  situation: string;
  status: string;
  has_system_access: boolean;
  cuit: string;
  cuil: string;
  health_insurance: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  notes: string;
  photo_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

interface ListParams {
  status?:          string;
  situation?:       string;
  department?:      string;
  employment_type?: string;
  search?:          string;
  page?:            number;
  limit?:           number;
}

export const employeesService = {

  async list(params: ListParams = {}) {
    const query = new URLSearchParams();

    // Solo agregar params con valor real
    if (params.status     && params.status     !== 'all') query.set('status',          params.status);
    if (params.situation  && params.situation  !== 'all') query.set('situation',        params.situation);
    if (params.department && params.department !== 'all') query.set('department',       params.department);
    if (params.employment_type)                           query.set('employment_type',  params.employment_type);
    if (params.search?.trim())                            query.set('search',           params.search.trim());
    if (params.page)                                      query.set('page',             String(params.page));
    if (params.limit)                                     query.set('limit',            String(params.limit));

    const url = `${API}/employees${query.toString() ? '?' + query.toString() : ''}`;
    const res = await fetch(url, { headers: authHeaders() });
    return handleResponse(res);
  },

  async getById(id: number) {
    const res = await fetch(`${API}/employees/${id}`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async create(data: Partial<EmployeeFromAPI>) {
    const res = await fetch(`${API}/employees`, {
      method:  'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body:    JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async update(id: number, data: Partial<EmployeeFromAPI>) {
    const res = await fetch(`${API}/employees/${id}`, {
      method:  'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body:    JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async changeStatus(id: number, status: string) {
    const res = await fetch(`${API}/employees/${id}/status`, {
      method:  'PATCH',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status }),
    });
    return handleResponse(res);
  },

  async delete(id: number) {
    const res = await fetch(`${API}/employees/${id}`, {
      method:  'DELETE',
      headers: authHeaders(),
    });
    return handleResponse(res);
  },
};