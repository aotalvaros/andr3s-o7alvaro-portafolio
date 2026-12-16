import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchMarsPhotos } from '@/services/nasa/nasaMarsPhotos.service';

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }));

vi.mock('@/core/infrastructure/http/nasaHttpClientFactory', () => ({
  nasaHttpClient: { get: mockGet },
}));

const lastParams = () => mockGet.mock.calls.at(-1)![1].params;

describe('Mars Photos Service (via /api/nasa proxy)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockResolvedValue({ photos: [] });
  });

  it('calls the proxy with rover, sol and default page', async () => {
    const photos = [{ id: 102693, sol: 1000, img_src: 'https://mars.nasa.gov/a.jpg' }];
    mockGet.mockResolvedValue({ photos });

    const result = await fetchMarsPhotos({ rover: 'curiosity', sol: 1000 });

    expect(mockGet).toHaveBeenCalledWith('/mars-photos', {
      params: { rover: 'curiosity', sol: '1000', page: '1' },
      showLoading: false,
    });
    expect(result).toEqual(photos);
  });

  it('sends earth_date instead of sol', async () => {
    await fetchMarsPhotos({ rover: 'spirit', earth_date: '2005-03-01' });

    expect(lastParams()).toEqual({ rover: 'spirit', earth_date: '2005-03-01', page: '1' });
  });

  it.each(['curiosity', 'opportunity', 'spirit'] as const)('sends the %s rover', async (rover) => {
    await fetchMarsPhotos({ rover, sol: 10 });

    expect(lastParams().rover).toBe(rover);
  });

  it('includes camera and page only when provided', async () => {
    await fetchMarsPhotos({ rover: 'curiosity', sol: 10, camera: 'FHAZ', page: 3 });
    expect(lastParams()).toMatchObject({ camera: 'FHAZ', page: '3' });

    await fetchMarsPhotos({ rover: 'curiosity', sol: 10 });
    expect(lastParams()).not.toHaveProperty('camera');
  });

  it('never sends an API key from the browser', async () => {
    await fetchMarsPhotos({ rover: 'curiosity', sol: 10 });

    expect(lastParams()).not.toHaveProperty('api_key');
  });

  it('throws without sol or earth_date and does not call the API', async () => {
    await expect(fetchMarsPhotos({ rover: 'curiosity' })).rejects.toThrow('Debes proporcionar `sol` o `earth_date`');
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('omits sol when it is undefined', async () => {
    await fetchMarsPhotos({ rover: 'curiosity', sol: undefined, earth_date: '2015-05-30' });

    expect(lastParams().sol).toBeUndefined();
    expect(lastParams().earth_date).toBe('2015-05-30');
  });

  it('propagates errors', async () => {
    mockGet.mockRejectedValue(new Error('Rate limit exceeded'));

    await expect(fetchMarsPhotos({ rover: 'curiosity', sol: 1 })).rejects.toThrow('Rate limit exceeded');
  });
});
