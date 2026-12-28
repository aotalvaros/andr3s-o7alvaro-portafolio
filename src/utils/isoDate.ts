const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha AAAA-MM-DD real (rechaza, por ejemplo, 2026-02-30) o null. */
export function parseIsoDate(value: string | null): Date | null {
  if (value === null || !ISO_DATE.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : null;
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Fecha local del navegador en formato AAAA-MM-DD. */
export function toLocalIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
