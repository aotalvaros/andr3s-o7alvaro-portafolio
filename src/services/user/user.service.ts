import { appHttpClient } from '@/core/infrastructure/http/httpClientFactory';
import { User } from '@/core/domain/entities/User';

interface UserProfileResponse {
  status: string;
  data: User;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  avatar?: string;
}

export interface UpdatePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

// Sin toast: un 401 aquí solo significa "no hay sesión" (useAuth lo interpreta).
export const getUserProfile = async (): Promise<User> => {
  const response = await appHttpClient.get<UserProfileResponse>('/backend/user/profile', { skipErrorToast: true });
  return response.data;
};

export const updateUserProfile = async (payload: UpdateProfilePayload): Promise<void> => {
  await appHttpClient.patch('/backend/user/profile', payload);
};

export const updateUserPassword = async (payload: UpdatePasswordPayload): Promise<void> => {
  await appHttpClient.patch('/backend/user/password', payload);
};
