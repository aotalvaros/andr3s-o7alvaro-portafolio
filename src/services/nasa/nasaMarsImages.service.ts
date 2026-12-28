import { nasaHttpClient } from '@/core/infrastructure/http/nasaHttpClientFactory';
import type { Rover } from '@/constants/nasa/rovers';
import type { MarsImagesResponse } from './models/marsImages.interface';

export interface FetchMarsImagesParams {
  rover: Rover;
  page: number;
  search?: string;
}

export function fetchMarsImages({ rover, page, search }: FetchMarsImagesParams): Promise<MarsImagesResponse> {
  const params: Record<string, string> = { rover, page: String(page) };
  if (search) params.q = search;

  return nasaHttpClient.get<MarsImagesResponse>('/mars-photos', { params, showLoading: false });
}
