import { nasaHttpClient } from '@/core/infrastructure/http/nasaHttpClientFactory';
import type { AsteroidDetail, AsteroidFeed } from './models/asteroids.interface';

// La clave de la NASA la agrega el Route Handler /api/nasa en el servidor.
export function fetchAsteroidFeed(start: string): Promise<AsteroidFeed> {
  return nasaHttpClient.get<AsteroidFeed>('/asteroids', { params: { start }, showLoading: false });
}

export function fetchAsteroidById(id: string): Promise<AsteroidDetail> {
  return nasaHttpClient.get<AsteroidDetail>(`/asteroids/${encodeURIComponent(id)}`, { showLoading: false });
}
