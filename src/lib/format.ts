export function formatDateOnly(dateStr: string | null): string {
  if (!dateStr) return 'Sin fecha';
  // Parse YYYY-MM-DD safely in local timezone
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return new Intl.DateTimeFormat('es-AR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }
  return dateStr;
}

export function formatDateTime(isoStr: string | null): string {
  if (!isoStr) return 'Sin registro';
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return isoStr;
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getTodayInputDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatToolLabel(
  nombre: string,
  cantidad: number | null,
  angulo: number | null
): string {
  const prefix = cantidad !== null && cantidad > 0 ? `${cantidad}× ` : '';
  const suffix = angulo !== null ? ` · ${angulo}°` : '';
  return `${prefix}${nombre}${suffix}`;
}

export function parseNullableInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = parseInt(trimmed, 10);
  return Number.isFinite(num) ? num : null;
}

export function parseNullableFloat(raw: string): number | null {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed) return null;
  const num = parseFloat(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
