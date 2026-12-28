import type { Asteroid } from '@/services/nasa/models/asteroids.interface';

export type AsteroidSort = 'distance' | 'size' | 'speed' | 'date';

export const SORT_OPTIONS: { value: AsteroidSort; label: string }[] = [
  { value: 'distance', label: 'Más cercanos' },
  { value: 'size', label: 'Más grandes' },
  { value: 'speed', label: 'Más rápidos' },
  { value: 'date', label: 'Por fecha' },
];

const SORTERS: Record<AsteroidSort, (a: Asteroid, b: Asteroid) => number> = {
  distance: (a, b) => a.missLunar - b.missLunar,
  size: (a, b) => b.diameterMaxM - a.diameterMaxM,
  speed: (a, b) => b.velocityKmh - a.velocityKmh,
  date: (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`),
};

export interface AsteroidFilters {
  day: string | null;
  hazardousOnly: boolean;
  sort: AsteroidSort;
}

export function filterAndSort(items: Asteroid[], { day, hazardousOnly, sort }: AsteroidFilters): Asteroid[] {
  return items
    .filter((a) => (day === null || a.date === day) && (!hazardousOnly || a.hazardous))
    .sort(SORTERS[sort]);
}

export function weekStats(items: Asteroid[]) {
  return {
    total: items.length,
    hazardous: items.filter((a) => a.hazardous).length,
    closestLunar: items.length ? Math.min(...items.map((a) => a.missLunar)) : null,
    biggestM: items.length ? Math.max(...items.map((a) => a.diameterMaxM)) : null,
  };
}

// Comparaciones aproximadas por diámetro máximo, en metros.
const SIZE_COMPARISONS: [number, string][] = [
  [5, 'un auto'],
  [15, 'un bus'],
  [40, 'una casa de 3 pisos'],
  [80, 'un avión comercial'],
  [150, 'un campo de fútbol'],
  [400, 'un rascacielos'],
  [1000, 'un estadio grande'],
];

export function sizeComparison(meters: number): string {
  return SIZE_COMPARISONS.find(([limit]) => meters <= limit)?.[1] ?? 'una montaña';
}

/** Cercanía de 5 a 100: el más cercano de la lista llena la barra casi entera. */
export function proximityPercent(missLunar: number, maxLunar: number): number {
  if (maxLunar <= 0) return 100;
  return Math.max(5, Math.round(100 - (missLunar / maxLunar) * 95));
}

const numberFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });

export const formatInteger = (value: number) => numberFormat.format(value);
export const formatDecimal = (value: number) => decimalFormat.format(value);

export function formatMeters(min: number, max: number): string {
  return max >= 1000
    ? `${decimalFormat.format(min / 1000)}–${decimalFormat.format(max / 1000)} km`
    : `${numberFormat.format(min)}–${numberFormat.format(max)} m`;
}

const dayFormat = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const toDate = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

/** "jue 17" */
export const formatDayChip = (isoDate: string) => dayFormat.format(toDate(isoDate)).replace(',', '').replace('.', '');

/** "17 dic 2026" */
export const formatDate = (isoDate: string) => dateFormat.format(toDate(isoDate)).replaceAll('.', '').replaceAll(' de ', ' ');
