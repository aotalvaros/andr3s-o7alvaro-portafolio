import { useQuery } from '@tanstack/react-query';
import { fetchAsteroidById } from '@/services/nasa/nasaAsteroids.service';

export function useAsteroidDetail(id: string) {
  return useQuery({
    queryKey: ['asteroidDetail', id],
    queryFn: () => fetchAsteroidById(id),
    staleTime: 1000 * 60 * 60,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
