import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchMarsImages, type FetchMarsImagesParams } from '@/services/nasa/nasaMarsImages.service';

export function useMarsImages(params: FetchMarsImagesParams) {
  return useQuery({
    queryKey: ['marsImages', params.rover, params.search ?? '', params.page],
    queryFn: () => fetchMarsImages(params),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 30,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
