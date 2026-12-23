import { AxiosError } from 'axios';
import { Interceptor } from '../HttpClient';

/**
 * Si una ruta con sesión (/backend/...) responde 401, la sesión expiró:
 * se envía al login. En el propio login no se redirige (ahí se consulta
 * el perfil solo para saber si ya hay sesión).
 */
export class SessionInterceptor implements Interceptor {
  async onResponseError(error: unknown): Promise<never> {
    const axiosError = error as AxiosError;
    const isSessionRoute = axiosError.config?.url?.startsWith('/backend/');

    if (
      axiosError.response?.status === 401 &&
      isSessionRoute &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/login')
    ) {
      window.location.replace('/login');
    }

    throw error;
  }
}
