'use client';

import { useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { User } from '@/core/domain/entities/User';
import { getUserProfile } from '@/services/user/user.service';

export const PROFILE_KEY = 'userProfile';
const subscribeNoop = () => () => {};

/**
 * La sesión vive en cookies httpOnly que el navegador no puede leer:
 * hay sesión si el perfil responde, y no la hay si responde 401.
 */
export const useAuth = () => {
  // false en el servidor y durante la hidratación; true después, en el cliente.
  const isInitialized = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const { data, isLoading } = useQuery({
    queryKey: [PROFILE_KEY],
    queryFn: async (): Promise<User | null> => getUserProfile().catch(() => null),
    enabled: isInitialized,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const user = data ?? null;

  return {
    user,
    isAuthenticated: !!user,
    isLoading: !isInitialized || isLoading,
    isInitialized,
  };
};
