import { useQuery } from '@tanstack/react-query';
import { fetchAsteroidFeed } from '@/services/nasa/nasaAsteroids.service';

export function useAsteroidFeed(start: string | null) {
  return useQuery({
    queryKey: ['asteroidFeed', start],
    queryFn: () => fetchAsteroidFeed(start as string),
    enabled: start !== null,
    staleTime: 1000 * 60 * 30,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
