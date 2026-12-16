import { MarsPhotosResponse } from "./models/marsPhotosResponse.interface";
import { IFetchMarsPhotosParams } from "./models/fetchMarsPhotosParams.interface";
import { nasaHttpClient } from '@/core/infrastructure/http/nasaHttpClientFactory';

// La clave de la NASA la agrega el Route Handler /api/nasa en el servidor.
export async function fetchMarsPhotos({ rover, sol, earth_date, camera, page = 1}: IFetchMarsPhotosParams) : Promise<MarsPhotosResponse[]> {

  if (!sol && !earth_date) throw new Error('Debes proporcionar `sol` o `earth_date`');

  const params: Record<string, string> = {
      rover,
      page: page.toString(),
  };

  if (sol !== undefined) params.sol = sol.toString();
  if (earth_date) params.earth_date = earth_date;
  if (camera) params.camera = camera;

  const data = await nasaHttpClient.get<{ photos: MarsPhotosResponse[] }>(
    '/mars-photos',
    { params, showLoading: false }
  );

  return data.photos;
}
