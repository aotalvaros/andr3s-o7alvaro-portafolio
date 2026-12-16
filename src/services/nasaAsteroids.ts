import { nasaHttpClient } from '@/core/infrastructure/http/nasaHttpClientFactory';

// La clave de la NASA la agrega el Route Handler /api/nasa en el servidor.
export async function fetchAsteroids(page = 0) {
  return nasaHttpClient.get('/asteroids', {
    params: { page },
    showLoading: false
  });
}

export async function fetchAsteroidById(id: string) {
  return nasaHttpClient.get(`/asteroids/${encodeURIComponent(id)}`, {
    showLoading: false
  });
}
