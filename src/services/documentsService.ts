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
  return data.data;
}

export const documentsService = {

  async getDocuments(
    entityType: 'employee' | 'person',
    entityId: number,
    folderId?: number | null
  ) {
    const params = folderId != null ? `?folder_id=${folderId}` : '';
    const url = `${API}/documents/${entityType}/${entityId}${params}`;
    console.log(`[documentsService] GET ${url} token: ${getToken().substring(0, 20)}...`);
    const res = await fetch(url, { headers: authHeaders() });
    return handleResponse(res);
  },

  async getFolders(entityType: 'employee' | 'person', entityId: number) {
    const url = `${API}/documents/${entityType}/${entityId}/folders`;
    console.log(`[documentsService] GET ${url}`);
    const res = await fetch(url, { headers: authHeaders() });
    return handleResponse(res);
  },

  async createFolder(
    entityType: 'employee' | 'person',
    entityId: number,
    name: string
  ) {
    const res = await fetch(`${API}/documents/${entityType}/${entityId}/folders`, {
      method:  'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name }),
    });
    return handleResponse(res);
  },

  async renameFolder(folderId: number, name: string) {
    const res = await fetch(`${API}/documents/folders/${folderId}`, {
      method:  'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name }),
    });
    return handleResponse(res);
  },

  async deleteFolder(folderId: number) {
    const res = await fetch(`${API}/documents/folders/${folderId}`, {
      method:  'DELETE',
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  async uploadDocument(
    entityType: 'employee' | 'person',
    entityId: number,
    file: File,
    documentType: string,
    notes?: string,
    folderId?: number | null
  ) {
    const url = `${API}/documents/${entityType}/${entityId}`;
    console.log(`[documentsService] POST upload ${url}`);
    console.log(`[documentsService] ✅ Token: ${getToken().substring(0, 20)}...`);

    const formData = new FormData();
    formData.append('document',      file);
    formData.append('document_type', documentType);
    if (notes)               formData.append('notes',     notes);
    if (folderId != null)    formData.append('folder_id', String(folderId));

    const res = await fetch(url, {
      method:  'POST',
      headers: authHeaders(), // Sin Content-Type — browser lo pone con boundary
      body:    formData,
    });
    return handleResponse(res);
  },

  async deleteDocument(id: number) {
    const res = await fetch(`${API}/documents/${id}`, {
      method:  'DELETE',
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  resolveDocUrl(filePath: string): string {
    if (!filePath) return '';
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;
    if (filePath.startsWith('/uploads/')) return filePath;
    if (filePath.startsWith('/')) return filePath;
    return `/uploads/documents/${filePath}`;
  },

  resolvePreviewUrl(previewPath: string): string {
    if (!previewPath) return '';
    if (previewPath.startsWith('http://') || previewPath.startsWith('https://')) return previewPath;
    if (previewPath.startsWith('/uploads/')) return previewPath;
    if (previewPath.startsWith('/')) return previewPath;
    return `/uploads/previews/${previewPath}`;
  },
};