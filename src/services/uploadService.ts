// ============================================================
// SIGECI – Servicio de upload de fotos
// Sube la foto al backend y devuelve la URL pública
// Si el backend no está disponible, devuelve el base64 local
// ============================================================

// SIEMPRE rutas relativas — funciona desde cualquier IP o dominio
const API_BASE = '/api/v1';

/**
 * Convierte base64 a File para poder enviarlo con FormData
 */
function base64ToFile(base64: string, filename: string): File {
  const arr    = base64.split(',');
  const mime   = arr[0].match(/:(.*?);/)![1];
  const bstr   = atob(arr[1]);
  let   n      = bstr.length;
  const u8arr  = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new File([u8arr], filename, { type: mime });
}

/**
 * Determina si un string es base64 o una URL
 */
export function isBase64(str: string): boolean {
  return str.startsWith('data:image/');
}

/**
 * Devuelve la URL completa de una foto
 * Si es base64 → la devuelve tal cual (preview local antes de guardar)
 * Si empieza con http → ya es URL completa, la devuelve tal cual
 * Si es ruta relativa (/uploads/...) → construye la URL completa del servidor
 */
export function resolvePhotoUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (isBase64(url)) return url;
  // Limpiar barras al final
  const clean = url.replace(/\/+$/, '');
  if (clean.startsWith('http')) return clean;
  // Es una ruta relativa como /uploads/photos/xxx.jpg
  return `${window.location.origin}${clean}`;
}
/**
 * Sube una foto al backend
 * - Si el valor es ya una URL (no base64), no hace nada y la devuelve
 * - Si es base64, lo convierte a File y lo sube
 * - Si falla el upload, devuelve el base64 como fallback
 */
export async function uploadPhoto(
  base64OrUrl: string,
  entityType: 'employee' | 'person' = 'employee'
): Promise<string> {
  // Si no es base64 (ya es una URL del servidor), no resubir
  if (!isBase64(base64OrUrl)) return base64OrUrl;

  // Si está vacío, no hay foto
  if (!base64OrUrl) return '';

  try {
    const token = localStorage.getItem('sigeci_token');
    if (!token) {
      // Sin token, no se puede subir — devolver base64 como fallback
      return base64OrUrl;
    }

    const ext      = base64OrUrl.includes('image/png')  ? 'png'
                   : base64OrUrl.includes('image/webp') ? 'webp'
                   : 'jpg';
    const file     = base64ToFile(base64OrUrl, `${entityType}-photo.${ext}`);
    const formData = new FormData();
    formData.append('photo', file);

    const response = await fetch(`${API_BASE}/upload/photo`, {
      method:  'POST',
      headers: { Authorization: `Bearer ${token}` },
      body:    formData,
    });

    if (!response.ok) throw new Error('Upload falló');

    const result = await response.json();
    if (result.success && result.data?.url) {
      return result.data.url; // /uploads/photos/xxx.jpg
    }

    return base64OrUrl; // fallback
  } catch {
    // Si falla el upload (backend no disponible), usar base64 localmente
    console.warn('Upload de foto falló, usando base64 local');
    return base64OrUrl;
  }
}
