'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { jwtDecode } from 'jwt-decode';
import { deleteCookie, getCookie } from 'cookies-next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { User } from '@/core/domain/entities/User';
import { getUserProfile } from '@/services/user/user.service';

interface DecodedToken {
  exp: number;
}

const PROFILE_KEY = 'userProfile';
const subscribeNoop = () => () => {};

function readToken(): string | null {
  const cookieToken = getCookie('token') as string | undefined;
  return cookieToken || localStorage.getItem('token') || null;
}

// Depende del reloj: se usa en el queryFn y en efectos, nunca al renderizar.
function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  try {
    const decoded: DecodedToken = jwtDecode(token);
    return decoded.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

function removeTokens() {
  // En el cliente deleteCookie es síncrono (el tipo admite Promise por el uso en servidor)
  void deleteCookie('token');
  void deleteCookie('refreshToken');
  localStorage.removeItem('token');
}

export const useAuth = () => {
  const queryClient = useQueryClient();

  // false en el servidor y durante la hidratación; true después, en el cliente.
  const isInitialized = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const token = isInitialized ? readToken() : null;

  // El token forma parte de la clave: al iniciar sesión con otro token se pide
  // el perfil de nuevo en lugar de reutilizar el de la sesión anterior.
  const { data: userData, isLoading: queryLoading } = useQuery({
    queryKey: [PROFILE_KEY, token],
    queryFn: async (): Promise<User | null> => (isTokenValid(token) ? getUserProfile() : null),
    enabled: !!token,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  // Limpia tokens vencidos o inválidos.
  useEffect(() => {
    if (token && !isTokenValid(token)) removeTokens();
  }, [token]);

  const clearAuth = () => {
    removeTokens();
    queryClient.setQueryData([PROFILE_KEY, token], null);
  };

  const user = userData ?? null;

  return {
    user,
    isAuthenticated: !!user,
    isLoading: !isInitialized || queryLoading,
    isInitialized,
    clearAuth
  };
};
