import { appHttpClient } from '@/core/infrastructure/http/httpClientFactory';
import { ToggleModuleRequest } from "./models/toggleModuleRequest.interface";

export interface ToggleModuleResponse {
  message: string;
  data: ToggleModuleRequest;
  status: string
}

export const toggleModule = async (data: ToggleModuleRequest): Promise<ToggleModuleResponse> => {
  return appHttpClient.post<ToggleModuleResponse>('/backend/modules/toggle', data, {
    showLoading: false,
  });
}