// ============================================================
// SIGECI – Utilidades de fechas
// ============================================================

/**
 * Formatea una fecha ISO o string a dd/mm/yyyy
 * Ejemplo: "2026-02-27T00:00:00.000Z" → "27/02/2026"
 */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '—';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';
    const day   = String(d.getUTCDate()).padStart(2, '0');
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const year  = d.getUTCFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return '—';
  }
}

/**
 * Formatea fecha ISO a dd/mm/yyyy HH:mm
 * Ejemplo: "2026-02-27T14:30:00Z" → "27/02/2026 14:30"
 */
export function formatDateTime(date: string | null | undefined): string {
  if (!date) return '—';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';
    const day   = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year  = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const mins  = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${mins}`;
  } catch {
    return '—';
  }
}

/**
 * Convierte fecha ISO o cualquier formato a YYYY-MM-DD
 * para usar en inputs type="date"
 * Ejemplo: "2026-02-27T00:00:00.000Z" → "2026-02-27"
 */
export function toDateInput(date: string | null | undefined): string {
  if (!date) return '';
  try {
    // Si ya tiene el formato correcto YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
    // Si tiene formato ISO con T
    if (date.includes('T')) return date.split('T')[0];
    // Intentar parsear
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const day   = String(d.getUTCDate()).padStart(2, '0');
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const year  = d.getUTCFullYear();
    return `${year}-${month}-${day}`;
  } catch {
    return '';
  }
}

/**
 * Calcula la edad en años a partir de la fecha de nacimiento
 */
export function calcularEdad(birthDate: string | null | undefined): number | null {
  if (!birthDate) return null;
  try {
    const today = new Date();
    const birth = new Date(birthDate);
    if (isNaN(birth.getTime())) return null;
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  } catch {
    return null;
  }
}

/**
 * Verifica si una fecha está vencida
 */
export function isVencida(date: string | null | undefined): boolean {
  if (!date) return false;
  try {
    return new Date(date) < new Date();
  } catch {
    return false;
  }
}

/**
 * Verifica si una fecha vence en los próximos N días
 */
export function venceEnDias(date: string | null | undefined, dias: number = 30): boolean {
  if (!date) return false;
  try {
    const today  = new Date();
    const future = new Date();
    future.setDate(today.getDate() + dias);
    const d = new Date(date);
    return d >= today && d <= future;
  } catch {
    return false;
  }
}

/**
 * Días hasta el vencimiento (negativo si ya venció)
 */
export function diasHastaVencimiento(date: string | null | undefined): number | null {
  if (!date) return null;
  try {
    const today = new Date();
    const d     = new Date(date);
    if (isNaN(d.getTime())) return null;
    const diff  = d.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  } catch {
    return null;
  }
}