import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchAsteroids, fetchAsteroidById } from '@/services/nasaAsteroids';

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }));

vi.mock('@/core/infrastructure/http/nasaHttpClientFactory', () => ({
  nasaHttpClient: { get: mockGet },
}));

describe('Asteroids Service (via /api/nasa proxy)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockResolvedValue({});
  });

  describe('fetchAsteroids', () => {
    it('calls the proxy endpoint with page 0 by default', async () => {
      const response = { page: { number: 0 }, near_earth_objects: [] };
      mockGet.mockResolvedValue(response);

      const result = await fetchAsteroids();

      expect(mockGet).toHaveBeenCalledWith('/asteroids', { params: { page: 0 }, showLoading: false });
      expect(result).toEqual(response);
    });

    it('sends the requested page', async () => {
      await fetchAsteroids(5);

      expect(mockGet).toHaveBeenCalledWith('/asteroids', expect.objectContaining({ params: { page: 5 } }));
    });

    it('never sends an API key from the browser', async () => {
      await fetchAsteroids(1);

      const [, config] = mockGet.mock.calls[0];
      expect(config.params).not.toHaveProperty('api_key');
    });

    it('propagates errors', async () => {
      mockGet.mockRejectedValue(new Error('Network error'));

      await expect(fetchAsteroids()).rejects.toThrow('Network error');
    });
  });

  describe('fetchAsteroidById', () => {
    it('calls the proxy detail endpoint without params', async () => {
      const response = { id: '2000433', name: '433 Eros' };
      mockGet.mockResolvedValue(response);

      const result = await fetchAsteroidById('2000433');

      expect(mockGet).toHaveBeenCalledWith('/asteroids/2000433', { showLoading: false });
      expect(result).toEqual(response);
    });

    it('encodes the id so it cannot change the path', async () => {
      await fetchAsteroidById('../../admin?x=1');

      expect(mockGet).toHaveBeenCalledWith('/asteroids/..%2F..%2Fadmin%3Fx%3D1', expect.any(Object));
    });

    it('propagates errors', async () => {
      mockGet.mockRejectedValue(new Error('Asteroid not found'));

      await expect(fetchAsteroidById('999')).rejects.toThrow('Asteroid not found');
    });
  });
});
